import json

from django.contrib import admin
from django.core.cache import cache
from django.test import RequestFactory, TestCase

from .models import (
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)
from .views import MAX_CONTACT_BODY_BYTES, contact_inquiry


class ContactApiSecurityTests(TestCase):
    url = '/api/contact-inquiries/'

    def setUp(self):
        super().setUp()
        cache.clear()

    def post_json(self, payload):
        return self.client.post(self.url, data=json.dumps(payload), content_type='application/json')

    def assertJson400(self, response):
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response['Content-Type'], 'application/json')
        payload = response.json() if hasattr(response, 'json') else json.loads(response.content)
        self.assertIn('detail', payload)

    def test_rejects_non_object_json_payloads(self):
        for payload in ([], None, 'text'):
            with self.subTest(payload=payload):
                self.assertJson400(self.post_json(payload))

    def test_rejects_wrong_field_types_and_missing_required_fields(self):
        invalid_payloads = (
            {'name': ['x'], 'phone': '13800000000', 'message': 'm'},
            {'name': 'x', 'phone': None, 'message': 'm'},
            {'name': 'x', 'phone': '13800000000', 'message': ['m']},
            {'name': 'x', 'phone': '13800000000'},
            {'name': '', 'phone': '13800000000', 'message': 'm'},
            {'name': 'x', 'phone': '', 'message': 'm'},
            {'name': 'x', 'message': 'm'},
        )
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                self.assertJson400(self.post_json(payload))

    def test_rejects_invalid_phone_and_overlong_fields(self):
        invalid_payloads = (
            {'name': 'x', 'phone': 'not-a-phone', 'message': 'm'},
            {'name': 'x' * 121, 'phone': '13800000000', 'message': 'm'},
            {'name': 'x', 'phone': '13800000000', 'message': 'm' * 4001},
        )
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                self.assertJson400(self.post_json(payload))

    def test_rejects_malformed_json_and_invalid_utf8(self):
        malformed = self.client.generic('POST', self.url, data=b'{', content_type='application/json')
        self.assertJson400(malformed)

        invalid_utf8 = self.client.generic('POST', self.url, data=b'\xff', content_type='application/json')
        self.assertJson400(invalid_utf8)

    def test_rejects_oversized_body_without_content_length(self):
        body = json.dumps(
            {'name': 'x', 'phone': '13800000000', 'message': 'm', 'padding': 'x' * 20000},
        ).encode()
        request = RequestFactory().generic(
            'POST',
            self.url,
            data=body,
            content_type='application/json',
        )
        request.META.pop('CONTENT_LENGTH', None)
        read_sizes = []

        def bounded_read(size=-1):
            read_sizes.append(size)
            return body

        request.read = bounded_read

        self.assertJson400(contact_inquiry(request))
        self.assertEqual(read_sizes, [MAX_CONTACT_BODY_BYTES + 1])

    def test_accepts_valid_contact_payload_and_preserves_success_shape(self):
        response = self.post_json(
            {'name': '测试客户', 'phone': '+86 138-0000-0000', 'message': '产品咨询'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(set(response.json()), {'ok', 'id', 'message'})

    def test_rejects_repeated_valid_submission_from_same_ip_without_duplicate_record(self):
        payload = {'name': '测试客户', 'phone': '13800000000', 'message': '产品咨询'}

        first = self.client.post(
            self.url,
            data=json.dumps(payload),
            content_type='application/json',
            REMOTE_ADDR='203.0.113.10',
        )
        second = self.client.post(
            self.url,
            data=json.dumps(payload),
            content_type='application/json',
            REMOTE_ADDR='203.0.113.10',
        )

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 429)
        self.assertEqual(second.json()['detail'], '提交过于频繁，请稍后再试。')

    def test_invalid_submission_does_not_consume_valid_ip_slot(self):
        invalid = self.client.post(
            self.url,
            data=json.dumps({'name': '', 'phone': '13800000000', 'message': 'm'}),
            content_type='application/json',
            REMOTE_ADDR='203.0.113.11',
        )
        valid = self.client.post(
            self.url,
            data=json.dumps({'name': '测试客户', 'phone': '13800000000', 'message': 'm'}),
            content_type='application/json',
            REMOTE_ADDR='203.0.113.11',
        )

        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(valid.status_code, 200)

    def test_public_api_method_and_not_found_errors_are_json(self):
        news_method = self.client.post('/api/news/', data={})
        self.assertEqual(news_method.status_code, 405)
        self.assertEqual(news_method['Content-Type'], 'application/json')
        self.assertIn('detail', news_method.json())

        news_missing = self.client.get('/api/news/999999/')
        self.assertEqual(news_missing.status_code, 404)
        self.assertEqual(news_missing['Content-Type'], 'application/json')
        self.assertIn('detail', news_missing.json())

        content_method = self.client.post('/api/site-content/', data={})
        self.assertEqual(content_method.status_code, 405)
        self.assertEqual(content_method['Content-Type'], 'application/json')
        self.assertIn('detail', content_method.json())


class CmsRelationAdminSecurityTests(TestCase):
    relation_models = (
        CompanyHighlight,
        ProductTag,
        ProductFeature,
        ScenarioProduct,
        CategoryProduct,
    )

    class Editor:
        is_superuser = False

        def has_perm(self, permission):
            return True

    class Superuser:
        is_superuser = True

        def has_perm(self, permission):
            return True

    def request_for(self, user):
        request = type('Request', (), {})()
        request.user = user
        return request

    def test_relation_admins_are_read_only_for_non_superusers(self):
        editor_request = self.request_for(self.Editor())
        for model in self.relation_models:
            with self.subTest(model=model.__name__):
                model_admin = admin.site._registry[model]
                self.assertFalse(model_admin.has_add_permission(editor_request))
                self.assertFalse(model_admin.has_change_permission(editor_request))
                self.assertFalse(model_admin.has_delete_permission(editor_request))

    def test_relation_admins_remain_writable_for_superusers(self):
        superuser_request = self.request_for(self.Superuser())
        for model in self.relation_models:
            with self.subTest(model=model.__name__):
                model_admin = admin.site._registry[model]
                self.assertTrue(model_admin.has_add_permission(superuser_request))
                self.assertTrue(model_admin.has_change_permission(superuser_request))
                self.assertTrue(model_admin.has_delete_permission(superuser_request))
