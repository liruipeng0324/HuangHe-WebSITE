from datetime import timedelta
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.db import DatabaseError
from django.test import TestCase, override_settings
from django.utils import timezone

from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    Honor,
    HomepageScreen,
    PageSection,
    Partner,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
    TechnicalAchievement,
)
from .tests_image_fixtures import make_test_image_upload


@override_settings(ALLOWED_HOSTS=['testserver'])
class SiteContentApiTests(TestCase):
    def setUp(self):
        ScenarioProduct.objects.all().delete()
        CategoryProduct.objects.all().delete()
        ProductTag.objects.all().delete()
        ProductFeature.objects.all().delete()
        Product.objects.all().delete()
        ApplicationScenario.objects.all().delete()
        ProductCategory.objects.all().delete()
        Honor.objects.all().delete()
        TechnicalAchievement.objects.all().delete()
        PageSection.objects.all().delete()
        Partner.objects.all().delete()
        HomepageScreen.objects.all().delete()
        CompanyProfile.objects.all().delete()
        self.profile = CompanyProfile.objects.create(
            key='main',
            name='武汉黄鹤电缆',
            english_name='Wuhan Huanghe Cable',
            intro='专注电线电缆制造。',
            address='武汉市东西湖区',
            hotline='027-12345678',
            email='info@example.com',
        )

    def test_endpoint_returns_exact_versioned_camel_case_envelope(self):
        response = self.client.get('/api/site-content/')

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(
            set(payload),
            {
                'schemaVersion',
                'updatedAt',
                'companyProfile',
                'productCatalog',
                'applicationScenarios',
                'productCategories',
                'honors',
                'technicalAchievements',
                'pageSections',
                'homepageScreens',
                'partners',
            },
        )
        self.assertEqual(payload['schemaVersion'], 1)
        self.assertTrue(payload['updatedAt'])
        self.assertEqual(payload['pageSections'], {'about': {}, 'market': {}, 'contact': {}})
        self.assertEqual(payload['homepageScreens'], [])
        self.assertEqual(payload['partners'], [])

    def test_homepage_screens_return_stable_fields_legacy_background_and_visibility_filter(self):
        first = HomepageScreen.objects.create(
            key='about',
            title='关于我们',
            label='About Us',
            status='published',
            is_visible=True,
            legacy_background_path='/cable-assets/about-background-v1.png',
            desktop_height_vh=100,
            mobile_height_vh=90,
            container_mode='frame',
            sort_order=10,
        )
        second = HomepageScreen.objects.create(
            key='market-network',
            title='市场网络',
            status='published',
            is_visible=True,
            legacy_background_path='/cable-assets/market-network-background-v2.png',
            sort_order=20,
        )
        HomepageScreen.objects.create(
            key='hidden',
            title='隐藏首页屏',
            status='published',
            is_visible=False,
            sort_order=0,
        )
        HomepageScreen.objects.create(
            key='draft',
            title='草稿首页屏',
            status='draft',
            is_visible=True,
            sort_order=0,
        )

        response = self.client.get('/api/site-content/')

        self.assertEqual(response.status_code, 200)
        screens = response.json()['homepageScreens']
        self.assertEqual([item['key'] for item in screens], [first.key, second.key])
        self.assertEqual(
            set(screens[0]),
            {
                'key',
                'title',
                'isVisible',
                'backgroundImage',
                'imageMeta',
                'legacyBackgroundPath',
                'desktopHeightVh',
                'mobileHeightVh',
                'containerMode',
                'sortOrder',
            },
        )
        self.assertEqual(screens[0]['title'], '关于我们')
        self.assertTrue(screens[0]['isVisible'])
        self.assertEqual(
            screens[0]['backgroundImage'],
            '/cable-assets/about-background-v1.png',
        )
        self.assertEqual(
            screens[0]['legacyBackgroundPath'],
            '/cable-assets/about-background-v1.png',
        )
        self.assertEqual(screens[0]['desktopHeightVh'], 100)
        self.assertEqual(screens[0]['mobileHeightVh'], 90)
        self.assertEqual(screens[0]['containerMode'], 'frame')
        self.assertEqual(screens[0]['sortOrder'], 10)

    @override_settings(MEDIA_URL='/media/')
    def test_homepage_uploaded_background_wins_and_screen_update_changes_payload_version(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            screen = HomepageScreen.objects.create(
                key='about',
                title='关于我们',
                status='published',
                is_visible=True,
                background_image=make_test_image_upload('new.png'),
                legacy_background_path='/cable-assets/old.png',
            )

            first_response = self.client.get('/api/site-content/')
            first_payload = first_response.json()
            self.assertTrue(
                first_payload['homepageScreens'][0]['backgroundImage'].startswith(
                    '/media/optimized/homepagescreen/'
                )
            )
            self.assertTrue(first_payload['homepageScreens'][0]['backgroundImage'].endswith('.webp'))
            self.assertEqual(
                first_payload['homepageScreens'][0]['legacyBackgroundPath'],
                '/cable-assets/old.png',
            )

            before = first_payload['updatedAt']
            screen.title = '更新后的关于我们'
            screen.save(update_fields=['title', 'updated_at'])

            second_payload = self.client.get('/api/site-content/').json()
            self.assertGreater(
                timezone.datetime.fromisoformat(second_payload['updatedAt']),
                timezone.datetime.fromisoformat(before),
            )
            self.assertEqual(
                second_payload['homepageScreens'][0]['title'],
                '更新后的关于我们',
            )

    def test_company_profile_returns_complete_fields_and_active_highlights_in_order(self):
        CompanyHighlight.objects.create(company_profile=self.profile, label='第二亮点', sort_order=2)
        CompanyHighlight.objects.create(company_profile=self.profile, label='停用亮点', sort_order=0, is_active=False)
        CompanyHighlight.objects.create(company_profile=self.profile, label='第一亮点', sort_order=1)

        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        payload = response.json()['companyProfile']

        self.assertEqual(
            set(payload),
            {'name', 'englishName', 'intro', 'address', 'hotline', 'email', 'highlights'},
        )
        self.assertEqual(payload['name'], '武汉黄鹤电缆')
        self.assertEqual(payload['englishName'], 'Wuhan Huanghe Cable')
        self.assertEqual(payload['intro'], '专注电线电缆制造。')
        self.assertEqual(payload['address'], '武汉市东西湖区')
        self.assertEqual(payload['hotline'], '027-12345678')
        self.assertEqual(payload['email'], 'info@example.com')
        self.assertEqual(payload['highlights'], ['第一亮点', '第二亮点'])

    def test_relationship_changes_update_site_content_version(self):
        product = Product.objects.create(
            key='versioned-product', title='版本产品', status='published'
        )
        scenario = ApplicationScenario.objects.create(
            key='versioned-scenario', title='版本场景', status='published'
        )
        category = ProductCategory.objects.create(
            key='versioned-category', title='版本分类', status='published'
        )
        old = timezone.now() - timedelta(days=1)

        def reset_parent_versions():
            for model in (
                CompanyProfile,
                Product,
                ApplicationScenario,
                ProductCategory,
                Honor,
                PageSection,
            ):
                model.objects.all().update(updated_at=old)

        for create_relation in (
            lambda: CompanyHighlight.objects.create(company_profile=self.profile, label='亮点'),
            lambda: ProductTag.objects.create(product=product, label='标签'),
            lambda: ProductFeature.objects.create(product=product, content='特点'),
            lambda: ScenarioProduct.objects.create(scenario=scenario, product=product),
            lambda: CategoryProduct.objects.create(category=category, product=product),
        ):
            reset_parent_versions()
            before = timezone.datetime.fromisoformat(
                self.client.get('/api/site-content/').json()['updatedAt']
            )
            create_relation()
            after = timezone.datetime.fromisoformat(
                self.client.get('/api/site-content/').json()['updatedAt']
            )
            self.assertGreater(after, before)

    def test_product_returns_complete_fields_and_stable_order(self):
        first = Product.objects.create(
            key='first-product',
            title='先显示产品',
            voltage='0.6/1kV',
            summary='产品简介',
            specification='产品规格',
            legacy_image_path='/cable-assets/products/first.png',
            is_featured=True,
            status='published',
            sort_order=1,
        )
        Product.objects.create(key='same-order-product', title='同序产品', status='published', sort_order=1)
        Product.objects.create(key='draft-product', title='草稿产品', status='draft', sort_order=0)
        Product.objects.create(key='offline-product', title='下线产品', status='offline', sort_order=0)
        ProductTag.objects.create(product=first, label='标签二', sort_order=2)
        ProductTag.objects.create(product=first, label='标签一', sort_order=1)
        ProductFeature.objects.create(product=first, content='特点二', sort_order=2)
        ProductFeature.objects.create(product=first, content='特点一', sort_order=1)

        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        payload = response.json()

        self.assertEqual(
            [item['key'] for item in payload['productCatalog']],
            ['first-product', 'same-order-product'],
        )
        product = payload['productCatalog'][0]
        self.assertEqual(
            set(product),
            {
                'key',
                'title',
                'voltage',
                'summary',
                'specification',
                'image',
                'imageMeta',
                'isFeatured',
                'tags',
                'featureList',
                'scenarioKeys',
                'categoryKeys',
            },
        )
        self.assertEqual(product['key'], 'first-product')
        self.assertEqual(product['title'], '先显示产品')
        self.assertEqual(product['voltage'], '0.6/1kV')
        self.assertEqual(product['summary'], '产品简介')
        self.assertEqual(product['specification'], '产品规格')
        self.assertEqual(product['image'], '/cable-assets/products/first.png')
        self.assertTrue(product['isFeatured'])
        self.assertEqual(product['tags'], ['标签一', '标签二'])
        self.assertEqual(product['featureList'], ['特点一', '特点二'])
        self.assertEqual(product['scenarioKeys'], [])
        self.assertEqual(product['categoryKeys'], [])

    def test_scenario_returns_complete_fields_and_published_product_relations(self):
        published_product = Product.objects.create(
            key='published-product',
            title='已发布产品',
            status='published',
        )
        draft_product = Product.objects.create(key='draft-product', title='草稿产品', status='draft')
        scenario = ApplicationScenario.objects.create(
            key='power-grid',
            title='电网工程',
            english_title='Power Grid',
            description='输配电场景',
            icon='⚡',
            legacy_image_path='/cable-assets/scenarios/power.png',
            status='published',
        )
        ScenarioProduct.objects.create(scenario=scenario, product=draft_product, sort_order=1)
        ScenarioProduct.objects.create(scenario=scenario, product=published_product, sort_order=2)

        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        payload = response.json()['applicationScenarios']

        self.assertEqual(len(payload), 1)
        self.assertEqual(
            set(payload[0]),
            {
                'key', 'title', 'englishTitle', 'description', 'icon', 'image',
                'imageMeta', 'relatedProductKeys',
            },
        )
        self.assertEqual(payload[0]['key'], 'power-grid')
        self.assertEqual(payload[0]['title'], '电网工程')
        self.assertEqual(payload[0]['englishTitle'], 'Power Grid')
        self.assertEqual(payload[0]['description'], '输配电场景')
        self.assertEqual(payload[0]['icon'], '⚡')
        self.assertEqual(payload[0]['image'], '/cable-assets/scenarios/power.png')
        self.assertEqual(payload[0]['relatedProductKeys'], ['published-product'])

    def test_category_returns_complete_fields_and_published_product_relations(self):
        published_product = Product.objects.create(key='published-product', title='已发布产品', status='published')
        draft_product = Product.objects.create(key='draft-product', title='草稿产品', status='draft')
        category = ProductCategory.objects.create(
            key='power',
            title='电力电缆',
            label='主干供电',
            note='电力产品分类',
            status='published',
        )
        CategoryProduct.objects.create(category=category, product=draft_product, sort_order=1)
        CategoryProduct.objects.create(category=category, product=published_product, sort_order=2)

        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        payload = response.json()['productCategories']

        self.assertEqual(len(payload), 1)
        self.assertEqual(set(payload[0]), {'key', 'title', 'label', 'note', 'productKeys'})
        self.assertEqual(payload[0]['key'], 'power')
        self.assertEqual(payload[0]['title'], '电力电缆')
        self.assertEqual(payload[0]['label'], '主干供电')
        self.assertEqual(payload[0]['note'], '电力产品分类')
        self.assertEqual(payload[0]['productKeys'], ['published-product'])

    def test_honors_return_complete_fields_in_stable_order(self):
        Honor.objects.create(
            key='quality',
            title='质量管理',
            year=2025,
            category='管理体系',
            description='质量管理能力',
            legacy_image_path='/cable-assets/honors/quality.png',
            status='published',
            sort_order=1,
        )
        Honor.objects.create(key='draft-honor', title='草稿荣誉', status='draft', sort_order=0)

        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        payload = response.json()['honors']

        self.assertEqual(len(payload), 1)
        self.assertEqual(
            set(payload[0]),
            {'key', 'title', 'year', 'category', 'description', 'image', 'imageMeta', 'ratio'},
        )
        self.assertEqual(payload[0]['key'], 'quality')
        self.assertEqual(payload[0]['title'], '质量管理')
        self.assertEqual(payload[0]['year'], 2025)
        self.assertEqual(payload[0]['category'], '管理体系')
        self.assertEqual(payload[0]['description'], '质量管理能力')
        self.assertEqual(payload[0]['image'], '/cable-assets/honors/quality.png')
        self.assertIsNone(payload[0]['imageMeta'])
        self.assertIsNone(payload[0]['ratio'])

    def test_page_sections_are_published_only_and_grouped_by_page_and_section_key(self):
        PageSection.objects.create(
            page_key='about',
            section_key='profile',
            title='公司简介',
            subtitle='关于我们',
            body='正文\n第二行',
            legacy_image_path='/cable-assets/pages/profile.png',
            status='published',
            sort_order=2,
        )
        PageSection.objects.create(
            page_key='about',
            section_key='history',
            title='发展历程',
            status='published',
            sort_order=1,
        )
        PageSection.objects.create(
            page_key='about',
            section_key='draft',
            title='草稿区块',
            status='draft',
            sort_order=0,
        )

        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        page_sections = response.json()['pageSections']

        self.assertEqual(set(page_sections), {'about', 'market', 'contact'})
        self.assertEqual(list(page_sections['about']), ['history', 'profile'])
        self.assertEqual(
            set(page_sections['about']['profile']),
            {'sectionKey', 'title', 'subtitle', 'body', 'image', 'imageMeta'},
        )
        self.assertEqual(page_sections['about']['profile']['sectionKey'], 'profile')
        self.assertEqual(page_sections['about']['profile']['title'], '公司简介')
        self.assertEqual(page_sections['about']['profile']['subtitle'], '关于我们')
        self.assertEqual(page_sections['about']['profile']['body'], '正文\n第二行')
        self.assertEqual(page_sections['about']['profile']['image'], '/cable-assets/pages/profile.png')
        self.assertEqual(page_sections['market'], {})
        self.assertEqual(page_sections['contact'], {})

    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_images_win_over_legacy_and_missing_images_are_empty(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            Product.objects.create(
                key='uploaded',
                title='上传图',
                status='published',
                image=make_test_image_upload('new.png'),
                legacy_image_path='/cable-assets/products/old.png',
            )
            Product.objects.create(
                key='legacy',
                title='旧图',
                status='published',
                legacy_image_path='/cable-assets/products/legacy.png',
            )
            Product.objects.create(key='empty', title='无图', status='published')

            response = self.client.get('/api/site-content/')
            self.assertEqual(response.status_code, 200)
            products = response.json()['productCatalog']

        images = {item['key']: item['image'] for item in products}
        self.assertTrue(images['uploaded'].startswith('/media/optimized/product/'))
        self.assertTrue(images['uploaded'].endswith('.webp'))
        self.assertEqual(images['legacy'], '/cable-assets/products/legacy.png')
        self.assertEqual(images['empty'], '')

    def test_missing_main_company_profile_returns_safe_503(self):
        CompanyProfile.objects.filter(key='main').delete()

        response = self.client.get('/api/site-content/')

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {'message': '网站内容尚未初始化'})

    def test_database_error_returns_safe_503_without_internal_details(self):
        with patch.object(CompanyProfile.objects, 'get', side_effect=DatabaseError('secret database details')):
            response = self.client.get('/api/site-content/')

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {'message': '网站内容暂时不可用'})
        self.assertNotIn('secret database details', response.content.decode())

    def test_endpoint_rejects_all_write_methods(self):
        for method in ('post', 'put', 'patch', 'delete'):
            with self.subTest(method=method):
                self.assertEqual(getattr(self.client, method)('/api/site-content/').status_code, 405)
