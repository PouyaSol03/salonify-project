from rest_framework import serializers
from .models import SalonOwnerRequest, User


class SendOTPSerializer(serializers.Serializer):
    phone_number = serializers.CharField(
        max_length=15,
        help_text="شماره تلفن همراه (09123456789, +989123456789, 989123456789)"
    )


class VerifyOTPSerializer(serializers.Serializer):
    phone_number = serializers.CharField(
        max_length=15,
        help_text="شماره تلفن همراه"
    )
    otp_code = serializers.CharField(
        max_length=6,
        min_length=6,
        help_text="کد 6 رقمی دریافتی از پیامک"
    )


class RefreshTokenSerializer(serializers.Serializer):
    refresh_token = serializers.CharField(
        help_text="توکن تمدید دریافتی از مرحله ورود"
    )


class SalonOwnerRequestSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)

    class Meta:
        model = SalonOwnerRequest
        fields = [
            'id',
            'phone_number',
            'salon_name',
            'owner_name',
            'city',
            'description',
            'status',
            'admin_notes',
            'reviewed_by',
            'reviewed_at',
        ]
        read_only_fields = ['id', 'reviewed_by', 'reviewed_at']


def validate_phone_number(self, value):
    # Check if request already exists for this phone number
    if SalonOwnerRequest.objects.filter(
            phone_number=value,
            status__in=['PENDING', 'APPROVED']
    ).exists():
        raise serializers.ValidationError(
            "درخواست شما قبلاً ثبت شده است. لطفا منتظر تماس ما باشید."
        )
    return value


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'id',
            'phone_number',
            'user_type',
            'is_verified',
            'date_joined',
            'last_login',
        ]
        read_only_fields = ['id', 'date_joined', 'last_login', 'phone_number', 'user_type']


class SalonOwnerRequestAdminUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SalonOwnerRequest
        fields = ["status", "admin_notes"]


class AssignSupportUserSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=15)
    role = serializers.ChoiceField(choices=["APP_ADMIN", "APP_ACCOUNTANT"])

class UserAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "phone_number",
            "user_type",
            "is_active",
            "is_verified",
            "date_joined",
            "last_login",
        ]
        read_only_fields = [
            "id",
            "phone_number",
            "date_joined",
            "last_login",
        ]