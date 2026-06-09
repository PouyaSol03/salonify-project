from rest_framework import permissions

class IsCreatorOrStaff(permissions.BasePermission):
    """
    only creator or staff user is allowed for non-safe methods
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        return obj.created_by == request.user or request.user.is_staff
