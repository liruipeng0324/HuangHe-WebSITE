from .image_processing import resolve_image_metadata


def _safe_file_url(file_field):
    if not file_field or not getattr(file_field, 'name', ''):
        return ''
    name = str(file_field.name)
    if name.startswith(('/cable-assets/', 'cable-assets/')):
        return name if name.startswith('/') else f'/{name}'
    try:
        return file_field.url
    except (AttributeError, ValueError):
        return ''


def resolve_image_url(instance):
    optimized = _safe_file_url(getattr(instance, 'optimized_image', None))
    if optimized:
        return optimized

    image = getattr(instance, getattr(instance, 'source_image_field', 'image'), None)
    image_url = _safe_file_url(image)
    if image_url:
        return image_url
    return str(getattr(instance, 'legacy_image_path', '') or '')


def serialize_image_metadata(instance):
    return resolve_image_metadata(instance)
