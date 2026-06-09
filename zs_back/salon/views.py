from django.db.models import Count, Min
from django.shortcuts import get_object_or_404
from rest_framework import generics, status, viewsets, filters
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.views import APIView
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi

from .models import Salon, SalonGallery, WorkingDay, SalonFollower
from .serializers import (
    SalonSerializer, SalonGallerySerializer, WorkingDaySerializer,
    SalonFollowerSerializer, SalonCreateSerializer
)

# ----------------------------
# My Salon Views
# ----------------------------

class MySalonView(generics.RetrieveUpdateAPIView):
    """
    Retrieve or update the logged-in user's salon information.
    """
    serializer_class = SalonSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return get_object_or_404(Salon, owner=self.request.user)

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="Retrieve my salon information",
        operation_description="Returns full salon details for the authenticated salon owner."
    )
    def get(self, request, *args, **kwargs):
        return self.retrieve(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="Update my salon information",
        operation_description="Allows the salon owner to update name, description, address, and other details."
    )
    def put(self, request, *args, **kwargs):
        return self.update(request, *args, **kwargs)


class MySalonGalleryView(APIView):
    """
    Manage the salon gallery (upload images).
    """
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="Upload a new gallery image",
        operation_description="Uploads a new image to the logged-in user's salon gallery.",
        request_body=SalonGallerySerializer,
        responses={201: SalonGallerySerializer}
    )
    def post(self, request):
        salon = get_object_or_404(Salon, owner=request.user)
        serializer = SalonGallerySerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(salon=salon)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MyWorkingDayView(APIView):
    """
    Define or update working days for the salon.
    """
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="Set working days for my salon",
        operation_description="Creates or updates working days with opening/closing hours and closure status.",
        request_body=WorkingDaySerializer(many=True),
        responses={201: WorkingDaySerializer(many=True)}
    )
    def post(self, request):
        salon = get_object_or_404(Salon, owner=request.user)
        serializer = WorkingDaySerializer(data=request.data, many=True)
        if serializer.is_valid():
            for day_data in serializer.validated_data:
                WorkingDay.objects.update_or_create(
                    salon=salon,
                    date=day_data['date'],
                    defaults={
                        'opening_time': day_data['opening_time'],
                        'closing_time': day_data['closing_time'],
                        'is_closed': day_data['is_closed']
                    }
                )

            return Response(
                WorkingDaySerializer(salon.working_days.prefetch_related('time_slots__service'), many=True).data,
                status=status.HTTP_201_CREATED
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ----------------------------
# Salon Creation
# ----------------------------

class CreateSalonView(generics.CreateAPIView):
    """
    Create a new salon (only for authenticated users).
    """
    serializer_class = SalonCreateSerializer
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="Create a new salon",
        operation_description="Allows an authenticated user to create a salon profile.",
        request_body=SalonCreateSerializer,
        responses={201: SalonSerializer}
    )
    def post(self, request, *args, **kwargs):
        return self.create(request, *args, **kwargs)

    def perform_create(self, serializer):
        salon = serializer.save(is_active=False, is_verified=False)
        salon.owner.add(self.request.user)
        if self.request.user.user_type == "CUSTOMER":
            self.request.user.user_type = "SALON_ADMIN"
            self.request.user.save(update_fields=["user_type"])


# ----------------------------
# Public Salon ViewSet
# ----------------------------

class SalonViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Public viewset for listing or retrieving salons.
    """
    serializer_class = SalonSerializer
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'city__name']

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="List all salons",
        operation_description="Returns all available salons with follower and staff count."
    )
    def get_queryset(self):
        queryset = Salon.objects.filter(is_active=True, is_verified=True).annotate(
            follower_count=Count("followers", distinct=True),
            staff_count=Count("staff", distinct=True),
            min_price=Min("services__price"),
        ).order_by("-created_at", "id")
        salon_type = self.request.query_params.get("salon_type")
        if salon_type in ["MEN", "WOMEN"]:
            queryset = queryset.filter(salon_type=salon_type)
        return queryset


# ----------------------------
# Follow / Unfollow a Salon
# ----------------------------

class FollowSalonView(APIView):
    """
    Follow or unfollow a salon.
    """
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        tags=["Customer"],
        operation_summary="Follow or unfollow a salon",
        operation_description="Toggles following status for a salon. If already followed, unfollows it.",
        manual_parameters=[
            openapi.Parameter(
                'salon_id', openapi.IN_PATH,
                description="ID of the salon to follow/unfollow",
                type=openapi.TYPE_INTEGER,
                required=True
            )
        ],
        responses={
            200: openapi.Response(
                description="Follow/unfollow result",
                schema=openapi.Schema(
                    type=openapi.TYPE_OBJECT,
                    properties={
                        'status': openapi.Schema(type=openapi.TYPE_STRING, description="'followed' or 'unfollowed'"),
                        'follower': openapi.Schema(type=openapi.TYPE_OBJECT)
                    }
                )
            )
        }
    )
    def post(self, request, salon_id):
        salon = get_object_or_404(Salon, id=salon_id)
        user = request.user

        follower_obj = SalonFollower.objects.filter(salon=salon, customer__user=user).first()

        if follower_obj:
            follower_obj.delete()
            action = "unfollowed"
            follower_data = None
        else:
            follower_obj = SalonFollower.objects.create(
                salon=salon,
                customer=user.customer
            )
            action = "followed"
            follower_data = SalonFollowerSerializer(follower_obj).data

        return Response({
            "status": action,
            "follower": follower_data
        }, status=status.HTTP_200_OK)
