
from django.contrib import admin
from django.urls import path, include
from django.http import HttpResponse

from rest_framework_simplejwt.views import (
    TokenRefreshView,
    TokenVerifyView
)

from students.views import (
    user_profile,
    LoggedTokenObtainPairView
)

from students.file_portal import (
    FilePortalLoginView,
    student_files,
    portal_download,
    portal_logout
)

urlpatterns = [

    path('admin/', admin.site.urls),

    path('api/', include('students.urls')),

    path(
        'api/token/',
        LoggedTokenObtainPairView.as_view(),
        name='token_obtain_pair'
    ),

    path(
        'api/token/refresh/',
        TokenRefreshView.as_view(),
        name='token_refresh'
    ),

    path(
        'api/token/verify/',
        TokenVerifyView.as_view(),
        name='token_verify'
    ),

    path(
        'api/profile/',
        user_profile,
        name='user_profile'
    ),

    path(
        'files/',
        lambda request: HttpResponse(
            'Open a student file page from Student Manager.'
        ),
        name='files-home'
    ),

    path(
        'files/login/',
        FilePortalLoginView.as_view(
            next_page='/files/'
        ),
        name='file-login'
    ),

    path(
        'files/logout/',
        portal_logout,
        name='file-logout'
    ),

    path(
        'files/<int:student_id>/',
        student_files,
        name='student-file-portal'
    ),

    path(
        'files/download/<int:file_id>/',
        portal_download,
        name='portal-download'
    ),
]
