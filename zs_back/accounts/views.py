import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from drf_yasg.utils import swagger_auto_schema
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics, permissions, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated

from .permissions import IsAppAdminOrSuper, IsAppSuperAdmin
from .serializers import SendOTPSerializer, VerifyOTPSerializer, RefreshTokenSerializer, SalonOwnerRequestSerializer, \
    UserProfileSerializer, SalonOwnerRequestAdminUpdateSerializer, AssignSupportUserSerializer, UserAdminSerializer
from .services import *
from .models import UserSession, SalonOwnerRequest

from .swagger_schemas import (
    send_otp_swagger_schema,
    verify_otp_swagger_schema,
    refresh_token_swagger_schema,
    logout_swagger_schema
)


class SendOTPView(APIView):
    """Send OTP code to phone number"""
    permission_classes = [AllowAny]

    @send_otp_swagger_schema
    def post(self, request):
        serializer = SendOTPSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'داده‌های ورودی نامعتبر',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        auth_service = AuthService()
        result = auth_service.send_otp_code(
            phone_number=serializer.validated_data['phone_number']
        )

        if result['success']:
            return Response(result, status=status.HTTP_200_OK)
        else:
            return Response(result, status=status.HTTP_400_BAD_REQUEST)


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        auth_service = AuthService()

        result = auth_service.verify_otp_and_authenticate(
            phone_number=serializer.validated_data["phone_number"],
            otp_code=serializer.validated_data["otp_code"],
        )

        if not result["success"]:
            return Response(result, status=status.HTTP_400_BAD_REQUEST)

        # ✅ normalize same way as service
        normalized_phone = auth_service.sms_service.normalize_phone_number(
            serializer.validated_data["phone_number"]
        )

        user = User.objects.get(phone_number=normalized_phone)

        result["user_type"] = user.user_type
        result["is_verified"] = user.is_verified

        if user.user_type in ["SALON_ADMIN", "SALON_STAFF"]:
            salon_request = SalonOwnerRequest.objects.filter(phone_number=user.phone_number).first()
            result["salon_info"] = {
                "salon_name": salon_request.salon_name if salon_request else None,
                "status": salon_request.status if salon_request else None,
            }

        return Response(result, status=status.HTTP_200_OK)

