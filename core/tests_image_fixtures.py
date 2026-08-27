from io import BytesIO

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile


def make_test_image_upload(name='image.png', size=(1200, 800), image_format='PNG'):
    buffer = BytesIO()
    mode = 'RGBA' if image_format == 'PNG' else 'RGB'
    Image.new(mode, size, (22, 135, 217, 255)).save(buffer, format=image_format)
    return SimpleUploadedFile(
        name,
        buffer.getvalue(),
        content_type=f'image/{image_format.lower()}',
    )
