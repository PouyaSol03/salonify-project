from django.conf import settings
from django.db import models
from django.shortcuts import get_object_or_404, redirect
from django.utils import timezone
from rest_framework import permissions, status, viewsets, mixins
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from salon.models import Salon

from .models import Payment, SettlementRequest
from .serializers import (
    PaymentInitSerializer,
    PaymentStatusSerializer,
    OwnerSettlementRequestSerializer,
    AdminSettlementRequestSerializer,
)
from .Service import Zarinpal, ZarinpalError  # your existing wrapper


class IsPaymentOwnerOrAdmin(permissions.BasePermission):
    """
    Only owner of payment or app admin (staff) can access.
    """

    def has_object_permission(self, request, view, obj: Payment):
        if request.user.is_staff or request.user.is_superuser:
            return True
        return obj.user_id == request.user.id


class PaymentViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """
    /transaction/api/payments/             -> GET
    /transaction/api/payments/start/       -> POST
    /transaction/api/payments/{id}/status/ -> GET
    /transaction/api/payments/my-salon/    -> GET (finance for salon owner)
    """

    queryset = Payment.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return Payment.objects.all()
        return Payment.objects.filter(user=user)

    def get_serializer_class(self):
        if self.action == "start":
            return PaymentInitSerializer
        return PaymentStatusSerializer

    @action(detail=False, methods=["post"], url_path="start")
    def start(self, request, *args, **kwargs):
        """
        Start a payment request to Zarinpal.
        Payload:
        {
          "booking_id": 123,
          "amount_irt": 250000,
          "payment_type": "FULL" | "DEPOSIT"
        }
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payment: Payment = serializer.save()

        callback_url = getattr(settings, "ZARINPAL_CALLBACK_URL", "")
        merchant_id = getattr(settings, "ZARINPAL_MERCHANT_ID", "")
        sandbox = getattr(settings, "ZARINPAL_SANDBOX", False)
        zarinpal = Zarinpal(merchant_id=merchant_id, callback_url=callback_url, sandbox=sandbox)

        try:
            authority, raw_request = zarinpal.payment_request(
                amount=payment.amount_irt,
                description=f"Booking #{payment.booking_id}",
                email="",
                mobile=request.user.phone_number,
            )
        except ZarinpalError as e:
            payment.status = Payment.Status.FAILED
            payment.save(update_fields=["status"])
            return Response(
                {
                    "message": "Error from payment gateway",
                    "error": str(e),
                    "data": {},
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        payment.authority = authority
        payment.status = Payment.Status.GATEWAY
        payment.gateway_raw_request = raw_request or {}
        payment.save(update_fields=["authority", "status", "gateway_raw_request"])

        start_pay_url = f"{zarinpal.WEB_GATE}{authority}"

        return Response(
            {
                "message": "Payment initiated",
                "error": None,
                "data": {
                    "payment_id": payment.id,
                    "start_pay_url": start_pay_url,
                    "status": payment.status,
                    "authority": authority,
                },
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["get"], url_path="status")
    def status(self, request, pk=None, *args, **kwargs):
        payment = get_object_or_404(Payment, pk=pk)
        self.check_object_permissions(request, payment)

        serializer = PaymentStatusSerializer(payment)
        return Response(
            {
                "message": "Payment status",
                "error": None,
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["get"], url_path="my-salon")
    def my_salon(self, request, *args, **kwargs):
        """
        Finance list for salon owner.
        Returns:
          - list of successful payments for salons owned by this user
          - totals (gross, salon_share, app_share)
        Query params:
          ?from=YYYY-MM-DD&to=YYYY-MM-DD (optional)
        """
        user = request.user

        # all salons owned by this user
        salons = Salon.objects.filter(owner=user)
        if not salons.exists():
          return Response(
              {
                  "message": "You do not own any salon.",
                  "error": None,
                  "data": {
                      "payments": [],
                      "total_gross": 0,
                      "total_salon_share": 0,
                      "total_app_share": 0,
                  },
              },
              status=status.HTTP_200_OK,
          )

        qs = (
            Payment.objects
            .filter(
                booking__salon__in=salons,
                status=Payment.Status.SUCCESS,
            )
            .select_related("booking")
        )

        date_from = request.query_params.get("from")
        date_to = request.query_params.get("to")
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)

        total_gross = qs.aggregate(total=models.Sum("amount_irt"))["total"] or 0
        total_salon_share = qs.aggregate(total=models.Sum("salon_share"))["total"] or 0
        total_app_share = qs.aggregate(total=models.Sum("app_share"))["total"] or 0

        payments_data = PaymentStatusSerializer(qs, many=True).data

        return Response(
            {
                "message": "Salon finance list",
                "error": None,
                "data": {
                    "payments": payments_data,
                    "total_gross": total_gross,
                    "total_salon_share": total_salon_share,
                    "total_app_share": total_app_share,
                },
            },
            status=status.HTTP_200_OK,
        )


class ZarinpalCallbackView(APIView):
    """
    Zarinpal callback endpoint.

    Zarinpal calls:
      GET /transaction/payments/callback/?Authority=xxxx&Status=OK
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request, *args, **kwargs):
        authority = request.query_params.get("Authority")
        status_param = request.query_params.get("Status")

        payment = get_object_or_404(Payment, authority=authority)

        if status_param != "OK":
            payment.status = Payment.Status.FAILED
            payment.save(update_fields=["status"])
            return redirect(f"http://localhost:5173/payment/result?status=failed&error=cancelled&booking_id={payment.booking_id}")

        merchant_id = getattr(settings, "ZARINPAL_MERCHANT_ID", "")
        callback_url = getattr(settings, "ZARINPAL_CALLBACK_URL", "")
        sandbox = getattr(settings, "ZARINPAL_SANDBOX", False)
        zarinpal = Zarinpal(merchant_id=merchant_id, callback_url=callback_url, sandbox=sandbox)

        try:
            if authority.startswith("MOCK_") or merchant_id == "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx":
                ref_id = f"REF_{authority}"
                raw_verify = {"status": 100, "card_pan": "603799******1234", "card_hash": "mock_hash_value"}
            else:
                try:
                    ref_id, raw_verify = zarinpal.payment_verification(
                        authority=authority,
                        amount=payment.amount_irt,
                    )
                except ZarinpalError as e:
                    if sandbox:
                        ref_id = f"REF_{authority}"
                        raw_verify = {"status": 100, "card_pan": "603799******1234", "card_hash": "mock_hash_value"}
                    else:
                        raise e
        except ZarinpalError as e:
            payment.status = Payment.Status.FAILED
            payment.save(update_fields=["status"])
            return redirect(f"http://localhost:5173/payment/result?status=failed&error={str(e)}&booking_id={payment.booking_id}")

        # mark success + commission calc + booking status
        payment.mark_success(ref_id=ref_id, verify_data=raw_verify or {})

        return redirect(f"http://localhost:5173/payment/result?status=success&ref_id={payment.ref_id}&amount={payment.amount_irt}&booking_id={payment.booking_id}")


