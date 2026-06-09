from datetime import date
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from django.db.models import Sum, Count, Max
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi

from booking.models import Booking
from booking.serializers import BookingSerializer
from salon.models import Salon, Service, WorkingDay, TimeSlot, SalonGallery, SalonVerificationDocument, Staff
from salon.serializers import (
    ServiceSerializer, WorkingDaySerializer,
    TimeSlotSerializer, SalonGallerySerializer, SalonVerificationDocumentSerializer, StaffSerializer,
)

TAGS = ["Salon Panel"]


# --- Permissions ---
class IsSalonAdminOrStaff(permissions.BasePermission):
    """Permission class allowing only salon admins or staff"""
    def has_permission(self, request, view):
        return getattr(request.user, "user_type", None) in ["SALON_ADMIN", "SALON_STAFF"]


def get_user_salon(user, owner_only=False):
    salon_qs = Salon.objects.filter(owner=user)
    if not owner_only:
        salon_qs = (salon_qs | Salon.objects.filter(staff_members=user)).distinct()
    return salon_qs.first()


def get_owned_salon_or_403(user):
    salon = get_user_salon(user, owner_only=True)
    if not salon:
        raise PermissionDenied("Only a salon owner can manage this resource.")
    return salon


# --- Dashboard ---
class SalonDashboardViewSet(viewsets.ViewSet):
    """Salon Panel Dashboard APIs"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]

    @swagger_auto_schema(
        tags=TAGS,
        operation_summary="Get salon dashboard statistics",
        operation_description="Returns today's and weekly bookings, completed services, total revenue, and follower count.",
        responses={200: openapi.Response(description="Dashboard data returned successfully")}
    )
    def list(self, request):
        user = request.user
        salon = get_user_salon(user)
        if not salon:
            return Response({"detail": "Salon not found."}, status=status.HTTP_404_NOT_FOUND)

        today = date.today()
        total_today = Booking.objects.filter(salon=salon, booking_date=today).count()
        total_week = Booking.objects.filter(salon=salon, booking_date__gte=today - timezone.timedelta(days=7)).count()
        
        completed_services = Service.objects.filter(salon=salon, is_active=True).count()
        
        from transaction.models import Payment
        revenue_data = Payment.objects.filter(booking__salon=salon, status="SUCCESS").aggregate(total=Sum('amount_irt'))
        total_revenue = revenue_data['total'] or 0
        follower_count = salon.followers.count()

        return Response({
            "total_today": total_today,
            "total_week": total_week,
            "completed_services": completed_services,
            "total_revenue": total_revenue,
            "follower_count": follower_count
        })

    @swagger_auto_schema(
        tags=TAGS,
        operation_summary="Get salon analytics, popular services, and customer monitoring list",
        responses={200: openapi.Response(description="Analytics data returned successfully")}
    )
    @action(detail=False, methods=["get"], url_path="analytics")
    def analytics(self, request):
        user = request.user
        salon = get_user_salon(user)
        if not salon:
            return Response({"detail": "Salon not found."}, status=status.HTTP_404_NOT_FOUND)

        # 1. Total bookings count & group by status
        bookings_by_status = Booking.objects.filter(salon=salon).values('status').annotate(count=Count('id'))
        status_counts = {choice[0]: 0 for choice in Booking.STATUS_CHOICES}
        for item in bookings_by_status:
            status_counts[item['status']] = item['count']
        
        from transaction.models import Payment
        successful_payments = Payment.objects.filter(booking__salon=salon, status=Payment.Status.SUCCESS)
        all_payments = Payment.objects.filter(booking__salon=salon)
        today = timezone.localdate()
        week_start = today - timezone.timedelta(days=6)
        month_start = today - timezone.timedelta(days=29)

        daily_income = successful_payments.filter(created_at__date=today).aggregate(total=Sum("amount_irt"))["total"] or 0
        weekly_income = successful_payments.filter(created_at__date__gte=week_start).aggregate(total=Sum("amount_irt"))["total"] or 0
        monthly_income = successful_payments.filter(created_at__date__gte=month_start).aggregate(total=Sum("amount_irt"))["total"] or 0
        total_revenue = successful_payments.aggregate(total=Sum("amount_irt"))["total"] or 0
        owner_share = successful_payments.aggregate(total=Sum("salon_share"))["total"] or 0
        platform_share = successful_payments.aggregate(total=Sum("app_share"))["total"] or 0
        payments_by_status = all_payments.values("status").annotate(count=Count("id"))
        payment_status_counts = {choice[0]: 0 for choice in Payment.Status.choices}
        for item in payments_by_status:
            payment_status_counts[item["status"]] = item["count"]

        # 3. Popular services
        popular_services = Service.objects.filter(salon=salon).annotate(
            bookings_count=Count('bookings')
        ).order_by('-bookings_count')[:5]
        services_data = [{
            "id": s.id,
            "name": s.name,
            "bookings_count": s.bookings_count,
            "price": float(s.price)
        } for s in popular_services]

        # 4. Customer monitoring
        customers_data = []
        user_bookings = Booking.objects.filter(salon=salon).values('user').annotate(
            bookings_count=Count('id'),
            last_booking=Max('booking_date'),
        )
        from django.contrib.auth import get_user_model
        UserModel = get_user_model()
        for ub in user_bookings:
            user_id = ub['user']
            try:
                u = UserModel.objects.get(pk=user_id)
            except UserModel.DoesNotExist:
                continue
            
            spent = Payment.objects.filter(
                booking__salon=salon, 
                booking__user=u, 
                status="SUCCESS"
            ).aggregate(total=Sum('amount_irt'))['total'] or 0
            
            try:
                customer_profile = u.customer
                full_name = customer_profile.full_name
                phone_number = customer_profile.phone_number
            except Exception:
                full_name = "کاربر سیستم"
                phone_number = u.phone_number
                
            customers_data.append({
                "id": str(u.id),
                "full_name": full_name,
                "phone_number": phone_number,
                "bookings_count": ub['bookings_count'],
                "last_booking": ub['last_booking'].strftime("%Y-%m-%d") if ub['last_booking'] else None,
                "total_spent": spent
            })

        return Response({
            "status_counts": status_counts,
            "daily_income": daily_income,
            "weekly_income": weekly_income,
            "monthly_income": monthly_income,
            "total_revenue": total_revenue,
            "owner_share": owner_share,
            "platform_share": platform_share,
            "payment_status_counts": payment_status_counts,
            "popular_services": services_data,
            "customers": customers_data
        })


# --- Bookings Management ---
class SalonBookingViewSet(viewsets.ModelViewSet):
    """Salon bookings management (for staff/admin)"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = BookingSerializer

    @swagger_auto_schema(tags=TAGS, operation_summary="List salon bookings")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve a booking")
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Create a booking")
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Update a booking")
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Partial update a booking")
    def partial_update(self, request, *args, **kwargs):
        return super().partial_update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Delete a booking")
    def destroy(self, request, *args, **kwargs):
        return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=TAGS,
        operation_summary="Queryset (by role)",
        operation_description="Admin sees bookings for owned salon(s); staff sees bookings assigned to them."
    )
    def get_queryset(self):
        user = self.request.user
        if user.user_type == "SALON_ADMIN":
            return Booking.objects.filter(salon__owner=user)
        elif user.user_type == "SALON_STAFF":
            return Booking.objects.filter(staff__user=user)
        return Booking.objects.none()

    @swagger_auto_schema(
        method='post',
        tags=TAGS,
        operation_summary="Change booking status",
        operation_description="Change booking status to CONFIRMED, CANCELLED, or COMPLETED.",
        request_body=openapi.Schema(
            type=openapi.TYPE_OBJECT,
            properties={
                'status': openapi.Schema(
                    type=openapi.TYPE_STRING, enum=["CONFIRMED", "CANCELLED", "COMPLETED"],
                    description="New booking status"
                )
            },
            required=['status']
        ),
        responses={200: BookingSerializer()}
    )
    @action(detail=True, methods=["post"])
    def change_status(self, request, pk=None):
        booking = self.get_object()
        new_status = request.data.get("status")
        if new_status not in ["CONFIRMED", "CANCELLED", "COMPLETED"]:
            return Response({"detail": "Invalid status"}, status=400)
        booking.status = new_status
        booking.save(update_fields=["status"])
        return Response({"status": booking.status}, status=200)


