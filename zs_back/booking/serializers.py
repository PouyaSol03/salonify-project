# booking/serializers.py
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils import timezone
from salon.models import Salon, Service, Staff, WorkingDay, TimeSlot
from .models import Booking

User = get_user_model()


class StaffSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(read_only=True)
    salon = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Staff
        fields = ["id", "user", "salon", "proficiency"]


class BookingSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(read_only=True)  # only display
    staff = StaffSerializer(read_only=True)
    staff_id = serializers.PrimaryKeyRelatedField(
        queryset=Staff.objects.all(),
        source="staff",
        write_only=True,
        required=False
    )
    service = serializers.StringRelatedField(read_only=True)
    service_id = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.all(),
        source="service",
        write_only=True
    )
    salon = serializers.StringRelatedField(read_only=True)
    salon_id = serializers.PrimaryKeyRelatedField(
        queryset=Salon.objects.all(),
        source="salon",
        write_only=True
    )
    salon_address = serializers.CharField(source="salon.address", read_only=True)
    salon_phone_number = serializers.CharField(source="salon.phone_number", read_only=True)
    service_price = serializers.DecimalField(source="service.price", max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id", "user", "salon", "salon_id",
            "staff", "staff_id", "service", "service_id",
            "salon_address", "salon_phone_number", "service_price",
            "booking_date", "start_time", "end_time",
            "status", "notes",
            "created_at", "updated_at",
        ]

    def validate(self, attrs):
        salon = attrs.get("salon") or getattr(self.instance, "salon", None)
        service = attrs.get("service") or getattr(self.instance, "service", None)
        staff = attrs.get("staff") if "staff" in attrs else getattr(self.instance, "staff", None)
        booking_date = attrs.get("booking_date") or getattr(self.instance, "booking_date", None)
        start_time = attrs.get("start_time") or getattr(self.instance, "start_time", None)
        end_time = attrs.get("end_time") or getattr(self.instance, "end_time", None)

        if service and salon and service.salon_id != salon.id:
            raise serializers.ValidationError("Selected service does not belong to this salon.")

        if staff and salon and staff.salon_id != salon.id:
            raise serializers.ValidationError("Selected staff member does not belong to this salon.")

        if start_time and end_time and start_time >= end_time:
            raise serializers.ValidationError("End time must be after start time.")

        if booking_date and booking_date < timezone.localdate():
            raise serializers.ValidationError("Booking date cannot be in the past.")

        if salon and booking_date and start_time and end_time:
            working_day = WorkingDay.objects.filter(salon=salon, date=booking_date).first()
            if not working_day or working_day.is_closed:
                raise serializers.ValidationError("Salon is closed on this date.")
            if start_time < working_day.opening_time or end_time > working_day.closing_time:
                raise serializers.ValidationError("Booking time is outside salon working hours.")

            slot = TimeSlot.objects.filter(
                working_day=working_day,
                service=service,
                start_time=start_time,
                end_time=end_time,
                is_active=True,
            ).first()

            if slot:
                active_count = Booking.objects.filter(
                    salon=salon,
                    service=service,
                    booking_date=booking_date,
                    start_time=start_time,
                ).exclude(status="CANCELLED")
                if self.instance:
                    active_count = active_count.exclude(pk=self.instance.pk)
                if active_count.count() >= slot.capacity:
                    raise serializers.ValidationError("This time slot is full.")

        if staff and booking_date and start_time and end_time:
            overlaps = Booking.objects.filter(
                staff=staff,
                booking_date=booking_date,
                start_time__lt=end_time,
                end_time__gt=start_time,
            ).exclude(status="CANCELLED")
            if self.instance:
                overlaps = overlaps.exclude(pk=self.instance.pk)
            if overlaps.exists():
                raise serializers.ValidationError("Selected staff member already has a booking at this time.")

        return attrs

    def create(self, validated_data):
        # attach logged-in user automatically
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)
