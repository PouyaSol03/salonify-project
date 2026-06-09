from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Salon, SalonGallery, SalonFollower, SalonVerificationDocument, WorkingDay, Service, TimeSlot, Staff

User = get_user_model()


class SalonGallerySerializer(serializers.ModelSerializer):
    class Meta:
        model = SalonGallery
        fields = ["id", "image", "caption", "uploaded_at"]
        read_only_fields = ["id", "uploaded_at"]


class SalonVerificationDocumentSerializer(serializers.ModelSerializer):
    reviewed_by_phone = serializers.CharField(source="reviewed_by.phone_number", read_only=True)

    class Meta:
        model = SalonVerificationDocument
        fields = [
            "id",
            "document_type",
            "file",
            "status",
            "admin_notes",
            "reviewed_by",
            "reviewed_by_phone",
            "reviewed_at",
            "uploaded_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "admin_notes",
            "reviewed_by",
            "reviewed_by_phone",
            "reviewed_at",
            "uploaded_at",
            "updated_at",
        ]


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ['id', 'name', 'description', 'duration', 'price', 'is_active']


class TimeSlotSerializer(serializers.ModelSerializer):
    service = ServiceSerializer(read_only=True)
    service_id = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.all(), write_only=True, source='service'
    )
    working_day_id = serializers.PrimaryKeyRelatedField(
        queryset=WorkingDay.objects.all(), write_only=True, source='working_day'
    )
    price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    duration_override = serializers.DurationField(required=False)

    class Meta:
        model = TimeSlot
        fields = [
            'id', 'working_day_id', 'start_time', 'end_time',
            'service', 'service_id', 'price', 'duration_override',
            'capacity', 'is_active',
        ]

    def validate(self, attrs):
        working_day = attrs.get("working_day") or getattr(self.instance, "working_day", None)
        service = attrs.get("service") or getattr(self.instance, "service", None)

        if working_day and service and service.salon_id != working_day.salon_id:
            raise serializers.ValidationError("Selected service does not belong to this working day salon.")

        request = self.context.get("request")
        if request and working_day:
            user = request.user
            allowed = Salon.objects.filter(id=working_day.salon_id, owner=user).exists() or Salon.objects.filter(
                id=working_day.salon_id, staff_members=user
            ).exists()
            if not allowed:
                raise serializers.ValidationError("You do not have access to this salon time slot.")

        start_time = attrs.get("start_time") or getattr(self.instance, "start_time", None)
        end_time = attrs.get("end_time") or getattr(self.instance, "end_time", None)
        if start_time and end_time and start_time >= end_time:
            raise serializers.ValidationError("End time must be after start time.")

        return attrs


class WorkingDaySerializer(serializers.ModelSerializer):
    time_slots = TimeSlotSerializer(many=True, read_only=True)

    class Meta:
        model = WorkingDay
        fields = ['id', 'date', 'opening_time', 'closing_time', 'is_closed', 'time_slots']


class StaffSerializer(serializers.ModelSerializer):
    user_phone = serializers.CharField(source="user.phone_number", read_only=True)
    phone_number = serializers.CharField(write_only=True)
    proficiency_display = serializers.CharField(source="get_proficiency_display", read_only=True)

    class Meta:
        model = Staff
        fields = ['id', 'user_phone', 'phone_number', 'proficiency', 'proficiency_display']

    def create(self, validated_data):
        phone_number = validated_data.pop("phone_number")
        salon = validated_data.pop("salon", None) or self.context.get("salon")
        if salon is None:
            raise serializers.ValidationError("Salon is required.")

        user, _ = User.objects.get_or_create(
            phone_number=phone_number,
            defaults={
                "user_type": "SALON_STAFF",
                "is_active": True,
                "is_verified": True,
            },
        )

        update_fields = []
        if user.user_type == "CUSTOMER":
            user.user_type = "SALON_STAFF"
            update_fields.append("user_type")
        if not user.is_active:
            user.is_active = True
            update_fields.append("is_active")
        if not user.is_verified:
            user.is_verified = True
            update_fields.append("is_verified")
        if update_fields:
            user.save(update_fields=update_fields)

        staff, created = Staff.objects.get_or_create(
            user=user,
            defaults={"salon": salon, **validated_data},
        )
        if not created:
            staff.salon = salon
            staff.proficiency = validated_data.get("proficiency", staff.proficiency)
            staff.save(update_fields=["salon", "proficiency"])

        salon.staff_members.add(user)
        return staff


class SalonSerializer(serializers.ModelSerializer):
    gallery = SalonGallerySerializer(many=True, read_only=True)
    working_days = WorkingDaySerializer(many=True, read_only=True)
    services = ServiceSerializer(many=True, read_only=True)
    staff = StaffSerializer(many=True, read_only=True)
    city_name = serializers.CharField(source="city.name", read_only=True)
    province_name = serializers.CharField(source="city.province.name", read_only=True)
    min_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    follower_count = serializers.IntegerField(read_only=True)
    staff_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Salon
        fields = [
            "id",
            "name",
            "description",
            "address",
            "phone_number",
            "salon_type",
            "city",
            "city_name",
            "province_name",
            "logo",
            "cover_image",
            "gallery",
            "services",
            "working_days",
            "staff",
            "min_price",
            "follower_count",
            "staff_count",
            "card_number",
            "is_active",
            "is_verified",
            "commission_percent",
        ]
        read_only_fields = ["id"]


class SalonFollowerSerializer(serializers.ModelSerializer):
    class Meta:
        model = SalonFollower
        fields = ["id", "salon", "customer", "followed_at"]
        read_only_fields = ["id", "followed_at", "customer"]


class SalonCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Salon
        fields = [
            "name", "slug", "phone_number",
            "salon_type", "address", "city",
            "description", "logo", "cover_image",
            "card_number"
        ]
