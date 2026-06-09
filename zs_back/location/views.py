from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi

from .models import Province, City
from .permission import IsCreatorOrStaff
from .serializers import ProvinceSerializer, CitySerializer


# -------------------------
# Province Management
# -------------------------
class ProvinceViewSet(viewsets.ModelViewSet):
    """
    Manage provinces and related cities.
    """
    queryset = Province.objects.all()
    serializer_class = ProvinceSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']
    permission_classes = [IsCreatorOrStaff]

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="List provinces",
        operation_description="Retrieve all available provinces. Supports search by name."
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Retrieve a province by ID",
        operation_description="Fetch detailed information for a specific province."
    )
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Create a new province",
        operation_description="Allows staff or creator users to add a new province.",
        request_body=ProvinceSerializer,
        responses={201: ProvinceSerializer}
    )
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Update a province",
        operation_description="Modify the name or details of an existing province.",
        request_body=ProvinceSerializer,
        responses={200: ProvinceSerializer}
    )
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Delete a province",
        operation_description="Delete a province by ID."
    )
    def destroy(self, request, *args, **kwargs):
        return super().destroy(request, *args, **kwargs)

    @swagger_auto_schema(
        method='get',
        tags=["Location"],
        operation_summary="List cities of a province",
        operation_description="Fetch all cities belonging to the given province ID.",
        responses={200: CitySerializer(many=True)}
    )
    @action(detail=True, methods=['get'])
    def cities(self, request, pk=None):
        province = self.get_object()
        cities = province.cities.all()
        serializer = CitySerializer(cities, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


# -------------------------
# City Management
# -------------------------
class CityViewSet(viewsets.ModelViewSet):
    """
    Manage city records.
    """
    queryset = City.objects.all()
    serializer_class = CitySerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']
    permission_classes = [IsCreatorOrStaff]

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="List cities",
        operation_description="Retrieve all cities in the system. Supports search by city name."
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Retrieve a city by ID",
        operation_description="Get detailed information for a single city record."
    )
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Create a new city",
        operation_description="Allows staff or creator users to add a new city to a province.",
        request_body=CitySerializer,
        responses={201: CitySerializer}
    )
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Update a city",
        operation_description="Edit details of an existing city record.",
        request_body=CitySerializer,
        responses={200: CitySerializer}
    )
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @swagger_auto_schema(
        tags=["Location"],
        operation_summary="Delete a city",
        operation_description="Delete a city by ID."
    )
    def destroy(self, request, *args, **kwargs):
        return super().destroy(request, *args, **kwargs)
