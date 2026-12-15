
from django.contrib.auth.models import User
from django.db import transaction
from django.http import FileResponse

from rest_framework import viewsets
from rest_framework.decorators import (
    api_view,
    permission_classes,
    action
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Student, ActivityLog, StudentFile

from .serializers import (
    StudentSerializer,
    UserSerializer,
    ActivityLogSerializer,
    StudentFileSerializer
)

from .permissions import (
    StudentPermission,
    IsSuperAdmin
)

from .audit import record_activity


class StudentViewSet(viewsets.ModelViewSet):

    queryset = Student.objects.all().order_by('id')

    serializer_class = StudentSerializer

    permission_classes = [
        IsAuthenticated,
        StudentPermission
    ]

    @transaction.atomic
    def perform_create(self, serializer):
        student = serializer.save()

        record_activity(
            self.request.user,
            'STUDENT_CREATED',
            f'Student #{student.id}',
            'Student record created'
        )

    @transaction.atomic
    def perform_update(self, serializer):
        student = serializer.save()

        record_activity(
            self.request.user,
            'STUDENT_UPDATED',
            f'Student #{student.id}',
            'Student record updated'
        )

    @transaction.atomic
    def perform_destroy(self, instance):
        student_id = instance.id

        instance.delete()

        record_activity(
            self.request.user,
            'STUDENT_DELETED',
            f'Student #{student_id}',
            'Student record deleted'
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_profile(request):

    user = request.user

    if user.is_superuser:
        role = 'super_admin'
    elif user.is_staff:
        role = 'admin'
    else:
        role = 'staff'

    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'role': role,
        'is_superuser': user.is_superuser,
        'is_staff': user.is_staff,
    })


class UserViewSet(viewsets.ModelViewSet):

    queryset = User.objects.all().order_by('id')

    serializer_class = UserSerializer

    permission_classes = [
        IsAuthenticated,
        IsSuperAdmin
    ]

    http_method_names = [
        'get', 'post', 'patch', 'head', 'options'
    ]

    @transaction.atomic
    def perform_create(self, serializer):
        user = serializer.save()

        record_activity(
            self.request.user,
            'USER_CREATED',
            f'User #{user.id}',
            'New account created'
        )

    @transaction.atomic
    def perform_update(self, serializer):

        changed_fields = set(
            serializer.validated_data.keys()
        )

        user = serializer.save()

        if 'role' in changed_fields:
            record_activity(
                self.request.user,
                'ROLE_CHANGED',
                f'User #{user.id}',
                'Account role updated'
            )

        if 'is_active' in changed_fields:
            record_activity(
                self.request.user,
                'USER_ACTIVATED'
                if user.is_active
                else 'USER_DEACTIVATED',
                f'User #{user.id}'
            )

        if 'password' in changed_fields:
            record_activity(
                self.request.user,
                'PASSWORD_RESET',
                f'User #{user.id}',
                'Account password reset'
            )

        profile_fields = {
            'username',
            'email',
            'first_name',
            'last_name'
        }

        if changed_fields & profile_fields:
            record_activity(
                self.request.user,
                'USER_UPDATED',
                f'User #{user.id}',
                'Account details updated'
            )


class LoggedTokenObtainPairView(TokenObtainPairView):

    def post(self, request, *args, **kwargs):

        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        record_activity(
            serializer.user,
            'LOGIN_SUCCESS',
            'Authentication',
            'JWT login successful'
        )

        return Response(serializer.validated_data)


class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):

    queryset = ActivityLog.objects.all()

    serializer_class = ActivityLogSerializer

    permission_classes = [
        IsAuthenticated,
        IsSuperAdmin
    ]

    pagination_class = None

    def list(self, request, *args, **kwargs):
        logs = self.get_queryset()[:200]

        serializer = self.get_serializer(
            logs,
            many=True
        )

        return Response(serializer.data)


class StudentFileViewSet(viewsets.ModelViewSet):

    queryset = StudentFile.objects.all().order_by(
        '-uploaded_at'
    )

    serializer_class = StudentFileSerializer

    permission_classes = [
        IsAuthenticated,
        StudentPermission
    ]

    parser_classes = [
        MultiPartParser,
        FormParser
    ]

    http_method_names = [
        'get', 'post', 'head', 'options'
    ]

    def get_queryset(self):
        queryset = super().get_queryset()

        student_id = self.request.query_params.get(
            'student'
        )

        if student_id is not None:
            if not student_id.isdigit():
                return queryset.none()

            queryset = queryset.filter(
                student_id=student_id
            )

        return queryset

    @transaction.atomic
    def perform_create(self, serializer):

        student_file = serializer.save(
            uploaded_by=self.request.user
        )

        record_activity(
            self.request.user,
            'FILE_UPLOADED',
            f'Student #{student_file.student_id}',
            student_file.file_type
        )

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):

        student_file = self.get_object()

        return FileResponse(
            student_file.file.open('rb'),
            as_attachment=True,
            filename=student_file.original_name,
            content_type='application/octet-stream'
        )
