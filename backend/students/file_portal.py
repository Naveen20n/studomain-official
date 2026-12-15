
from django.contrib.auth.decorators import login_required
from django.contrib.auth import logout
from django.contrib.auth.views import LoginView
from django.db import transaction
from django.shortcuts import (
    get_object_or_404,
    render,
    redirect
)
from django.http import (
    HttpResponseForbidden,
    FileResponse
)
from django.views.decorators.http import (
    require_POST,
    require_http_methods
)

from .models import Student, StudentFile
from .serializers import StudentFileSerializer
from .audit import record_activity


class FilePortalLoginView(LoginView):

    template_name = 'students/login.html'

    def form_valid(self, form):

        response = super().form_valid(form)

        record_activity(
            self.request.user,
            'LOGIN_SUCCESS',
            'File Portal',
            'Browser login successful'
        )

        return response


@login_required(login_url='/files/login/')
@require_http_methods(['GET', 'POST'])
def student_files(request, student_id):

    if not request.user.is_active:
        return HttpResponseForbidden()

    student = get_object_or_404(
        Student,
        pk=student_id
    )

    errors = None

    if request.method == 'POST':

        serializer = StudentFileSerializer(
            data={
                'student': student.id,
                'file_type': request.POST.get(
                    'file_type'
                ),
                'file': request.FILES.get('file')
            }
        )

        if serializer.is_valid():

            with transaction.atomic():

                student_file = serializer.save(
                    uploaded_by=request.user
                )

                record_activity(
                    request.user,
                    'FILE_UPLOADED',
                    f'Student #{student.id}',
                    student_file.file_type
                )

            return redirect(
                'student-file-portal',
                student_id=student.id
            )

        errors = serializer.errors

    return render(
        request,
        'students/files.html',
        {
            'student': student,
            'files': student.files.all().order_by(
                '-uploaded_at'
            ),
            'errors': errors
        }
    )


@login_required(login_url='/files/login/')
def portal_download(request, file_id):

    if not request.user.is_active:
        return HttpResponseForbidden()

    student_file = get_object_or_404(
        StudentFile,
        pk=file_id
    )

    return FileResponse(
        student_file.file.open('rb'),
        as_attachment=True,
        filename=student_file.original_name,
        content_type='application/octet-stream'
    )


@require_POST
def portal_logout(request):

    logout(request)

    return redirect('file-login')
