# gateway/admin.py
import json
import logging
import requests

from django.conf import settings
from django.contrib import admin, messages
from django.urls import reverse
from django.utils.html import format_html

from .models import Payment

# Try to reuse your existing webhook sender from views
try:
    from .views import _send_webhook_notification
except Exception:  # fallback if not available for any reason
    def _send_webhook_notification(payment):
        # No-op fallback: keep admin usable even if import changes later
        pass

logger = logging.getLogger(__name__)

def _verify_with_zarinpal(authority: str, amount: int):
    """
    Call Zarinpal's PaymentVerification endpoint.
    Returns dict(body) or raises requests.RequestException.
    """
    base = "sandbox" if getattr(settings, "SANDBOX", False) else "www"
    url = f"https://{base}.zarinpal.com/pg/rest/WebGate/PaymentVerification.json"
    payload = {
        "MerchantID": settings.MERCHANT,
        "Amount": int(amount),
        "Authority": authority,
    }
    resp = requests.post(
        url,
        data=json.dumps(payload),
        headers={"content-type": "application/json"},
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "short_id",
        "amount",
        "status",
        "ref_id",
        "authority",
        "client_order_id",
        "created_at",
        "updated_at",
        "generate_link",
        "verify_link_hint",
    )
    list_filter = ("status", "created_at", "updated_at")
    search_fields = (
        "id",
        "short_id",
        "description",
        "client_order_id",
        "authority",
        "ref_id",
    )
    readonly_fields = ("id", "short_id", "created_at", "updated_at", "ref_id", "authority")
    actions = ["action_reverify_and_webhook"]

    # ---- Handy object tools (as links in changelist) ----
    def generate_link(self, obj):
        url = reverse("generate-payment-link", args=[obj.short_id])
        return format_html('<a href="{}" target="_blank">Generate link</a>', url)
    generate_link.short_description = "Generate"

    def verify_link_hint(self, obj):
        # This is just a hint URL to your verify view; real verification happens when ZP calls back.
        url = reverse("verify-payment", args=[obj.short_id])
        return format_html('<a href="{}" target="_blank">Verify endpoint</a>', url)
    verify_link_hint.short_description = "Verify endpoint"

    # ---- Bulk action: re-verify + webhook on change ----
    def action_reverify_and_webhook(self, request, queryset):
        checked = 0
        changed_to_success = 0
        changed_to_failed = 0
        unchanged = 0
        skipped_no_authority = 0
        network_errors = 0
        other_errors = 0

        for payment in queryset.select_for_update():
            checked += 1

            if not payment.authority:
                skipped_no_authority += 1
                continue

            try:
                data = _verify_with_zarinpal(payment.authority, int(payment.amount))
            except requests.RequestException as e:
                network_errors += 1
                logger.exception("Network error verifying %s: %s", payment.id, e)
                continue
            except Exception as e:
                other_errors += 1
                logger.exception("Unexpected error verifying %s: %s", payment.id, e)
                continue

            status_code = data.get("Status")
            new_ref = data.get("RefID")

            if status_code in (100, 101):
                # success or already verified
                if payment.status != Payment.PaymentStatus.SUCCESS or payment.ref_id != new_ref:
                    payment.status = Payment.PaymentStatus.SUCCESS
                    if new_ref:
                        payment.ref_id = new_ref
                    payment.save(update_fields=["status", "ref_id", "updated_at"])
                    _send_webhook_notification(payment)
                    changed_to_success += 1
                else:
                    unchanged += 1
            else:
                # treat anything else as failed
                if payment.status != Payment.PaymentStatus.FAILED:
                    payment.status = Payment.PaymentStatus.FAILED
                    payment.save(update_fields=["status", "updated_at"])
                    _send_webhook_notification(payment)
                    changed_to_failed += 1
                else:
                    unchanged += 1

        # Summarize outcome
        msg = (
            f"Checked={checked} | "
            f"→ SUCCESS={changed_to_success} | "
            f"→ FAILED={changed_to_failed} | "
            f"Unchanged={unchanged} | "
            f"NoAuthority={skipped_no_authority} | "
            f"NetworkErrors={network_errors} | "
            f"OtherErrors={other_errors}"
        )
        if network_errors or other_errors:
            self.message_user(request, msg, level=messages.WARNING)
        else:
            self.message_user(request, msg, level=messages.SUCCESS)

    action_reverify_and_webhook.short_description = (
        "Re-verify with Zarinpal (send webhook on status change)"
    )
