from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import PaymentViewSet, ZarinpalCallbackView, SettlementRequestViewSet

router = DefaultRouter()
router.register(r"payments", PaymentViewSet, basename="payment")
router.register(r"settlements", SettlementRequestViewSet, basename="settlement")

urlpatterns = [
    path("", include(router.urls)),
    path(
        "payments/callback/",
        ZarinpalCallbackView.as_view(),
        name="zarinpal-callback",
    ),
]