# --- Services Management ---
class SalonServiceViewSet(viewsets.ModelViewSet):
    """Manage salon services"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = ServiceSerializer

    @swagger_auto_schema(tags=TAGS, operation_summary="List salon services")
    def list(self, request, *args, **kwargs): return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve a service")
    def retrieve(self, request, *args, **kwargs): return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Create a service")
    def create(self, request, *args, **kwargs): return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Update a service")
    def update(self, request, *args, **kwargs): return super().update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Partial update a service")
    def partial_update(self, request, *args, **kwargs): return super().partial_update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Delete a service")
    def destroy(self, request, *args, **kwargs): return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Queryset (by role)")
    def get_queryset(self):
        user = self.request.user
        return (Service.objects.filter(salon__owner=user) | Service.objects.filter(salon__staff_members=user)).distinct()

    @swagger_auto_schema(tags=TAGS, operation_summary="Create service for my salon")
    def perform_create(self, serializer):
        serializer.save(salon=get_owned_salon_or_403(self.request.user))


# --- Working Days ---
class WorkingDayViewSet(viewsets.ModelViewSet):
    """Salon working day management"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = WorkingDaySerializer

    @swagger_auto_schema(tags=TAGS, operation_summary="List working days")
    def list(self, request, *args, **kwargs): return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve a working day")
    def retrieve(self, request, *args, **kwargs): return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Create a working day")
    def create(self, request, *args, **kwargs): return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Update a working day")
    def update(self, request, *args, **kwargs): return super().update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Partial update a working day")
    def partial_update(self, request, *args, **kwargs): return super().partial_update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Delete a working day")
    def destroy(self, request, *args, **kwargs): return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Queryset (by role)")
    def get_queryset(self):
        user = self.request.user
        return (
            WorkingDay.objects.filter(salon__owner=user) | WorkingDay.objects.filter(salon__staff_members=user)
        ).distinct()

    @swagger_auto_schema(tags=TAGS, operation_summary="Create working day for my salon")
    def perform_create(self, serializer):
        serializer.save(salon=get_owned_salon_or_403(self.request.user))


