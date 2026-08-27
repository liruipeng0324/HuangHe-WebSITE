from datetime import datetime, timezone as datetime_timezone
from tempfile import TemporaryDirectory

from django import forms
from django.apps import apps
from django.contrib import admin
from django.db import connection, models
from django.db.migrations.loader import MigrationLoader
from django.test import Client, TestCase, override_settings
from pathlib import Path

from .models import ContactInquiry
from .tests_image_fixtures import make_test_image_upload


def get_news_model():
    try:
        return apps.get_model('core', 'News')
    except LookupError:
        return None


@override_settings(ALLOWED_HOSTS=['testserver'])
class SiteAndContactTests(TestCase):
    def test_home_uses_current_frontend_build_manifest(self):
        index_path = Path(__file__).resolve().parent.parent / 'frontend' / 'dist' / 'index.html'

        response = self.client.get('/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content.decode(), index_path.read_text(encoding='utf-8'))

    def test_public_routes_render(self):
        for path in ('/', '/about/', '/products/', '/market/', '/news/', '/honors/', '/contact/'):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path).status_code, 200)

    def test_contact_api_requires_name_and_phone(self):
        response = self.client.post('/api/contact-inquiries/', data={}, content_type='application/json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_contact_api_accepts_valid_json_and_rejects_other_methods(self):
        response = self.client.post(
            '/api/contact-inquiries/',
            data={'name': '测试客户', 'phone': '13800000000', 'message': '产品咨询'},
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['ok'])
        inquiry = ContactInquiry.objects.get()
        self.assertEqual(inquiry.name, '测试客户')
        self.assertEqual(inquiry.phone, '13800000000')

        self.assertEqual(self.client.get('/api/contact-inquiries/').status_code, 405)

    def test_contact_api_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        client.get('/')

        response = client.post(
            '/api/contact-inquiries/',
            data={'name': '测试客户', 'phone': '13800000000'},
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 403)


@override_settings(ALLOWED_HOSTS=['testserver'])
class NewsApiTests(TestCase):
    def require_news_model(self):
        news_model = get_news_model()
        self.assertIsNotNone(news_model, 'News model must be available')
        return news_model

    @staticmethod
    def published_at(day):
        return datetime(2026, 7, day, 12, 0, tzinfo=datetime_timezone.utc)

    def create_news(self, **overrides):
        news_model = self.require_news_model()
        values = {
            'title': '新闻标题',
            'tag': '行业观察',
            'summary': '新闻摘要',
            'content': '新闻正文',
            'image': '/cable-assets/news.jpg',
            'author': '黄鹤电缆',
            'published_at': self.published_at(1),
            'status': 'published',
            'sort_order': 0,
            'is_featured': False,
        }
        values.update(overrides)
        return news_model.objects.create(**values)

    def test_news_list_returns_only_published_in_feature_sort_and_date_order(self):
        self.require_news_model().objects.all().delete()
        self.create_news(title='普通较新', published_at=self.published_at(6))
        self.create_news(title='推荐较早', is_featured=True, sort_order=1, published_at=self.published_at(1))
        self.create_news(title='推荐同序较新', is_featured=True, sort_order=1, published_at=self.published_at(2))
        self.create_news(title='推荐次序', is_featured=True, sort_order=2, published_at=self.published_at(3))
        self.create_news(title='普通较早', published_at=self.published_at(5))
        self.create_news(title='草稿不返回', status='draft', is_featured=True, published_at=self.published_at(7))
        self.create_news(title='下线不返回', status='offline', published_at=self.published_at(8))

        response = self.client.get('/api/news/')

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(set(payload), {'items'})
        payload = payload['items']
        self.assertEqual(
            [item['title'] for item in payload],
            ['推荐同序较新', '推荐较早', '推荐次序', '普通较新', '普通较早'],
        )
        self.assertEqual(
            set(payload[0]),
            {
                'id', 'date', 'tag', 'title', 'summary', 'image', 'imageMeta',
                'content', 'author', 'publishedAt', 'isFeatured',
            },
        )
        self.assertEqual(payload[0]['date'], '2026-07-02')
        self.assertEqual(payload[0]['publishedAt'], '2026-07-02T12:00:00+00:00')
        self.assertTrue(payload[0]['isFeatured'])

    def test_initial_static_news_is_seeded_once_as_published(self):
        news_model = self.require_news_model()

        seeded_news = news_model.objects.filter(title='电线电缆产品选型与检测要点')

        self.assertEqual(seeded_news.count(), 1)
        self.assertEqual(seeded_news.get().status, 'published')

    def test_news_detail_returns_published_news_and_hides_unpublished_news(self):
        published = self.create_news(title='可见新闻')
        draft = self.create_news(title='草稿新闻', status='draft')
        offline = self.create_news(title='下线新闻', status='offline')

        response = self.client.get(f'/api/news/{published.pk}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['id'], published.pk)
        self.assertEqual(response.json()['title'], '可见新闻')
        self.assertEqual(self.client.get(f'/api/news/{draft.pk}/').status_code, 404)
        self.assertEqual(self.client.get(f'/api/news/{offline.pk}/').status_code, 404)
        self.assertEqual(self.client.get('/api/news/999999/').status_code, 404)

    def test_news_api_does_not_accept_write_methods(self):
        for method in ('post', 'put', 'delete'):
            with self.subTest(method=method):
                response = getattr(self.client, method)('/api/news/')
                self.assertEqual(response.status_code, 405)

    def test_news_api_preserves_legacy_static_image_path(self):
        news = self.create_news(image='/cable-assets/news.jpg')

        response = self.client.get(f'/api/news/{news.pk}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['image'], '/cable-assets/news.jpg')

    def test_news_api_returns_empty_string_for_empty_image(self):
        news = self.create_news(image='')

        response = self.client.get(f'/api/news/{news.pk}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['image'], '')

    def test_news_api_returns_media_url_for_uploaded_image(self):
        with TemporaryDirectory() as media_root, override_settings(
            MEDIA_ROOT=media_root,
            MEDIA_URL='/media/',
        ):
            news = self.create_news(
                image=make_test_image_upload('headline.png'),
            )
            news.refresh_from_db()

            response = self.client.get(f'/api/news/{news.pk}/')

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['image'].startswith('/media/optimized/news/'))
        self.assertTrue(response.json()['image'].endswith('.webp'))


class NewsAdminTests(TestCase):
    def test_news_is_registered_with_required_admin_filters_and_search(self):
        news_model = get_news_model()
        self.assertIsNotNone(news_model, 'News model must be available')
        self.assertIn(news_model, admin.site._registry)

        news_admin = admin.site._registry[news_model]

        self.assertIn('status', news_admin.list_filter)
        self.assertIn('tag', news_admin.list_filter)
        self.assertIn('is_featured', news_admin.list_filter)
        self.assertIn('title', news_admin.search_fields)
        self.assertIn('summary', news_admin.search_fields)

    def test_news_image_is_an_admin_upload_field(self):
        news_model = get_news_model()
        news_admin = admin.site._registry[news_model]
        image_field = news_model._meta.get_field('image')
        form = news_admin.get_form(request=None)

        self.assertIsInstance(image_field, models.ImageField)
        self.assertEqual(image_field.upload_to, 'news/')
        self.assertTrue(image_field.blank)
        self.assertEqual(image_field.default, '')
        self.assertIsInstance(form.base_fields['image'], forms.ImageField)
        self.assertEqual(form.base_fields['image'].widget.input_type, 'file')

    def test_news_image_migration_is_applied(self):
        loader = MigrationLoader(connection)

        self.assertIn(('core', '0003_alter_news_image'), loader.applied_migrations)