class RefreshTokenView(APIView):
    """Refresh access token"""
    permission_classes = [AllowAny]

    @refresh_token_swagger_schema
    def post(self, request):
        serializer = RefreshTokenSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'داده‌های ورودی نامعتبر'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Decode refresh token
            payload = jwt.decode(
                serializer.validated_data['refresh_token'],
                settings.SECRET_KEY,
                algorithms=['HS256']
            )

            # Check if it's a refresh token
            if payload.get('token_type') != 'refresh':
                return Response({
                    'success': False,
                    'message': 'نوع توکن نامعتبر'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get user
            user = User.objects.get(id=payload['user_id'])

            # Check if session exists and is active
            session = UserSession.objects.get(
                token=serializer.validated_data['refresh_token'],
                user=user,
                is_active=True
            )

            if session.is_expired():
                session.deactivate()
                return Response({
                    'success': False,
                    'message': 'توکن منقضی شده'
                }, status=status.HTTP_401_UNAUTHORIZED)

            # Generate new access token
            auth_service = AuthService()
            tokens = auth_service._generate_tokens(user)

            return Response({
                'success': True,
                'access_token': tokens['access_token'],
                'token_type': 'Bearer',
                'expires_in': 3600
            })

        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return Response({
                'success': False,
                'message': 'توکن نامعتبر'
            }, status=status.HTTP_401_UNAUTHORIZED)
        except (User.DoesNotExist, UserSession.DoesNotExist):
            return Response({
                'success': False,
                'message': 'جلسه یافت نشد'
            }, status=status.HTTP_401_UNAUTHORIZED)


class LogoutView(APIView):
    """Logout and deactivate session"""

    @logout_swagger_schema
    def post(self, request):
        # Get token from header
        auth_header = request.META.get('HTTP_AUTHORIZATION')
        if not auth_header or not auth_header.startswith('Bearer '):
            return Response({
                'success': False,
                'message': 'توکن یافت نشد'
            }, status=status.HTTP_401_UNAUTHORIZED)

        try:
            token = auth_header.split(' ')[1]
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=['HS256'])

            # Deactivate all user sessions
            UserSession.objects.filter(
                user_id=payload['user_id'],
                is_active=True
            ).update(is_active=False)

            return Response({
                'success': True,
                'message': 'خروج با موفقیت انجام شد'
            })

        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return Response({
                'success': False,
                'message': 'توکن نامعتبر'
            }, status=status.HTTP_401_UNAUTHORIZED)


class SalonOwnerRequestView(APIView):
    """Submit salon owner registration request (no need to be logged in)"""
    permission_classes = [AllowAny]
    serializer_class = SalonOwnerRequestSerializer

    @swagger_auto_schema(
        request_body=SalonOwnerRequestSerializer,
        responses={201: "Created"}
    )
    def post(self, request):
        serializer = SalonOwnerRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'داده‌های ورودی نامعتبر',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        phone_number = serializer.validated_data["phone_number"]

        # اگر درخواست در انتظار بررسی برای این شماره وجود داشته باشد، همان را برگردان
        existing_pending = SalonOwnerRequest.objects.filter(
            phone_number=phone_number,
            status__in=["PENDING", "CONTACTED"]
        ).first()

        try:
            if existing_pending:
                # آپدیت اطلاعات قبلی، status را دست نمی‌زنیم
                for field, value in serializer.validated_data.items():
                    setattr(existing_pending, field, value)
                existing_pending.save()
                salon_request = existing_pending
            else:
                salon_request = serializer.save()

            return Response({
                'success': True,
                'message': 'درخواست شما با موفقیت ثبت شد. در اسرع وقت با شما تماس خواهیم گرفت.',
                'request_id': str(salon_request.id),
                'status': salon_request.status
            }, status=status.HTTP_201_CREATED)

        except Exception:
            return Response({
                'success': False,
                'message': 'خطا در ثبت درخواست'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
class SalonOwnerRequestAdminViewSet(viewsets.ModelViewSet):

    queryset = SalonOwnerRequest.objects.all()
    permission_classes = [IsAuthenticated, IsAppAdminOrSuper]

    def get_serializer_class(self):
        if self.action in ["update", "partial_update", "approve", "reject"]:
            return SalonOwnerRequestAdminUpdateSerializer
        return SalonOwnerRequestSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get("status")
        phone = self.request.query_params.get("phone_number")
        if status_param:
            qs = qs.filter(status=status_param)
        if phone:
            qs = qs.filter(phone_number=phone)
        return qs

    @action(detail=True, methods=["post"], url_path="approve")
    def approve(self, request, pk=None):
        salon_request = self.get_object()
        user = approve_salon_request(salon_request, request.user)
        return Response(
            {
                "detail": "درخواست تایید شد و کاربر سالن‌دار فعال شد.",
                "user_id": str(user.id),
                "phone_number": user.phone_number,
                "user_type": user.user_type,
            },
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=["post"], url_path="reject")
    def reject(self, request, pk=None):
        salon_request = self.get_object()
        salon_request.status = "REJECTED"
        salon_request.reviewed_by = request.user
        salon_request.save(update_fields=["status", "reviewed_by"])
        return Response({"detail": "درخواست رد شد."}, status=status.HTTP_200_OK)



class UserProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint for authenticated users to view or update their profile.
    """
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        # Always return the currently authenticated user
        return self.request.user

class AssignSupportUserView(APIView):
    """
    صاحب اپ (APP_SUPER_ADMIN) می‌تواند:
    - برای یک شماره‌ی موبایل یوزر بسازد (اگر وجود ندارد)
    - نقش آن را به نقش پشتیبان (APP_ADMIN / APP_ACCOUNTANT) تبدیل کند
    """

    permission_classes = [IsAuthenticated, IsAppSuperAdmin]

    @swagger_auto_schema(
        request_body=AssignSupportUserSerializer,
        responses={201: "Created"}
    )
    def post(self, request):
        serializer = AssignSupportUserSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "message": "داده‌های ورودی نامعتبر",
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        phone_number = serializer.validated_data["phone_number"]
        role = serializer.validated_data["role"]

        # تلاش برای پیدا کردن یوزر با این شماره
        user, created = User.objects.get_or_create(
            phone_number=phone_number,
            defaults={
                "user_type": role,
                "is_active": True,
                "is_verified": True,
            },
        )

        # اگر از قبل یوزر بوده، فقط نقش و وضعیتش را اصلاح کن
        if not created:
            user.user_type = role
            user.is_active = True
            user.is_verified = True
            # اگر Soft Delete داری و is_deleted دارد:
            if hasattr(user, "is_deleted") and user.is_deleted:
                user.is_deleted = False
                user.deleted_at = None
            user.save(update_fields=["user_type", "is_active", "is_verified", "is_deleted", "deleted_at"] if hasattr(user, "is_deleted") else ["user_type", "is_active", "is_verified"])

        return Response(
            {
                "success": True,
                "message": "کاربر پشتیبان با موفقیت تنظیم شد.",
                "data": {
                    "id": str(user.id),
                    "phone_number": user.phone_number,
                    "user_type": user.user_type,
                    "is_active": user.is_active,
                    "is_verified": user.is_verified,
                    "is_new_user": created,
                },
            },
            status=status.HTTP_200_OK,
        )


class RemoveSalonRoleView(APIView):
    """
    تبدیل سالن‌دار / سالن‌استف به کاربر عادی (CUSTOMER)
    فقط توسط APP_ADMIN یا APP_SUPER_ADMIN
    """
    permission_classes = [permissions.IsAuthenticated , IsAppAdminOrSuper]

    def post(self, request, user_id):
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"success": False, "message": "کاربر یافت نشد."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            updated_user = remove_salon_role(target_user, request.user)
        except PermissionDenied as e:
            return Response(
                {"success": False, "message": str(e)},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(
            {
                "success": True,
                "message": "نقش سالن‌دار/سالن‌استف از کاربر گرفته شد.",
                "data": UserAdminSerializer(updated_user).data,
            },
            status=status.HTTP_200_OK,
        )