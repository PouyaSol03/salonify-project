from django.contrib import admin
from django.utils.html import format_html
from django.utils.timezone import localtime

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    # ─────────────────────────────
    # List page
    # ─────────────────────────────
    list_display = (
        "id",
        "user_phone",
        "salon",
        "service",
        "staff",
        "booking_day",
        "time_range",
        "colored_status",
        "created_at",
    )

    list_filter = (
        "status",
        "booking_date",
        "salon",
        "service",
        "staff",
    )

    search_fields = (
        "user__phone_number",
        "salon__name",
        "service__name",
        "staff__name",
        "notes",
    )

    ordering = ("-booking_date", "-start_time")
    list_select_related = ("user", "salon", "service", "staff")

    # ─────────────────────────────
    # Form page
    # ─────────────────────────────
    readonly_fields = ("created_at", "updated_at")

    fieldsets = (
        ("Booking Info", {
            "fields": (
                "user",
                "salon",
                "service",
                "staff",
            )
        }),
        ("Schedule", {
            "fields": (
                "booking_date",
                "start_time",
                "end_time",
            )
        }),
        ("Status", {
            "fields": (
                "status",
                "notes",
            )
        }),
        ("System", {
            "fields": (
                "created_at",
                "updated_at",
            )
        }),
    )

    # ─────────────────────────────
    # Admin actions
    # ─────────────────────────────
    actions = [
        "mark_pending",
        "mark_confirmed",
        "mark_cancelled",
        "mark_completed",
    ]

    @admin.action(description="Mark selected bookings as PENDING")
    def mark_pending(self, request, queryset):
        queryset.update(status="PENDING")

    @admin.action(description="Mark selected bookings as CONFIRMED")
    def mark_confirmed(self, request, queryset):
        queryset.update(status="CONFIRMED")

    @admin.action(description="Mark selected bookings as CANCELLED")
    def mark_cancelled(self, request, queryset):
        queryset.update(status="CANCELLED")

    @admin.action(description="Mark selected bookings as COMPLETED")
    def mark_completed(self, request, queryset):
        queryset.update(status="COMPLETED")

    # ─────────────────────────────
    # Custom display helpers
    # ─────────────────────────────
    @admin.display(description="User Phone")
    def user_phone(self, obj):
        # show local format if you added phone_local property
        return getattr(obj.user, "phone_local", obj.user.phone_number)

    @admin.display(description="Date")
    def booking_day(self, obj):
        return obj.booking_date

    @admin.display(description="Time")
    def time_range(self, obj):
        return f"{obj.start_time} - {obj.end_time}"

    @admin.display(description="Status")
    def colored_status(self, obj):
        colors = {
            "PENDING": "#f59e0b",     # amber
            "CONFIRMED": "#10b981",   # green
            "CANCELLED": "#ef4444",   # red
            "COMPLETED": "#3b82f6",   # blue
        }
        return format_html(
            '<b style="color:{};">{}</b>',
            colors.get(obj.status, "#6b7280"),
            obj.get_status_display(),
        )
