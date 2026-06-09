# gateway/management/commands/reverify_payments.py
import json
import logging
import datetime
import requests

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from gateway.models import Payment
from gateway.views import _send_webhook_notification  # reuse your webhook sender

logger = logging.getLogger(__name__)

# Build VERIFY URL the same way as in your views
ZP_API_VERIFY = (
    f"https://{'sandbox' if getattr(settings, 'SANDBOX', False) else 'www'}."
    "zarinpal.com/pg/rest/WebGate/PaymentVerification.json"
)

class Command(BaseCommand):
    help = (
        "Re-verify Zarinpal payments. If a status changes, send the webhook "
        "to the client project."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--short-id",
            dest="short_id",
            help="Short ID of a single payment to reverify.",
        )
        parser.add_argument(
            "--hours",
            type=int,
            default=48,
            help="Look back N hours for pending payments (default: 48). Ignored if --short-id is provided.",
        )

    def handle(self, *args, **opts):
        short_id = opts.get("short_id")
        hours = opts.get("hours", 48)

        if short_id:
            qs = Payment.objects.filter(short_id=short_id)
        else:
            cutoff = timezone.now() - datetime.timedelta(hours=hours)
            qs = Payment.objects.filter(
                status=Payment.PaymentStatus.PENDING,
                authority__isnull=False,
                created_at__gte=cutoff,
            )

        total = qs.count()
        changed_success = 0
        changed_failed = 0
        unchanged = 0
        network_errors = 0

        self.stdout.write(f"Checking {total} payment(s)...")

        for p in qs:
            # Must have an authority to verify with Zarinpal
            if not p.authority:
                unchanged += 1
                logger.warning(f"Payment {p.id} has no authority; skipping.")
                continue

            payload = {
                "MerchantID": settings.MERCHANT,
                "Amount": int(p.amount),
                "Authority": p.authority,
            }

            try:
                resp = requests.post(
                    ZP_API_VERIFY,
                    data=json.dumps(payload),
                    headers={"content-type": "application/json"},
                    timeout=10,
                )
                data = resp.json()
            except requests.RequestException as e:
                network_errors += 1
                logger.error(f"Network error re-verifying {p.id}: {e}", exc_info=True)
                continue

            status_code = data.get("Status")

            if status_code in [100, 101]:
                # Successful / already-verified
                new_ref = data.get("RefID")
                if p.status != Payment.PaymentStatus.SUCCESS or p.ref_id != new_ref:
                    p.status = Payment.PaymentStatus.SUCCESS
                    p.ref_id = new_ref
                    p.save(update_fields=["status", "ref_id", "updated_at"])
                    _send_webhook_notification(p)
                    changed_success += 1
                    logger.info(f"Payment {p.id} now SUCCESS (RefID {p.ref_id}). Webhook sent.")
                else:
                    unchanged += 1
            else:
                # Treat other codes as failed verification
                if p.status != Payment.PaymentStatus.FAILED:
                    p.status = Payment.PaymentStatus.FAILED
                    p.save(update_fields=["status", "updated_at"])
                    _send_webhook_notification(p)
                    changed_failed += 1
                    logger.warning(f"Payment {p.id} now FAILED (code {status_code}). Webhook sent.")
                else:
                    unchanged += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Done. Checked={total}, "
                f"Success-changed={changed_success}, "
                f"Failed-changed={changed_failed}, "
                f"Unchanged={unchanged}, "
                f"NetworkErrors={network_errors}"
            )
        )
