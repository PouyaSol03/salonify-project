# gateway/urls.py
from django.urls import path
from .views import (
    InitiatePaymentAPIView,
    GeneratePaymentLinkAPIView,
    PaymentVerificationAPIView,
    ReVerifyPaymentAPIView
)

urlpatterns = [
    # Step 1: Create the payment record
    path('initiate/', InitiatePaymentAPIView.as_view(), name='initiate-payment'),

    # Step 2: Generate the link using the short_id (string)
    path('<str:short_id>/generate-link/', GeneratePaymentLinkAPIView.as_view(), name='generate-payment-link'),

    # Verification URL
    path('verify/<str:short_id>/', PaymentVerificationAPIView.as_view(), name='verify-payment'),
    
    # Re-verify URL
    path('re-verify/', ReVerifyPaymentAPIView.as_view(), name='re-verify-payment'),
]
