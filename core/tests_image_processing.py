from io import BytesIO
from tempfile import TemporaryDirectory

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from .models import (
    ApplicationScenario,
    Honor,
    HomepageScreen,
    News,
    PageSection,
    Product,
    Partner,
    TechnicalAchievement,
)
from .services.image_asset import CmsImageAssetMixin
from .services.image_processing import (
    build_web_variant,
    inspect_image,
    resolve_image_metadata,
)


def make_image_upload(name='source.png', size=(1200, 800), image_format='PNG'):
    buffer = BytesIO()
    image = Image.new('RGBA' if image_format == 'PNG' else 'RGB', size, (22, 135, 217, 255))
    image.save(buffer, format=image_format)
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=f'image/{image_format.lower()}')


class ImageProcessingServiceTests(TestCase):
    def test_large_upload_is_inspected_and_web_variant_is_bounded(self):
        upload = make_image_upload('source.png', size=(5000, 3000), image_format='PNG')

        details = inspect_image(upload)
        name, derivative = build_web_variant(upload, 'product')

        self.assertEqual(details, {'width': 5000, 'height': 3000, 'ratio': 1.6667})
        self.assertTrue(name.endswith('.webp'))
        with Image.open(derivative) as image:
            self.assertEqual(image.size, (2400, 1440))
            self.assertEqual(image.format, 'WEBP')

    def test_missing_or_legacy_image_metadata_is_safe(self):
        legacy = Product.objects.create(
            key='legacy-image',
            title='旧图',
            legacy_image_path='/cable-assets/legacy.png',
        )

        self.assertIsNone(resolve_image_metadata(legacy))


class CmsImageAssetModelTests(TestCase):
    IMAGE_MODELS = (
        News,
        HomepageScreen,
        ApplicationScenario,
        Product,
        Honor,
        TechnicalAchievement,
        PageSection,
        Partner,
    )

    def test_every_cms_upload_model_uses_the_shared_image_asset_mixin(self):
        for model in self.IMAGE_MODELS:
            with self.subTest(model=model.__name__):
                self.assertTrue(issubclass(model, CmsImageAssetMixin))
                self.assertTrue(model.source_image_field)
                self.assertTrue(model._meta.get_field('optimized_image').null)

    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_image_records_dimensions_and_keeps_original_upload(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            record = Product.objects.create(
                key='image-test',
                title='图片测试',
                image=make_image_upload('source.png', size=(1200, 800)),
            )
            record.refresh_from_db()

            self.assertEqual((record.image_width, record.image_height), (1200, 800))
            self.assertEqual(float(record.image_ratio), 1.5)
            self.assertTrue(record.image.name.endswith('source.png'))
            self.assertTrue(record.optimized_image.name.endswith('.webp'))
            self.assertEqual(resolve_image_metadata(record), {
                'width': 1200,
                'height': 800,
                'ratio': 1.5,
            })
            with Image.open(record.image.path) as original:
                self.assertEqual(original.size, (1200, 800))
            with Image.open(record.optimized_image.path) as optimized:
                self.assertEqual(optimized.size, (1200, 800))

    def test_homepage_background_uses_background_image_as_the_source_field(self):
        screen = HomepageScreen.objects.create(
            key='image-screen',
            title='图片屏',
            background_image=make_image_upload('hero.png', size=(1600, 900)),
        )

        self.assertEqual((screen.image_width, screen.image_height), (1600, 900))
        self.assertEqual(screen.source_image_field, 'background_image')

    def test_null_optimized_image_is_normalized_for_legacy_source(self):
        record = Honor(
            key='legacy-null-optimized',
            title='旧图证书',
            image='/cable-assets/honors/legacy.png',
            legacy_image_path='/cable-assets/honors/legacy.png',
        )
        record.optimized_image = None

        record.save()
        record.refresh_from_db()

        self.assertEqual(record.optimized_image.name, '')

    @override_settings(MEDIA_URL='/media/')
    def test_removed_upload_clears_metadata_and_derivative_reference(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            record = Product.objects.create(
                key='clear-image',
                title='清理图片',
                image=make_image_upload('source.png'),
            )
            optimized_name = record.optimized_image.name
            record.image = ''
            record.save()
            record.refresh_from_db()

            self.assertEqual(record.image_width, None)
            self.assertEqual(record.image_height, None)
            self.assertEqual(record.image_ratio, None)
            self.assertEqual(record.optimized_image.name, '')
            self.assertFalse(record.optimized_image.storage.exists(optimized_name))
