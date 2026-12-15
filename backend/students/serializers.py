
from pathlib import Path
from PIL import Image
from .models import ActivityLog, StudentFile
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import serializers

from .models import Student


class StudentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Student
        fields = ['id', 'name', 'course']


class UserSerializer(serializers.ModelSerializer):

    role = serializers.ChoiceField(
        choices=['super_admin', 'admin', 'staff'],
        required=False
    )

    password = serializers.CharField(
        write_only=True,
        required=False,
        trim_whitespace=False
    )

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'password',
            'is_active',
            'date_joined',
        ]

        read_only_fields = ['id', 'date_joined']

    def to_representation(self, instance):

        data = super().to_representation(instance)

        if instance.is_superuser:
            data['role'] = 'super_admin'

        elif instance.is_staff:
            data['role'] = 'admin'

        else:
            data['role'] = 'staff'

        return data

    def validate(self, attrs):

        if attrs.get('role') == 'super_admin':
            raise serializers.ValidationError({
                'role': 'Super Admin creation is not allowed here.'
            })

        if self.instance and self.instance.is_superuser:
            raise serializers.ValidationError(
                'Super Admin accounts cannot be modified.'
            )

        password = attrs.get('password')

        if self.instance is None and not password:
            raise serializers.ValidationError({
                'password': 'Password is required.'
            })

        if password is not None:

            user = User(
                username=attrs.get(
                    'username',
                    getattr(self.instance, 'username', '')
                ),
                email=attrs.get(
                    'email',
                    getattr(self.instance, 'email', '')
                ),
                first_name=attrs.get(
                    'first_name',
                    getattr(self.instance, 'first_name', '')
                ),
                last_name=attrs.get(
                    'last_name',
                    getattr(self.instance, 'last_name', '')
                ),
            )

            try:
                validate_password(password, user=user)

            except ValidationError as error:
                raise serializers.ValidationError({
                    'password': error.messages
                })

        return attrs

    def create(self, validated_data):

        role = validated_data.pop('role', 'staff')
        password = validated_data.pop('password')

        user = User.objects.create_user(
            password=password,
            is_staff=(role == 'admin'),
            is_superuser=False,
            **validated_data
        )

        return user

    def update(self, instance, validated_data):

        role = validated_data.pop('role', None)
        password = validated_data.pop('password', None)

        for field, value in validated_data.items():
            setattr(instance, field, value)

        if role is not None:
            instance.is_staff = role == 'admin'
            instance.is_superuser = False

        if password is not None:
            instance.set_password(password)

        instance.save()

        return instance


class ActivityLogSerializer(serializers.ModelSerializer):

    class Meta:
        model = ActivityLog

        fields = [
            'id',
            'actor',
            'action',
            'target',
            'description',
            'created_at',
        ]

        read_only_fields = fields


class StudentFileSerializer(serializers.ModelSerializer):

    file = serializers.FileField(write_only=True)

    class Meta:
        model = StudentFile

        fields = [
            'id',
            'student',
            'file',
            'original_name',
            'file_type',
            'uploaded_at',
        ]

        read_only_fields = [
            'id',
            'original_name',
            'uploaded_at',
        ]

    def validate(self, attrs):
        uploaded_file = attrs['file']
        file_type = attrs['file_type']

        if uploaded_file.size > 5 * 1024 * 1024:
            raise serializers.ValidationError({
                'file': 'Maximum file size is 5 MB.'
            })

        extension = Path(
            uploaded_file.name
        ).suffix.lower()

        if file_type == 'photo':
            if extension not in [
                '.jpg', '.jpeg', '.png'
            ]:
                raise serializers.ValidationError({
                    'file': 'Only JPG and PNG images are allowed.'
                })

            try:
                with Image.open(uploaded_file) as image:
                    if image.format not in ['JPEG', 'PNG']:
                        raise ValueError('Invalid image format')

                    if image.width * image.height > 20000000:
                        raise ValueError('Image is too large')

                    image.verify()

            except Exception:
                raise serializers.ValidationError({
                    'file': 'Invalid or unsupported image.'
                })

            finally:
                uploaded_file.seek(0)

        elif file_type == 'document':
            if extension != '.pdf':
                raise serializers.ValidationError({
                    'file': 'Only PDF documents are allowed.'
                })

            signature = uploaded_file.read(5)
            uploaded_file.seek(0)

            if signature != b'%PDF-':
                raise serializers.ValidationError({
                    'file': 'Invalid PDF document.'
                })

        return attrs

    def create(self, validated_data):
        uploaded_file = validated_data['file']

        validated_data['original_name'] = Path(
            uploaded_file.name
        ).name[:255]

        return super().create(validated_data)
