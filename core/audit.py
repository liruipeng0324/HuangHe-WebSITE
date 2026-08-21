from django.contrib.auth import get_user_model

from .models import CmsChangeLog


_AUDIT_FIELDS = {'id', 'created_at', 'updated_at'}


def changed_field_names(instance, previous=None):
    fields = []
    for field in instance._meta.concrete_fields:
        if field.primary_key or not field.editable or field.name in _AUDIT_FIELDS:
            continue
        if previous is None or getattr(instance, field.attname) != getattr(previous, field.attname):
            fields.append(field.name)
    return fields


def record_cms_change(request, instance, action, changed_fields):
    user = getattr(request, 'user', None)
    user_model = get_user_model()
    if not isinstance(user, user_model) or not getattr(user, 'is_authenticated', False):
        user = None

    return CmsChangeLog.objects.create(
        model_label=instance._meta.label_lower,
        object_id=str(instance.pk),
        object_repr=str(instance)[:255],
        action=action,
        operator=user,
        summary={'changed_fields': sorted(set(changed_fields))},
    )
