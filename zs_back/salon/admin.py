from django.contrib import admin
from django.utils.text import slugify

from .models import (
    Salon,
    Staff,
    Service,
    WorkingDay,
    TimeSlot,
    SalonGallery,
    SalonVerificationDocument,
    Customer,
    SalonFollower,
)

# ─────────────────────────────────────────────────────────────
# Inlines
# ─────────────────────────────────────────────────────────────

class ServiceInline(admin.TabularInline):
    model = Service
    extra = 0
    fields = ("name", "duration", "price", "is_active")
    show_change_link = True


class WorkingDayInline(admin.TabularInline):
    model = WorkingDay
    extra = 0
    fields = ("date", "is_closed", "opening_time", "closing_time")
    show_change_link = True


class SalonGalleryInline(admin.TabularInline):
    model = SalonGallery
    extra = 0
    fields = ("image", "caption", "uploaded_at")
    readonly_fields = ("uploaded_at",)
    show_change_link = True


class SalonVerificationDocumentInline(admin.TabularInline):
    model = SalonVerificationDocument
    extra = 0
    fields = ("document_type", "file", "status", "admin_notes", "uploaded_at", "reviewed_by", "reviewed_at")
    readonly_fields = ("uploaded_at",)
    show_change_link = True


class StaffInline(admin.TabularInline):
    model = Staff
    extra = 0
    fields = ("user", "proficiency")
    show_change_link = True


# ─────────────────────────────────────────────────────────────
# Salon Admin
# ─────────────────────────────────────────────────────────────

@admin.register(Salon)
class SalonAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "salon_type",
        "city",
        "phone_number",
        "is_active",
        "is_verified",
        "commission_percent",
        "owners_count",
        "services_count",
        "created_at",
    )
    list_filter = ("salon_type", "is_active", "is_verified", "city")
    search_fields = ("name", "slug", "phone_number", "address", "city__name", "city__province__name")
    ordering = ("-created_at",)

    filter_horizontal = ("owner", "staff_members")
    readonly_fields = ("created_at", "updated_at")

    inlines = [ServiceInline, WorkingDayInline, SalonGalleryInline, SalonVerificationDocumentInline, StaffInline]

    fieldsets = (
        ("اطلاعات پایه", {
            "fields": ("name", "slug", "salon_type", "phone_number")
        }),
        ("آدرس", {
            "fields": ("city", "address")
        }),
        ("توضیحات", {
            "fields": ("description",)
        }),
        ("تصاویر", {
            "fields": ("logo", "cover_image")
        }),
        ("کاربران", {
            "fields": ("owner", "staff_members")
        }),
        ("وضعیت و مالی", {
            "fields": ("is_active", "is_verified", "commission_percent")
        }),
        ("سیستم", {
            "fields": ("created_at", "updated_at")
        }),
    )

    def save_model(self, request, obj, form, change):
        # auto slug if empty
        if not obj.slug and obj.name:
            obj.slug = slugify(obj.name, allow_unicode=True)
        super().save_model(request, obj, form, change)

    @admin.display(description="Owners")
    def owners_count(self, obj):
        return obj.owner.count()

    @admin.display(description="Services")
    def services_count(self, obj):
        return obj.services.count()


# ─────────────────────────────────────────────────────────────
# Staff Admin
# ─────────────────────────────────────────────────────────────

@admin.register(Staff)
class StaffAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "salon", "proficiency")
    list_filter = ("salon", "proficiency")
    search_fields = ("user__phone_number", "salon__name")
    list_select_related = ("user", "salon")


# ─────────────────────────────────────────────────────────────
# Service Admin
# ─────────────────────────────────────────────────────────────

@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "salon", "duration", "price", "is_active")
    list_filter = ("is_active", "salon")
    search_fields = ("name", "salon__name")
    list_select_related = ("salon",)
    ordering = ("salon__name", "name")


# ─────────────────────────────────────────────────────────────
# WorkingDay Admin
# ─────────────────────────────────────────────────────────────

@admin.register(WorkingDay)
class WorkingDayAdmin(admin.ModelAdmin):
    list_display = ("id", "salon", "date", "is_closed", "opening_time", "closing_time", "slots_count")
    list_filter = ("is_closed", "salon", "date")
    search_fields = ("salon__name",)
    list_select_related = ("salon",)
    ordering = ("-date",)

    @admin.display(description="Slots")
    def slots_count(self, obj):
        return obj.time_slots.count()


# ─────────────────────────────────────────────────────────────
# TimeSlot Admin
# ─────────────────────────────────────────────────────────────

@admin.register(TimeSlot)
class TimeSlotAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "salon_name",
        "working_day",
        "service",
        "start_time",
        "end_time",
        "capacity",
        "price",
        "is_active",
    )
    list_filter = ("is_active", "working_day__salon", "service")
    search_fields = ("working_day__salon__name", "service__name")
    list_select_related = ("working_day", "working_day__salon", "service")
    ordering = ("working_day__date", "start_time")

    @admin.display(description="Salon")
    def salon_name(self, obj):
        return obj.working_day.salon.name


# ─────────────────────────────────────────────────────────────
# Gallery Admin
# ─────────────────────────────────────────────────────────────

@admin.register(SalonGallery)
class SalonGalleryAdmin(admin.ModelAdmin):
    list_display = ("id", "salon", "caption", "uploaded_at")
    list_filter = ("salon", "uploaded_at")
    search_fields = ("salon__name", "caption")
    list_select_related = ("salon",)
    readonly_fields = ("uploaded_at",)


# ─────────────────────────────────────────────────────────────
# Customer Admin
# ─────────────────────────────────────────────────────────────

@admin.register(SalonVerificationDocument)
class SalonVerificationDocumentAdmin(admin.ModelAdmin):
    list_display = ("id", "salon", "document_type", "status", "reviewed_by", "reviewed_at", "uploaded_at")
    list_filter = ("status", "document_type", "uploaded_at")
    search_fields = ("salon__name", "document_type", "admin_notes")
    list_select_related = ("salon", "reviewed_by")
    readonly_fields = ("uploaded_at", "updated_at")
    raw_id_fields = ("salon", "reviewed_by")


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("id", "full_name", "phone_number", "user", "birthday_day")
    list_filter = ("birthday_day",)
    search_fields = ("full_name", "phone_number", "user__phone_number")
    list_select_related = ("user",)
    readonly_fields = ("id",)

    fieldsets = (
        (None, {"fields": ("user", "full_name", "phone_number")}),
        ("Profile", {"fields": ("profile_picture", "birthday_day", "address", "card_number")}),
    )


# ─────────────────────────────────────────────────────────────
# SalonFollower Admin
# ─────────────────────────────────────────────────────────────

@admin.register(SalonFollower)
class SalonFollowerAdmin(admin.ModelAdmin):
    list_display = ("id", "salon", "customer", "followed_at")
    list_filter = ("salon", "followed_at")
    search_fields = ("salon__name", "customer__full_name", "customer__phone_number")
    list_select_related = ("salon", "customer")
    readonly_fields = ("followed_at",)
