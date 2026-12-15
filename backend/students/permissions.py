
from rest_framework.permissions import BasePermission


class StudentPermission(BasePermission):

    message = 'You do not have permission to perform this action.'

    def has_permission(self, request, view):

        user = request.user

        if not user.is_authenticated or not user.is_active:
            return False

        # Super Admin - Full access
        if user.is_superuser:
            return True

        # Admin - Student management access
        if user.is_staff:
            return True

        # Staff - View, Add and Edit only
        return request.method in [
            'GET',
            'HEAD',
            'OPTIONS',
            'POST',
            'PUT',
            'PATCH',
        ]


class IsSuperAdmin(BasePermission):

    message = 'Only Super Admin can access this feature.'

    def has_permission(self, request, view):

        user = request.user

        return bool(
            user.is_authenticated
            and user.is_active
            and user.is_superuser
        )
