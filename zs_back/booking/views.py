# booking/views.py
from rest_framework import viewsets, permissions, filters
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi
from .models import Booking
from .serializers import BookingSerializer

class BookingViewSet(viewsets.ModelViewSet):
    """
    BookingViewSet allows:
    - Customers to create and view their bookings.
    - Salon staff/admin to view and manage bookings of their salon.
    - Superusers to view all bookings.
    """
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["salon__name", "service__name", "staff__user__phone_number"]
    ordering_fields = ["booking_date", "start_time"]

    @swagger_auto_schema(
        operation_description="List all bookings for the logged-in user. Staff/admin see bookings of their salon.",
        manual_parameters=[
            openapi.Parameter(
                'status', openapi.IN_QUERY, description="Filter by booking status",
                type=openapi.TYPE_STRING
            ),
            openapi.Parameter(
                'booking_date', openapi.IN_QUERY, description="Filter by booking date (YYYY-MM-DD)",
                type=openapi.FORMAT_DATE
            ),
        ]
    )
    def get_queryset(self):
        user = self.request.user
        if user.user_type == "CUSTOMER":
            return Booking.objects.filter(user=user)
        elif user.user_type == "SALON_ADMIN":
            return Booking.objects.filter(salon__owner=user)
        elif user.user_type == "SALON_STAFF":
            return Booking.objects.filter(salon__staff__user=user)
        elif user.is_superuser:
            return Booking.objects.all()
        return Booking.objects.none()
