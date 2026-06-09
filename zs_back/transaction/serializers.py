from django.apps import apps
from rest_framework import serializers

from .models import Payment, SettlementRequest


class PaymentInitSerializer(serializers.ModelSerializer):
    """
    Serializer for starting a payment.
    Frontend sends:
      - booking_id
      - amount_irt
      - payment_type: FULL or DEPOSIT
    """

    booking_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = Payment
        fields = (
            "id",
            "booking_id",
            "amount_irt",
            "payment_type",
            "authority",
            "status",
        )
        read_only_fields = ("id", "authority", "status")

    def validate_booking_id(self, value: int):
        Booking = apps.get_model("booking", "Booking")
        request = self.context["request"]
        if not Booking.objects.filter(id=value, user=request.user).exists():
            raise serializers.ValidationError("Booking not found.")
        return value

    def validate(self, attrs):
        Booking = apps.get_model("booking", "Booking")
        booking = Booking.objects.get(
            id=attrs["booking_id"],
            user=self.context["request"].user,
        )
        expected_amount = int(booking.service.price)
        payment_type = attrs.get("payment_type", Payment.PaymentType.FULL)
        if payment_type == Payment.PaymentType.DEPOSIT:
            expected_pay = min(expected_amount, 50000)
        else:
            expected_pay = expected_amount

        if attrs["amount_irt"] != expected_pay:
            raise serializers.ValidationError(
                f"Payment amount ({attrs['amount_irt']}) does not match the expected amount ({expected_pay})."
            )
        if booking.status not in ["PENDING", "CONFIRMED"]:
            raise serializers.ValidationError("This booking cannot be paid.")
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        booking_id = validated_data.pop("booking_id")

        Booking = apps.get_model("booking", "Booking")
        booking = Booking.objects.get(id=booking_id)

        payment = Payment.objects.create(
            user=request.user,
            booking=booking,
            **validated_data,
        )
        return payment


class PaymentStatusSerializer(serializers.ModelSerializer):
    salon_id = serializers.SerializerMethodField()
    salon_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = (
            "id",
            "status",
            "payment_type",
            "amount_irt",
            "commission_percent",
            "salon_share",
            "app_share",
            "ref_id",
            "authority",
            "salon_id",
            "salon_name",
            "created_at",
        )

    def get_salon_id(self, obj: Payment):
        salon = obj.salon
        return salon.id if salon else None

    def get_salon_name(self, obj: Payment):
        salon = obj.salon
        return getattr(salon, "name", None)


class OwnerSettlementRequestSerializer(serializers.ModelSerializer):
    """
    For salon owner – list/create their own settlement requests.
    Salon is read-only (we fill it from owner).
    """

    salon_name = serializers.CharField(
        source="salon.name", read_only=True
    )

    class Meta:
        model = SettlementRequest
        fields = (
            "id",
            "salon",
            "salon_name",
            "amount_irt",
            "from_date",
            "to_date",
            "note",
            "status",
            "created_at",
        )
        read_only_fields = (
            "id",
            "salon",
            "salon_name",
            "status",
            "created_at",
        )


class AdminSettlementRequestSerializer(serializers.ModelSerializer):
    """
    For admin panel – can see and update status, admin_note, paid_at.
    """

    salon_name = serializers.CharField(
        source="salon.name", read_only=True
    )
    owner_phone = serializers.CharField(
        source="owner.phone_number", read_only=True
    )

    class Meta:
        model = SettlementRequest
        fields = (
            "id",
            "salon",
            "salon_name",
            "owner",
            "owner_phone",
            "amount_irt",
            "from_date",
            "to_date",
            "note",
            "admin_note",
            "status",
            "handled_by",
            "paid_at",
            "created_at",
        )
        read_only_fields = (
            "id",
            "salon",
            "salon_name",
            "owner",
            "owner_phone",
            "created_at",
        )
