from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    MySalonView, MySalonGalleryView, MyWorkingDayView,
    SalonViewSet, CreateSalonView, FollowSalonView
)
from .views_salon_panel import (
    SalonDashboardViewSet, SalonBookingViewSet, SalonServiceViewSet,
    WorkingDayViewSet, TimeSlotViewSet, SalonGalleryViewSet,
    SalonVerificationDocumentViewSet, StaffViewSet
)

# --- روت‌های عمومی (برای کاربر معمولی) ---
router = DefaultRouter()
router.register(r'salons', SalonViewSet, basename='salon')

# --- روت‌های مخصوص پنل آرایشگر ---
panel_router = DefaultRouter()
panel_router.register('dashboard', SalonDashboardViewSet, basename='salon-dashboard')
panel_router.register('bookings', SalonBookingViewSet, basename='salon-bookings')
panel_router.register('services', SalonServiceViewSet, basename='salon-services')
panel_router.register('working-days', WorkingDayViewSet, basename='salon-working-days')
panel_router.register('time-slots', TimeSlotViewSet, basename='salon-time-slots')
panel_router.register('gallery', SalonGalleryViewSet, basename='salon-gallery')
panel_router.register('documents', SalonVerificationDocumentViewSet, basename='salon-documents')
panel_router.register('staff', StaffViewSet, basename='salon-staff')


urlpatterns = [
    # --- مسیرهای کاربر عادی ---
    path('salons/create/', CreateSalonView.as_view(), name='create-salon'),
    path("my-salon/", MySalonView.as_view(), name="my-salon"),
    path("my-salon/gallery/", MySalonGalleryView.as_view(), name="my-salon-gallery"),
    path("my-salon/working-hours/", MyWorkingDayView.as_view(), name="my-salon-working-hours"),
    path('', include(router.urls)),
    path("salons/<int:salon_id>/follow/", FollowSalonView.as_view(), name="follow-salon"),

    # --- مسیرهای پنل آرایشگر ---
    path('salon/panel/', include(panel_router.urls)),
]
