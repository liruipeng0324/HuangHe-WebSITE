from .models import CONTENT_STATUS_CHOICES


def has_model_permission(user, model, action):
    if getattr(user, 'is_superuser', False):
        return True
    if user is None:
        return False
    options = getattr(model, '_meta', None)
    if options is None:
        raise TypeError('model must be a Django model class or instance')
    return bool(user.has_perm(f'{options.app_label}.{action}_{options.model_name}'))


def can_publish(user, model):
    return has_model_permission(user, model, 'publish')


def allowed_status_choices(user, model):
    status_choices = list(model._meta.get_field('status').choices)
    if can_publish(user, model):
        return status_choices
    return [CONTENT_STATUS_CHOICES[0]]
