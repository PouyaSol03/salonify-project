from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import SendOTPView, VerifyOTPView, RefreshTokenView, LogoutView, SalonOwnerRequestAdminViewSet, \
    UserProfileView, AssignSupportUserView, SalonOwnerRequestView, RemoveSalonRoleView

router = DefaultRouter()
app_name = 'accounts'
router.register(r'salon-requests', SalonOwnerRequestAdminViewSet, basename='admin-salon-requests')

urlpatterns = [
    path(
        "users/<uuid:user_id>/remove-salon-role/",
        RemoveSalonRoleView.as_view(),
        name="remove-salon-role",
    ),
    path("assign-support/", AssignSupportUserView.as_view(), name="assign-support-user"),
    path("register-salon/", SalonOwnerRequestView.as_view(), name="salon-requests"),

    path('auth/send-otp/', SendOTPView.as_view(), name='send_otp'),
    path('auth/verify-otp/', VerifyOTPView.as_view(), name='verify_otp'),
    path('auth/refresh-token/', RefreshTokenView.as_view(), name='refresh_token'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    # path('salon-owner/request/', SalonOwnerRequestAdminViewSet.as_view(), name='salon_owner_request'),
    path('profile/', UserProfileView.as_view(), name='user-profile'),

]
urlpatterns += router.urls
