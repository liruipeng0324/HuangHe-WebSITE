from io import BytesIO
from tempfile import TemporaryDirectory

from PIL import Image
from django.contrib import admin
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import RequestFactory, TestCase, override_settings

from . import content_seed
from .cms_api import build_site_content_payload
from .models import Partner
from .services.content_query import query_published_content
from .services.image_url import resolve_image_url


def make_partner_upload(
    name='partner.png',
    canvas_size=(200, 100),
    content_size=(120, 60),
    image_format='PNG',
):
    image = Image.new('RGB', canvas_size, 'white')
    content = Image.new('RGB', content_size, (20, 120, 210))
    image.paste(content, ((canvas_size[0] - content_size[0]) // 2, (canvas_size[1] - content_size[1]) // 2))
    buffer = BytesIO()
    image.save(buffer, format=image_format)
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=f'image/{image_format.lower()}')


def make_blank_partner_upload(name='blank.png', size=(200, 100)):
    image = Image.new('RGBA', size, (255, 255, 255, 255))
    buffer = BytesIO()
    image.save(buffer, format='PNG')
    return SimpleUploadedFile(name, buffer.getvalue(), content_type='image/png')


def assert_subject_bounds(test_case, image_path):
    with Image.open(image_path) as image:
        alpha = image.getchannel('A')
        bbox = alpha.getbbox()
        test_case.assertIsNotNone(bbox)
        if not bbox:
            return
        width_ratio = (bbox[2] - bbox[0]) / image.width
        height_ratio = (bbox[3] - bbox[1]) / image.height
        test_case.assertGreaterEqual(width_ratio, 0.60)
        test_case.assertLessEqual(width_ratio, 0.80)
        test_case.assertGreaterEqual(height_ratio, 0.60)
        test_case.assertLessEqual(height_ratio, 0.80)


class PartnerModelTests(TestCase):
    def setUp(self):
        Partner.objects.all().delete()

    def test_partner_has_publishable_ordered_image_fields(self):
        partner = Partner.objects.create(
            key='state-grid',
            name='国家电网',
            legacy_image_path='/cable-assets/partners/国家电网.jpg',
            status='published',
            sort_order=1,
        )

        self.assertEqual(partner.name, '国家电网')
        self.assertEqual(resolve_image_url(partner), '/cable-assets/partners/国家电网.jpg')

    def test_seed_data_contains_the_fourteen_partner_assets(self):
        self.assertEqual(
            [item['key'] for item in content_seed.PARTNERS],
            [
                'baowu',
                'state-grid',
                'national-energy',
                'powerchina',
                'china-unicom',
                'energy-china',
                'petrochina',
                'wuhan-railway',
                'shanhe-group',
                'jieneng-electric',
                'vanke',
                'worldwide',
                'cccc-third-construction',
                'baosteel',
            ],
        )
        self.assertTrue(
            all(item['image'].startswith('/cable-assets/partners/') for item in content_seed.PARTNERS)
        )

    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_partner_logo_becomes_transparent_and_fills_sixty_to_eighty_percent(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            partner = Partner.objects.create(
                key='uploaded-logo',
                name='上传商标',
                image=make_partner_upload(),
                status='published',
            )
            partner.refresh_from_db()

            with Image.open(partner.image.path) as original:
                self.assertEqual(original.format, 'PNG')
                self.assertEqual(original.mode, 'RGBA')
            with Image.open(partner.optimized_image.path) as optimized:
                self.assertEqual(optimized.mode, 'RGBA')
            assert_subject_bounds(self, partner.image.path)
            assert_subject_bounds(self, partner.optimized_image.path)

    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_partner_logo_with_more_than_seventy_percent_whitespace_is_enlarged(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            partner = Partner.objects.create(
                key='sparse-logo',
                name='空白过多商标',
                image=make_partner_upload(content_size=(80, 40)),
                status='published',
            )

            assert_subject_bounds(self, partner.image.path)

    def test_partner_model_validation_reports_the_same_whitespace_rule(self):
        partner = Partner(
            key='invalid-logo-form',
            name='后台校验',
            image=make_blank_partner_upload(),
        )

        with self.assertRaisesMessage(ValidationError, '没有检测到有效商标内容'):
            partner.full_clean()

    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_partner_jpeg_is_normalized_with_the_same_rule(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            partner = Partner.objects.create(
                key='uploaded-jpeg-logo',
                name='JPEG商标',
                image=make_partner_upload(name='partner.jpg', image_format='JPEG'),
            )

            with Image.open(partner.image.path) as original:
                self.assertEqual(original.format, 'PNG')
                self.assertEqual(original.mode, 'RGBA')
            assert_subject_bounds(self, partner.image.path)


class PartnerCmsTests(TestCase):
    def setUp(self):
        Partner.objects.all().delete()
        from .models import CompanyProfile

        CompanyProfile.objects.all().delete()
        CompanyProfile.objects.create(key='main', name='Example Cable')

    def test_published_partners_are_ordered_and_drafts_are_hidden(self):
        first = Partner.objects.create(key='first', name='第一家', status='published', sort_order=1)
        Partner.objects.create(key='draft', name='草稿', status='draft', sort_order=0)
        second = Partner.objects.create(key='second', name='第二家', status='published', sort_order=1)

        content = query_published_content()

        self.assertEqual([item.key for item in content.partners], [first.key, second.key])

    def test_api_serializes_the_partner_collection(self):
        Partner.objects.create(
            key='state-grid',
            name='国家电网',
            description='合作企业',
            legacy_image_path='/cable-assets/partners/国家电网.jpg',
            status='published',
            sort_order=1,
        )

        payload = build_site_content_payload()

        self.assertEqual(
            set(payload['partners'][0]),
            {'key', 'name', 'description', 'image', 'imageMeta'},
        )
        self.assertEqual(payload['partners'][0]['name'], '国家电网')
        self.assertEqual(payload['partners'][0]['image'], '/cable-assets/partners/国家电网.jpg')

    def test_partner_is_registered_as_a_primary_cms_model(self):
        self.assertIn(Partner, admin.site._registry)
        request = RequestFactory().get('/admin/')
        request.user = type('SuperUser', (), {'is_superuser': True, 'has_perm': lambda _self, _perm: True})()
        self.assertIn('name', admin.site._registry[Partner].get_search_fields(request))
