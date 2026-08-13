def resolve_image_url(instance):
    image = getattr(instance, 'image', None)
    if image and getattr(image, 'name', ''):
        return image.url
    return str(getattr(instance, 'legacy_image_path', '') or '')
