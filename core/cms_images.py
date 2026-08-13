from .services.image_url import resolve_image_url


def resolve_content_image(instance):
    return resolve_image_url(instance)
