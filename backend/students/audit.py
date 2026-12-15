
from .models import ActivityLog


def record_activity(
    user,
    action,
    target='',
    description=''
):
    ActivityLog.objects.create(
        actor=user.username,
        action=action,
        target=str(target),
        description=description
    )
