from django.db import models

from .image_processing import build_web_variant, inspect_image, resolve_image_metadata


class CmsImageAssetMixin(models.Model):
    image_width = models.PositiveIntegerField('图片宽度', null=True, blank=True, editable=False)
    image_height = models.PositiveIntegerField('图片高度', null=True, blank=True, editable=False)
    image_ratio = models.DecimalField(
        '实际图片比例',
        max_digits=8,
        decimal_places=4,
        null=True,
        blank=True,
        editable=False,
    )
    optimized_image = models.ImageField(
        '网页优化图',
        upload_to='optimized/',
        max_length=500,
        blank=True,
        null=True,
        default='',
        editable=False,
    )

    source_image_field = 'image'

    class Meta:
        abstract = True

    @staticmethod
    def _field_name(value):
        return getattr(value, 'name', '') or str(value or '')

    def _source_file(self):
        return getattr(self, self.source_image_field, None)

    def _previous_state(self):
        if not self.pk:
            return '', ''
        try:
            previous = type(self).objects.get(pk=self.pk)
        except type(self).DoesNotExist:
            return '', ''
        return (
            self._field_name(getattr(previous, self.source_image_field, None)),
            self._field_name(getattr(previous, 'optimized_image', None)),
        )

    def _clear_image_metadata(self):
        self.image_width = None
        self.image_height = None
        self.image_ratio = None
        self.optimized_image = ''

    def ensure_image_variant(self):
        source = self._source_file()
        source_name = self._field_name(source)
        previous_source_name, previous_optimized_name = self._previous_state()
        current_optimized_name = self._field_name(self.optimized_image)

        if not source_name:
            self._clear_image_metadata()
            return previous_optimized_name

        if source_name.startswith(('/cable-assets/', 'cable-assets/')):
            return ''

        source_changed = source_name != previous_source_name
        metadata_missing = not self.image_width or not self.image_height or not self.image_ratio
        variant_missing = not current_optimized_name
        if not source_changed and not metadata_missing and not variant_missing:
            return ''

        details = inspect_image(source)
        variant_name, variant_file = build_web_variant(source, self._meta.model_name)
        self.image_width = details['width']
        self.image_height = details['height']
        self.image_ratio = details['ratio']
        self.optimized_image.save(variant_name, variant_file, save=False)
        return previous_optimized_name

    def save(self, *args, **kwargs):
        previous_optimized_name = self.ensure_image_variant()
        super().save(*args, **kwargs)

        current_optimized_name = self._field_name(self.optimized_image)
        if (
            previous_optimized_name
            and previous_optimized_name != current_optimized_name
            and self.optimized_image.storage.exists(previous_optimized_name)
        ):
            self.optimized_image.storage.delete(previous_optimized_name)


__all__ = ['CmsImageAssetMixin', 'resolve_image_metadata']
