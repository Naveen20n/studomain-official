from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    StudentViewSet,
    UserViewSet,
    ActivityLogViewSet,
    StudentFileViewSet
)

router = DefaultRouter()

router.register(
    r'students',
    StudentViewSet,
    basename='student'
)

router.register(
    r'users',
    UserViewSet,
    basename='user'
)

router.register(
    r'activity-logs',
    ActivityLogViewSet,
    basename='activity-log'
)

router.register(
    r'student-files',
    StudentFileViewSet,
    basename='student-file'
)

urlpatterns = [
    path('', include(router.urls)),
]