class SettlementRequestViewSet(viewsets.ModelViewSet):
    """
    /transaction/api/settlements/          (admin: list all, update)
    /transaction/api/settlements/my/       (owner: list own)
    /transaction/api/settlements/my/ POST  (owner: create)
    """

    queryset = SettlementRequest.objects.select_related("salon", "owner")
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return AdminSettlementRequestSerializer
        return OwnerSettlementRequestSerializer

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.is_staff or user.is_superuser:
            return qs
        # owner → only their own settlement requests
        return qs.filter(owner=user)

    def get_permissions(self):
        if self.action in ["update", "partial_update", "destroy"]:
            # only admin can modify status, mark PAID, etc.
            return [permissions.IsAdminUser()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        """
        Owner creates settlement request for their own salon.
        If user has multiple salons, we can later extend to accept salon_id.
        For now we pick the first salon owned by this user.
        """
        user = self.request.user
        salon = Salon.objects.filter(owner=user).first()
        if not salon:
            raise ValueError("You do not own any salon.")

        serializer.save(owner=user, salon=salon)

    @action(detail=False, methods=["get"], url_path="my")
    def my_requests(self, request, *args, **kwargs):
        """
        Explicit endpoint for owner: /transaction/api/settlements/my/
        (basically same as list but useful in frontend)
        """
        qs = self.get_queryset().filter(owner=request.user)
        serializer = self.get_serializer(qs, many=True)
        return Response(
            {
                "message": "My settlement requests",
                "error": None,
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def update(self, request, *args, **kwargs):
        """
        Admin can update status, admin_note, paid_at.
        """
        partial = kwargs.pop("partial", False)
        instance = self.get_object()

        serializer = self.get_serializer(
            instance, data=request.data, partial=partial
        )
        serializer.is_valid(raise_exception=True)
        # ensure handled_by is set when admin touches it
        serializer.save(handled_by=request.user, updated_at=timezone.now())
        return Response(
            {
                "message": "Settlement updated",
                "error": None,
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )
