from django.test import Client, TestCase, override_settings
from pathlib import Path

from .models import ContactInquiry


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
