# gateway/management/commands/verify_stale_payments.py
import json
import logging
from datetime import timedelta

import requests
from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from gateway.models import Payment  # uses Payment + status + fields

logger = logging.getLogger(__name__)

def _notify_client(payment: Payment):
    """Send a simple webhook back to the client project (server-to-server)."""
    payload = {
        "order_id": payment.client_order_id,
        "status": payment.status,
        "ref_id": payment.ref_id or "",
        "amount": int(payment.amount),
    }
    headers = {"Content-Type": "application/json"}
    try:
        requests.post(payment.client_redirect_url, json=payload, headers=headers, timeout=10)
        logger.info(f"[notify] Sent webhook for payment {payment.id} ({payment.client_order_id})")
    except requests.RequestException as e:
        logger.error(f"[notify] Webhook failed for {payment.id}: {e}", exc_info=True)

class Command(BaseCommand):
    help = "Verify payments that are still pending 12+ minutes after creation."

    def handle(self, *args, **options):
        now = timezone.now()
        cutoff = now - timedelta(minutes=12)

        # Only try to verify if we have an authority (i.e., a StartPay was requested)
        stale_qs = Payment.objects.filter(
            status=Payment.PaymentStatus.PENDING,
            request_verify=True,
            created_at__lte=cutoff,
            authority__isnull=False,
        )

        count = stale_qs.count()
        logger.info(f"[verify_stale_payments] Found {count} pending payment(s) older than 12 minutes.")

        # Build verify endpoint exactly like the views do (sandbox vs production)
        ZP_API_VERIFY = f"https://{'sandbox' if settings.SANDBOX else 'www'}.zarinpal.com/pg/rest/WebGate/PaymentVerification.json"

        for payment in stale_qs.iterator():
            try:
                data = {
                    "MerchantID": settings.MERCHANT,
                    "Amount": int(payment.amount),
                    "Authority": payment.authority,
                }
                resp = requests.post(
                    ZP_API_VERIFY,
                    data=json.dumps(data),
                    headers={"content-type": "application/json"},
                    timeout=10,
                )
                resp_data = resp.json()
            except requests.RequestException as e:
                logger.error(f"[verify] Network error for payment {payment.id}: {e}", exc_info=True)
                continue
            except ValueError:
                logger.error(f"[verify] Non-JSON response for payment {payment.id}")
                continue

            status_code = resp_data.get("Status")
            # Success (100: verified; 101: already verified)
            if status_code in [100, 101]:
                payment.status = Payment.PaymentStatus.SUCCESS
                payment.ref_id = resp_data.get("RefID")
                payment.save(update_fields=["status", "ref_id", "updated_at"])
                logger.info(f"[verify] SUCCESS for payment {payment.id} (RefID={payment.ref_id})")
                _notify_client(payment)
            else:
                logger.warning(f"[verify] FAILED for payment {payment.id}. ZP Status={status_code}")
