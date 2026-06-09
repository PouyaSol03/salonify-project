from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class Payment(models.Model):
    class Status(models.TextChoices):
        INITIATED = "INITIATED", "Initiated"
        GATEWAY = "GATEWAY", "Redirected to gateway"
        SUCCESS = "SUCCESS", "Success"
        FAILED = "FAILED", "Failed"

    class PaymentType(models.TextChoices):
        FULL = "FULL", "Full payment"
        DEPOSIT = "DEPOSIT", "Deposit"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="payments",
    )
    booking = models.ForeignKey(
        "booking.Booking",
        on_delete=models.CASCADE,
        related_name="payments",
    )

    # amount actually sent to Zarinpal (IRT / Tomans)
    amount_irt = models.PositiveIntegerField()

    payment_type = models.CharField(
        max_length=10,
        choices=PaymentType.choices,
        default=PaymentType.FULL,
    )

    # commission stuff – per-salon کارمزد
    commission_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="کارمزد پلتفرم برای این تراکنش (درصد)",
    )
    salon_share = models.PositiveIntegerField(
        default=0,
        help_text="سهم سالن از این تراکنش (تومان)",
    )
    app_share = models.PositiveIntegerField(
        default=0,
        help_text="سهم پلتفرم از این تراکنش (تومان)",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.INITIATED,
    )

    # Zarinpal fields
    authority = models.CharField(max_length=64, blank=True)
    ref_id = models.CharField(max_length=64, blank=True)

    gateway_raw_request = models.JSONField(default=dict, blank=True)
    gateway_raw_verify = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "payments"
        ordering = ("-created_at",)

    def __str__(self):
        return f"Payment #{self.pk} - {self.status}"

    # ----- helpers -----

    @property
    def salon(self):
        # expects booking.salon to exist
        return getattr(self.booking, "salon", None)

    def _compute_commission(self):
        """
        Use salon.commission_percent (Decimal) to compute platform vs salon share
        based on amount_irt.
        """
        salon = self.salon
        if not salon:
            self.commission_percent = Decimal("0.00")
            self.app_share = 0
            self.salon_share = self.amount_irt
            return

        commission_percent = getattr(
            salon, "commission_percent", Decimal("0.00")
        ) or Decimal("0.00")
        if not isinstance(commission_percent, Decimal):
            commission_percent = Decimal(str(commission_percent))

        self.commission_percent = commission_percent

        commission_amount = int(
            Decimal(self.amount_irt) * commission_percent / Decimal("100")
        )
        self.app_share = commission_amount
        self.salon_share = self.amount_irt - commission_amount

    def mark_success(self, ref_id: str, verify_data: dict | None = None):
        """
        Mark payment as successful, compute commission shares and save.
        """
        self.status = self.Status.SUCCESS
        self.ref_id = ref_id
        self._compute_commission()

        if verify_data:
            self.gateway_raw_verify = verify_data

        self.updated_at = timezone.now()
        self.save(
            update_fields=[
                "status",
                "ref_id",
                "commission_percent",
                "app_share",
                "salon_share",
                "gateway_raw_verify",
                "updated_at",
            ]
        )

        # Try to mark booking as confirmed if it has 'status' field
        booking = self.booking
        if hasattr(booking, "status"):
            try:
                booking.status = "CONFIRMED"
                booking.save(update_fields=["status"])
            except Exception:
                # keep silent; you can customize this later
                pass


class SettlementRequest(models.Model):
    """
    Owner asks platform admin for تسویه حساب (payout).
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        PAID = "PAID", "Paid"

    salon = models.ForeignKey(
        "salon.Salon",
        on_delete=models.CASCADE,
        related_name="settlement_requests",
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="settlement_requests",
    )

    # Requested amount to be paid to salon (IRT / Tomans)
    amount_irt = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    # Optional date range this settlement covers
    from_date = models.DateField(blank=True, null=True)
    to_date = models.DateField(blank=True, null=True)

    note = models.TextField(
        blank=True,
        null=True,
        help_text="توضیح صاحب سالن برای درخواست تسویه",
    )
    admin_note = models.TextField(
        blank=True,
        null=True,
        help_text="یادداشت ادمین برای این درخواست",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    handled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="handled_settlement_requests",
        blank=True,
        null=True,
    )
    paid_at = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "settlement_requests"
        ordering = ("-created_at",)

    def __str__(self):
        return f"Settlement #{self.pk} - {self.salon} - {self.status}"
