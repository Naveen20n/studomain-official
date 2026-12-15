
import uuid
from pathlib import Path

from django.conf import settings
from django.db import models


class Student(models.Model):
    name = models.CharField(max_length=100)
    course = models.CharField(max_length=100)

    def __str__(self):
        return self.name


class ActivityLog(models.Model):
    actor = models.CharField(max_length=150)

    action = models.CharField(max_length=100)

    target = models.CharField(
        max_length=200,
        blank=True
    )

    description = models.TextField(blank=True)

    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True
    )

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f'{self.actor} - {self.action}'


def student_file_path(instance, filename):
    extension = Path(filename).suffix.lower()

    return (
        f'students/{instance.student_id}/'
        f'{uuid.uuid4().hex}{extension}'
    )


class StudentFile(models.Model):
    FILE_TYPES = [
        ('photo', 'Photo'),
        ('document', 'Document'),
    ]

    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='files'
    )

    file = models.FileField(
        upload_to=student_file_path
    )

    original_name = models.CharField(
        max_length=255
    )

    file_type = models.CharField(
        max_length=20,
        choices=FILE_TYPES
    )

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True
    )

    uploaded_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.original_name
