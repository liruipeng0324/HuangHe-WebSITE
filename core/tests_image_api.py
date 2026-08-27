from io import StringIO
from tempfile import TemporaryDirectory

from django.core.management import call_command
from django.test import TestCase, override_settings

from .cms_api import build_site_content_payload
from .models import (
    ApplicationScenario,
    CompanyProfile,
    Honor,
    HomepageScreen,
    News,
    PageSection,
    Product,
    ProductCategory,
    TechnicalAchievement,
)
from .tests_image_fixtures import make_test_image_upload


class CmsImageApiTests(TestCase):
    def setUp(self):
        CompanyProfile.objects.all().delete()
        CompanyProfile.objects.create(
            key='main',
            name='Example Cable',
            english_name='Example Cable',
            intro='Intro',
            address='Address',
            hotline='027-12345678',
            email='info@example.com',
        )

    @override_settings(MEDIA_URL='/media/')
    def test_site_content_returns_optimized_image_and_metadata_for_every_image_collection(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            Product.objects.create(
                key='api-product',
                title='API 产品',
                status='published',
                image=make_test_image_upload('product.png', (1200, 800)),
            )
            ApplicationScenario.objects.create(
                key='api-scenario',
                title='API 场景',
                status='published',
                image=make_test_image_upload('scenario.png', (1000, 1000)),
            )
            ProductCategory.objects.create(
                key='api-category',
                title='API 分类',
                status='published',
            )
            Honor.objects.create(
                key='api-honor',
                title='API 荣誉',
                status='published',
                image=make_test_image_upload('honor.png', (800, 1200)),
            )
            TechnicalAchievement.objects.create(
                key='api-technical',
                title='API 技术成果',
                status='published',
                image=make_test_image_upload('technical.png', (800, 1000)),
            )
            PageSection.objects.create(
                page_key='about',
                section_key='api-section',
                title='API 页面区块',
                status='published',
                image=make_test_image_upload('section.png', (1600, 900)),
            )
            HomepageScreen.objects.create(
                key='api-screen',
                title='API 首页屏',
                status='published',
                is_visible=True,
                background_image=make_test_image_upload('screen.png', (1920, 1080)),
            )

            payload = build_site_content_payload()

            checks = (
                (payload['productCatalog'], 'api-product', 'image'),
                (payload['applicationScenarios'], 'api-scenario', 'image'),
                (payload['honors'], 'api-honor', 'image'),
                (payload['technicalAchievements'], 'api-technical', 'image'),
                (payload['pageSections']['about'], 'api-section', 'image'),
                (payload['homepageScreens'], 'api-screen', 'backgroundImage'),
            )
            for records, key, image_key in checks:
                with self.subTest(key=key):
                    record = next(
                        item for item in (records.values() if isinstance(records, dict) else records)
                        if item.get('key') == key or item.get('sectionKey') == key
                    )
                    self.assertTrue(record[image_key].endswith('.webp'))
                    self.assertEqual(set(record['imageMeta']), {'width', 'height', 'ratio'})
                    self.assertGreater(record['imageMeta']['width'], 0)
                    self.assertGreater(record['imageMeta']['height'], 0)

    @override_settings(MEDIA_URL='/media/')
    def test_news_api_uses_the_same_image_metadata_contract(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            news = News.objects.create(
                title='带图新闻',
                status='published',
                image=make_test_image_upload('news.png', (900, 600)),
            )

            payload = self.client.get('/api/news/').json()['items'][0]

            self.assertEqual(payload['id'], news.pk)
            self.assertTrue(payload['image'].endswith('.webp'))
            self.assertEqual(payload['imageMeta']['ratio'], 1.5)

    @override_settings(MEDIA_URL='/media/')
    def test_normalize_uploaded_images_is_idempotent(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            product = Product.objects.create(
                key='command-product',
                title='命令图片',
                image=make_test_image_upload('command.png'),
            )
            Product.objects.filter(pk=product.pk).update(
                optimized_image='',
                image_width=None,
                image_height=None,
                image_ratio=None,
            )

            first_output = StringIO()
            call_command('normalize_uploaded_images', stdout=first_output)
            self.assertIn('processed=1', first_output.getvalue())

            second_output = StringIO()
            call_command('normalize_uploaded_images', stdout=second_output)
            self.assertIn('processed=0', second_output.getvalue())
