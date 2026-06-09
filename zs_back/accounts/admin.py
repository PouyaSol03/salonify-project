from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils import timezone

from .models import User, OTPCode, UserSession, SalonOwnerRequest


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    model = User

    ordering = ("-date_joined",)
    list_display = (
        "phone_number",
        "user_type",
        "is_active",
        "is_staff",
        "is_superuser",
        "is_verified",
        "date_joined",
        "last_login",
    )
    list_filter = ("user_type", "is_active", "is_staff", "is_superuser", "is_verified")
    search_fields = ("phone_number",)
    readonly_fields = ("id", "date_joined", "last_login")

    fieldsets = (
        (None, {"fields": ("phone_number", "password")}),
        ("Role", {"fields": ("user_type",)}),
        ("Status", {"fields": ("is_active", "is_staff", "is_superuser", "is_verified")}),
        ("Permissions", {"fields": ("groups", "user_permissions")}),
        ("Dates", {"fields": ("date_joined", "last_login")}),
        ("System", {"fields": ("id",)}),
    )

    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": (
                "phone_number",
                "password1",
                "password2",
                "user_type",
                "is_active",
                "is_staff",
                "is_superuser",
                "is_verified",
            ),
        }),
    )

    # because your username field is phone_number
    username_field = "phone_number"
    add_form_template = None


@admin.register(OTPCode)
class OTPCodeAdmin(admin.ModelAdmin):
    list_display = (
        "phone_number",
        "purpose",
        "code",
        "is_used",
        "attempts",
        "max_attempts",
        "created_at",
        "expires_at",
        "used_at",
        "user",
    )
    list_filter = ("purpose", "is_used", "created_at", "expires_at")
    search_fields = ("phone_number", "code", "user__phone_number")
    readonly_fields = ("created_at", "used_at")
    raw_id_fields = ("user",)

    actions = ["mark_used_now"]

    @admin.action(description="Mark selected OTPs as used now")
    def mark_used_now(self, request, queryset):
        queryset.update(is_used=True, used_at=timezone.now())


@admin.register(UserSession)
class UserSessionAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "device_type",
        "device_name",
        "ip_address",
        "is_active",
        "created_at",
        "expires_at",
        "last_activity",
    )
    list_filter = ("is_active", "device_type", "created_at", "expires_at")
    search_fields = ("user__phone_number", "device_name", "ip_address", "token")
    readonly_fields = ("created_at", "last_activity")
    raw_id_fields = ("user",)

    actions = ["deactivate_sessions"]

    @admin.action(description="Deactivate selected sessions")
    def deactivate_sessions(self, request, queryset):
        queryset.update(is_active=False)


@admin.register(SalonOwnerRequest)
class SalonOwnerRequestAdmin(admin.ModelAdmin):
    list_display = (
        "phone_number",
        "salon_name",
        "owner_name",
        "city",
        "status",
        "reviewed_by",
        "reviewed_at",
        "created_at",
        "updated_at",
    )
    list_filter = ("status", "city", "created_at")
    search_fields = ("phone_number", "salon_name", "owner_name", "city")
    readonly_fields = ("id", "created_at", "updated_at", "reviewed_at")
    raw_id_fields = ("reviewed_by",)

    actions = ["set_pending", "set_contacted", "set_rejected", "set_approved"]

    @admin.action(description="Set status: PENDING")
    def set_pending(self, request, queryset):
        queryset.update(status="PENDING")

    @admin.action(description="Set status: CONTACTED")
    def set_contacted(self, request, queryset):
        queryset.update(status="CONTACTED")

    @admin.action(description="Set status: REJECTED")
    def set_rejected(self, request, queryset):
        queryset.update(status="REJECTED")

    @admin.action(description="Set status: APPROVED")
    def set_approved(self, request, queryset):
        queryset.update(status="APPROVED")
