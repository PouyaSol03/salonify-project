from rest_framework.permissions import BasePermission


class IsAppSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.user_type == "APP_SUPER_ADMIN"
        )


class IsAppAdminOrSuper(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.user_type in ["APP_ADMIN", "APP_SUPER_ADMIN"]
        )