from django.contrib import admin
from django.utils import timezone
from django.utils.html import format_html

from .models import Payment, SettlementRequest


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "status_badge",
        "payment_type",
        "amount_irt",
        "salon_name",
        "salon_share",
        "app_share",
        "commission_percent",
        "user",
        "booking",
        "authority",
        "ref_id",
        "created_at",
    )
    list_filter = (
        "status",
        "payment_type",
        "created_at",
        "booking__salon",
    )
    search_fields = (
        "id",
        "authority",
        "ref_id",
        "user__phone_number",
        "booking__id",
        "booking__salon__name",
    )
    ordering = ("-created_at",)
    date_hierarchy = "created_at"

    list_select_related = ("user", "booking", "booking__salon")

    readonly_fields = (
        "created_at",
        "updated_at",
        "salon_name",
        "gateway_raw_request",
        "gateway_raw_verify",
        "commission_percent",
        "salon_share",
        "app_share",
    )

    fieldsets = (
        ("Main", {
            "fields": (
                "status",
                "payment_type",
                "amount_irt",
                "user",
                "booking",
            )
        }),
        ("Commission", {
            "fields": (
                "commission_percent",
                "salon_share",
                "app_share",
            )
        }),
        ("Zarinpal", {
            "fields": (
                "authority",
                "ref_id",
                "gateway_raw_request",
                "gateway_raw_verify",
            )
        }),
        ("System", {
            "fields": (
                "created_at",
                "updated_at",
            )
        }),
    )

    actions = [
        "set_initiated",
        "set_gateway",
        "set_success",
        "set_failed",
    ]

    @admin.display(description="Salon")
    def salon_name(self, obj: Payment):
        s = obj.salon
        return getattr(s, "name", "-") if s else "-"

    @admin.display(description="Status")
    def status_badge(self, obj: Payment):
        colors = {
            Payment.Status.INITIATED: "#f59e0b",
            Payment.Status.GATEWAY: "#3b82f6",
            Payment.Status.SUCCESS: "#10b981",
            Payment.Status.FAILED: "#ef4444",
        }
        return format_html(
            '<b style="color:{};">{}</b>',
            colors.get(obj.status, "#6b7280"),
            obj.get_status_display(),
        )

    @admin.action(description="Set status = INITIATED")
    def set_initiated(self, request, queryset):
        queryset.update(status=Payment.Status.INITIATED, updated_at=timezone.now())

    @admin.action(description="Set status = GATEWAY")
    def set_gateway(self, request, queryset):
        queryset.update(status=Payment.Status.GATEWAY, updated_at=timezone.now())

    @admin.action(description="Set status = SUCCESS (no commission recompute)")
    def set_success(self, request, queryset):
        # NOTE: This only updates status in bulk.
        # If you want commission recompute, we can iterate and call obj._compute_commission().
        queryset.update(status=Payment.Status.SUCCESS, updated_at=timezone.now())

    @admin.action(description="Set status = FAILED")
    def set_failed(self, request, queryset):
        queryset.update(status=Payment.Status.FAILED, updated_at=timezone.now())


@admin.register(SettlementRequest)
class SettlementRequestAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "status_badge",
        "salon",
        "owner",
        "amount_irt",
        "from_date",
        "to_date",
        "handled_by",
        "paid_at",
        "created_at",
    )
    list_filter = (
        "status",
        "created_at",
        "salon",
    )
    search_fields = (
        "id",
        "salon__name",
        "owner__phone_number",
        "note",
        "admin_note",
    )
    ordering = ("-created_at",)
    date_hierarchy = "created_at"

    list_select_related = ("salon", "owner", "handled_by")

    readonly_fields = ("created_at", "updated_at", "paid_at")

    fieldsets = (
        ("Request", {
            "fields": (
                "salon",
                "owner",
                "amount_irt",
                "from_date",
                "to_date",
                "note",
            )
        }),
        ("Admin", {
            "fields": (
                "status",
                "admin_note",
                "handled_by",
                "paid_at",
            )
        }),
        ("System", {
            "fields": (
                "created_at",
                "updated_at",
            )
        }),
    )

    actions = [
        "mark_pending",
        "mark_approved",
        "mark_rejected",
        "mark_paid_now",
    ]

    @admin.display(description="Status")
    def status_badge(self, obj: SettlementRequest):
        colors = {
            SettlementRequest.Status.PENDING: "#f59e0b",
            SettlementRequest.Status.APPROVED: "#3b82f6",
            SettlementRequest.Status.REJECTED: "#ef4444",
            SettlementRequest.Status.PAID: "#10b981",
        }
        return format_html(
            '<b style="color:{};">{}</b>',
            colors.get(obj.status, "#6b7280"),
            obj.get_status_display(),
        )

    @admin.action(description="Set status = PENDING")
    def mark_pending(self, request, queryset):
        queryset.update(status=SettlementRequest.Status.PENDING, updated_at=timezone.now())

    @admin.action(description="Set status = APPROVED")
    def mark_approved(self, request, queryset):
        queryset.update(
            status=SettlementRequest.Status.APPROVED,
            handled_by=request.user,
            updated_at=timezone.now(),
        )

    @admin.action(description="Set status = REJECTED")
    def mark_rejected(self, request, queryset):
        queryset.update(
            status=SettlementRequest.Status.REJECTED,
            handled_by=request.user,
            updated_at=timezone.now(),
        )

    @admin.action(description="Mark as PAID now (sets paid_at + handled_by)")
    def mark_paid_now(self, request, queryset):
        queryset.update(
            status=SettlementRequest.Status.PAID,
            handled_by=request.user,
            paid_at=timezone.now(),
            updated_at=timezone.now(),
        )