# --- Time Slots ---
class TimeSlotViewSet(viewsets.ModelViewSet):
    """Salon time slot management"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = TimeSlotSerializer

    @swagger_auto_schema(tags=TAGS, operation_summary="List time slots")
    def list(self, request, *args, **kwargs): return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve a time slot")
    def retrieve(self, request, *args, **kwargs): return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Create a time slot")
    def create(self, request, *args, **kwargs): return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Update a time slot")
    def update(self, request, *args, **kwargs): return super().update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Partial update a time slot")
    def partial_update(self, request, *args, **kwargs): return super().partial_update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Delete a time slot")
    def destroy(self, request, *args, **kwargs): return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Queryset (by role)")
    def get_queryset(self):
        user = self.request.user
        return (TimeSlot.objects.filter(working_day__salon__owner=user) | TimeSlot.objects.filter(
            working_day__salon__staff_members=user
        )).distinct()


# --- Salon Gallery ---
class SalonGalleryViewSet(viewsets.ModelViewSet):
    """Salon gallery management"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = SalonGallerySerializer

    @swagger_auto_schema(tags=TAGS, operation_summary="List gallery images")
    def list(self, request, *args, **kwargs): return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve a gallery image")
    def retrieve(self, request, *args, **kwargs): return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Upload a gallery image")
    def create(self, request, *args, **kwargs): return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Update a gallery image")
    def update(self, request, *args, **kwargs): return super().update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Partial update a gallery image")
    def partial_update(self, request, *args, **kwargs): return super().partial_update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Delete a gallery image")
    def destroy(self, request, *args, **kwargs): return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Queryset (by role)")
    def get_queryset(self):
        user = self.request.user
        return (
            SalonGallery.objects.filter(salon__owner=user) | SalonGallery.objects.filter(salon__staff_members=user)
        ).distinct()

    @swagger_auto_schema(tags=TAGS, operation_summary="Create gallery image for my salon")
    def perform_create(self, serializer):
        serializer.save(salon=get_owned_salon_or_403(self.request.user))


class SalonVerificationDocumentViewSet(viewsets.ModelViewSet):
    """Salon verification document uploads for owners"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = SalonVerificationDocumentSerializer
    pagination_class = None

    @swagger_auto_schema(tags=TAGS, operation_summary="List salon verification documents")
    def list(self, request, *args, **kwargs): return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Upload salon verification document")
    def create(self, request, *args, **kwargs): return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve salon verification document")
    def retrieve(self, request, *args, **kwargs): return super().retrieve(request, *args, **kwargs)

    def get_queryset(self):
        return SalonVerificationDocument.objects.filter(salon__owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(salon=get_owned_salon_or_403(self.request.user))


# --- Staff Management ---
class StaffViewSet(viewsets.ModelViewSet):
    """Salon staff management"""
    permission_classes = [permissions.IsAuthenticated, IsSalonAdminOrStaff]
    serializer_class = StaffSerializer

    @swagger_auto_schema(tags=TAGS, operation_summary="List staff members")
    def list(self, request, *args, **kwargs): return super().list(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Retrieve a staff member")
    def retrieve(self, request, *args, **kwargs): return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Add a new staff member")
    def create(self, request, *args, **kwargs): return super().create(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Update a staff member")
    def update(self, request, *args, **kwargs): return super().update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Partial update a staff member")
    def partial_update(self, request, *args, **kwargs): return super().partial_update(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Delete a staff member")
    def destroy(self, request, *args, **kwargs): return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(tags=TAGS, operation_summary="Queryset (owners only)")
    def get_queryset(self):
        user = self.request.user
        return Staff.objects.filter(salon__owner=user)

    @swagger_auto_schema(tags=TAGS, operation_summary="Create staff for my salon")
    def perform_create(self, serializer):
        serializer.save(salon=get_owned_salon_or_403(self.request.user))
