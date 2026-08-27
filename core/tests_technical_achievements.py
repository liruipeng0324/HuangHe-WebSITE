from contextlib import redirect_stdout
from decimal import Decimal
from io import StringIO
from tempfile import TemporaryDirectory

from django.contrib import admin
from django.core.management import call_command
from django.test import TestCase, TransactionTestCase, override_settings

from .models import CompanyProfile, TechnicalAchievement
from .services.content_query import query_published_content
from .services.image_url import resolve_image_url
from .tests_image_fixtures import make_test_image_upload


class TechnicalAchievementModelTests(TestCase):
    def test_upload_and_legacy_image_contract(self):
        with TemporaryDirectory() as media_root, override_settings(
            MEDIA_ROOT=media_root,
            MEDIA_URL='/media/',
        ):
            legacy = TechnicalAchievement.objects.create(
                key='legacy-achievement',
                title='旧图成果',
                category='企业标准',
                ratio='0.7070',
                legacy_image_path='/cable-assets/technology/tech-06.jpg',
            )
            uploaded = TechnicalAchievement.objects.create(
                key='uploaded-achievement',
                title='上传成果',
                category='专利成果',
                ratio='0.7085',
                legacy_image_path='/cable-assets/technology/old.jpg',
                image=make_test_image_upload('new.png'),
            )

            self.assertEqual(resolve_image_url(legacy), '/cable-assets/technology/tech-06.jpg')
            self.assertTrue(resolve_image_url(uploaded).startswith('/media/optimized/technicalachievement/'))
            self.assertEqual(str(legacy.ratio), '0.7070')

    def test_key_is_unique_and_defaults_are_content_safe(self):
        first = TechnicalAchievement.objects.create(key='unique-achievement', title='成果')
        self.assertEqual(first.category, '')
        self.assertEqual(first.ratio, Decimal('1'))

        with self.assertRaises(Exception):
            TechnicalAchievement.objects.create(key='unique-achievement', title='重复成果')


class TechnicalAchievementQueryTests(TestCase):
    def setUp(self):
        TechnicalAchievement.objects.all().delete()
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

    def test_published_achievements_are_ordered_and_filtered(self):
        first = TechnicalAchievement.objects.create(
            key='first-achievement', title='First', status='published', sort_order=1
        )
        second = TechnicalAchievement.objects.create(
            key='second-achievement', title='Second', status='published', sort_order=1
        )
        TechnicalAchievement.objects.create(
            key='draft-achievement', title='Draft', status='draft', sort_order=0
        )
        TechnicalAchievement.objects.create(
            key='offline-achievement', title='Offline', status='offline', sort_order=0
        )

        content = query_published_content()

        self.assertEqual(
            [item.key for item in content.technical_achievements],
            [first.key, second.key],
        )


class TechnicalAchievementApiTests(TestCase):
    def setUp(self):
        CompanyProfile.objects.all().delete()
        TechnicalAchievement.objects.all().delete()
        CompanyProfile.objects.create(
            key='main',
            name='Example Cable',
            english_name='Example Cable',
            intro='Intro',
            address='Address',
            hotline='027-12345678',
            email='info@example.com',
        )

    def test_api_serializes_published_technical_achievements(self):
        TechnicalAchievement.objects.create(
            key='visible-achievement',
            title='可见技术成果',
            category='企业标准',
            description='成果说明',
            ratio='0.7070',
            legacy_image_path='/cable-assets/technology/tech-06.jpg',
            status='published',
            sort_order=1,
        )
        TechnicalAchievement.objects.create(
            key='draft-achievement',
            title='草稿技术成果',
            status='draft',
        )

        response = self.client.get('/api/site-content/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()['technicalAchievements'],
            [{
                'key': 'visible-achievement',
                'title': '可见技术成果',
                'category': '企业标准',
                'description': '成果说明',
                'image': '/cable-assets/technology/tech-06.jpg',
                'imageMeta': None,
                'ratio': 0.707,
            }],
        )


class TechnicalAchievementAdminAndSeedTests(TransactionTestCase):
    def test_admin_is_registered_with_cms_controls(self):
        model_admin = admin.site._registry[TechnicalAchievement]
        self.assertIn('key', model_admin.list_display)
        self.assertIn('image_thumbnail', model_admin.list_display)
        self.assertIn('status', model_admin.list_filter)
        self.assertIn('title', model_admin.search_fields)

    def test_runtime_seed_is_idempotent_for_technical_achievements(self):
        output = StringIO()
        call_command('seed_site_content', stdout=output)
        self.assertEqual(TechnicalAchievement.objects.count(), 21)

        second_output = StringIO()
        call_command('seed_site_content', stdout=second_output)
        self.assertEqual(TechnicalAchievement.objects.count(), 21)
        self.assertIn('created=0', second_output.getvalue())
