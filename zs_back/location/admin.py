from django.contrib import admin
from .models import Province, City


@admin.register(Province)
class ProvinceAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "cities_count",
        "created_by",
        "created_at",
    )

    search_fields = ("name",)
    ordering = ("name",)
    readonly_fields = ("created_at",)
    list_select_related = ("created_by",)

    fieldsets = (
        (None, {
            "fields": (
                "name",
            )
        }),
        ("System", {
            "fields": (
                "created_by",
                "created_at",
            )
        }),
    )

    def save_model(self, request, obj, form, change):
        if not obj.pk and not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

    @admin.display(description="Cities")
    def cities_count(self, obj):
        return obj.cities.count()


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "province",
        "created_by",
        "created_at",
    )

    list_filter = ("province",)
    search_fields = ("name", "province__name")
    ordering = ("province__name", "name")
    readonly_fields = ("created_at",)
    list_select_related = ("province", "created_by")

    fieldsets = (
        (None, {
            "fields": (
                "name",
                "province",
            )
        }),
        ("System", {
            "fields": (
                "created_by",
                "created_at",
            )
        }),
    )

    def save_model(self, request, obj, form, change):
        if not obj.pk and not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)
