from rest_framework.views import APIView
from rest_framework import viewsets
from .response import ResponseMixin

class BaseAPIView(APIView, ResponseMixin):
    """Base API view with standardized response including message, data, error."""
    pass

class BaseViewSet(viewsets.ModelViewSet, ResponseMixin):
    """Base viewset with standardized response including message, data, error."""
    pass