from django.contrib.auth import get_user_model
from django.db import models
from salon.models import Salon, Service, Staff

User = get_user_model()

class Booking(models.Model):
    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("CONFIRMED", "Confirmed"),
        ("CANCELLED", "Cancelled"),
        ("COMPLETED", "Completed"),
    ]

    user = models.ForeignKey(User, related_name="bookings", on_delete=models.CASCADE)
    salon = models.ForeignKey(Salon, related_name="bookings", on_delete=models.CASCADE)
    staff = models.ForeignKey(Staff, related_name="bookings", on_delete=models.SET_NULL, null=True, blank=True)
    service = models.ForeignKey(Service, related_name="bookings", on_delete=models.CASCADE)

    booking_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()

    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="PENDING")
    notes = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("staff", "booking_date", "start_time")  # prevent double-booking
        ordering = ["-booking_date", "-start_time"]

    def __str__(self):
        return f"{self.user} - {self.service} at {self.salon} on {self.booking_date}"