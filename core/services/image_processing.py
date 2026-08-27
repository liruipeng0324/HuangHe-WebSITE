from decimal import Decimal, ROUND_HALF_UP
from io import BytesIO
from math import ceil
from os.path import basename, splitext
from uuid import uuid4

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageChops, ImageOps, UnidentifiedImageError


MAX_WEB_IMAGE_DIMENSION = 2400
WEB_IMAGE_QUALITY = 88
RATIO_QUANTUM = Decimal('0.0001')
PARTNER_TARGET_CONTENT_RATIO = 0.70
CONTENT_BACKGROUND_TOLERANCE = 18
CONTENT_ALPHA_FULL_THRESHOLD = 48


def _rewind(file_obj):
    try:
        file_obj.seek(0)
    except (AttributeError, OSError):
        pass


def _read_source_bytes(file_obj):
    opened_here = False
    if getattr(file_obj, 'closed', False) and hasattr(file_obj, 'open'):
        file_obj.open('rb')
        opened_here = True
    _rewind(file_obj)
    try:
        return file_obj.read()
    except (AttributeError, OSError, ValueError) as exc:
        raise ValidationError('上传的文件无法读取。') from exc
    finally:
        _rewind(file_obj)
        if opened_here and hasattr(file_obj, 'close'):
            file_obj.close()


def _open_or_raise(file_obj):
    source = BytesIO(_read_source_bytes(file_obj))
    try:
        image = Image.open(source)
        image.load()
        oriented = ImageOps.exif_transpose(image)
        copied = oriented.copy()
        oriented.close()
        if image is not oriented:
            image.close()
        return copied
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValidationError('上传的文件不是可读取的图片。') from exc
    finally:
        source.close()


def _oriented_image(file_obj):
    return _open_or_raise(file_obj)


def _ratio(width, height):
    return float(
        (Decimal(width) / Decimal(height)).quantize(RATIO_QUANTUM, rounding=ROUND_HALF_UP)
    )


def inspect_image(file_obj):
    image = _oriented_image(file_obj)
    try:
        return {
            'width': image.width,
            'height': image.height,
            'ratio': _ratio(image.width, image.height),
        }
    finally:
        image.close()


def _is_light_neutral(color):
    return min(color) >= 230 and max(color) - min(color) <= 24


def _background_alpha(value):
    if value <= CONTENT_BACKGROUND_TOLERANCE:
        return 0
    if value >= CONTENT_ALPHA_FULL_THRESHOLD:
        return 255
    return round(
        (value - CONTENT_BACKGROUND_TOLERANCE)
        * 255
        / (CONTENT_ALPHA_FULL_THRESHOLD - CONTENT_BACKGROUND_TOLERANCE)
    )


def _make_transparent(image):
    rgba = image.convert('RGBA')
    try:
        alpha = rgba.getchannel('A')
        try:
            base_alpha = alpha.copy()
        finally:
            alpha.close()

        rgb = rgba.convert('RGB')
        try:
            corner = rgb.getpixel((0, 0))
            if not _is_light_neutral(corner):
                return rgba

            background = Image.new('RGB', image.size, corner)
            try:
                difference = ImageChops.difference(rgb, background)
                try:
                    grayscale = difference.convert('L')
                    try:
                        background_alpha = grayscale.point(_background_alpha)
                        try:
                            combined_alpha = ImageChops.multiply(base_alpha, background_alpha)
                            try:
                                rgba.putalpha(combined_alpha)
                            finally:
                                combined_alpha.close()
                        finally:
                            background_alpha.close()
                    finally:
                        grayscale.close()
                finally:
                    difference.close()
            finally:
                background.close()
        finally:
            rgb.close()
        return rgba
    except Exception:
        rgba.close()
        raise
    finally:
        if 'base_alpha' in locals():
            base_alpha.close()


def _content_mask(image):
    transparent = _make_transparent(image)
    try:
        return transparent.getchannel('A').copy()
    finally:
        transparent.close()


def inspect_partner_image_content(file_obj):
    image = _oriented_image(file_obj)
    try:
        mask = _content_mask(image)
        try:
            bbox = mask.getbbox()
        finally:
            mask.close()
        content_ratio = 0.0
        if bbox:
            content_ratio = (bbox[2] - bbox[0]) * (bbox[3] - bbox[1]) / (
                image.width * image.height
            )
        return {
            'width': image.width,
            'height': image.height,
            'bbox': bbox,
            'content_ratio': content_ratio,
        }
    finally:
        image.close()


def validate_partner_image_content(file_obj):
    details = inspect_partner_image_content(file_obj)
    if not details['bbox']:
        raise ValidationError('合作伙伴图片没有检测到有效商标内容，请重新上传。')
    return details


def normalize_partner_image(file_obj, target_content_ratio=PARTNER_TARGET_CONTENT_RATIO):
    image = _oriented_image(file_obj)
    transparent = None
    subject = None
    canvas = None
    try:
        transparent = _make_transparent(image)
        alpha = transparent.getchannel('A')
        try:
            bbox = alpha.getbbox()
        finally:
            alpha.close()
        if not bbox:
            raise ValidationError('合作伙伴图片没有检测到有效商标内容，请重新上传。')

        subject = transparent.crop(bbox)
        canvas_size = (
            max(1, ceil(subject.width / target_content_ratio)),
            max(1, ceil(subject.height / target_content_ratio)),
        )
        canvas = Image.new('RGBA', canvas_size, (0, 0, 0, 0))
        canvas.paste(
            subject,
            (
                (canvas.width - subject.width) // 2,
                (canvas.height - subject.height) // 2,
            ),
        )

        output = BytesIO()
        canvas.save(output, format='PNG', optimize=True)
        output.seek(0)
        source_stem = splitext(basename(str(getattr(file_obj, 'name', '') or 'partner')))[0]
        source_name = f'{source_stem or "partner"}.png'
        content = ContentFile(output.getvalue())
        output.close()
        return source_name, content
    finally:
        if canvas is not None:
            canvas.close()
        if subject is not None:
            subject.close()
        if transparent is not None:
            transparent.close()
        image.close()


def build_web_variant(file_obj, model_name):
    image = _oriented_image(file_obj)
    try:
        image.thumbnail(
            (MAX_WEB_IMAGE_DIMENSION, MAX_WEB_IMAGE_DIMENSION),
            Image.Resampling.LANCZOS,
        )

        if 'A' in image.getbands():
            image = image.convert('RGBA')
        else:
            image = image.convert('RGB')

        output = BytesIO()
        image.save(output, format='WEBP', quality=WEB_IMAGE_QUALITY, method=6)
        output.seek(0)
        return f'{model_name}/{uuid4().hex}.webp', ContentFile(output.getvalue())
    finally:
        image.close()


def _source_field_name(instance):
    return getattr(instance, 'source_image_field', 'image')


def resolve_image_metadata(instance):
    width = getattr(instance, 'image_width', None)
    height = getattr(instance, 'image_height', None)
    stored_ratio = getattr(instance, 'image_ratio', None)
    if width and height:
        return {
            'width': int(width),
            'height': int(height),
            'ratio': float(stored_ratio or _ratio(width, height)),
        }

    source = getattr(instance, _source_field_name(instance), None)
    source_name = getattr(source, 'name', '') or str(source or '')
    if not source_name or source_name.startswith(('/cable-assets/', 'cable-assets/')):
        return None
    try:
        return inspect_image(source)
    except ValidationError:
        return None
