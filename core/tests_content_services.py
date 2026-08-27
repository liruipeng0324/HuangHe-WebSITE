from tempfile import TemporaryDirectory

from django.test import TestCase, override_settings

from .cms_api import build_site_content_payload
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


def _load_query_service():
    try:
        from .services.content_query import query_published_content
    except ModuleNotFoundError as exc:
        raise AssertionError('content query service is not implemented yet') from exc
    return query_published_content


def _load_image_service():
    try:
        from .services.image_url import resolve_image_url
    except ModuleNotFoundError as exc:
        raise AssertionError('image URL service is not implemented yet') from exc
    return resolve_image_url


class ContentTestCase(TestCase):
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
        CompanyHighlight.objects.all().delete()
        CompanyProfile.objects.all().delete()


class ContentQueryServiceTests(ContentTestCase):
    def setUp(self):
        super().setUp()
        self.profile = CompanyProfile.objects.create(
            key='main',
            name='Example Cable',
            english_name='Example Cable',
            intro='A cable manufacturer.',
            address='Example address',
            hotline='027-12345678',
            email='info@example.com',
        )

    def test_published_content_is_filtered_and_ordered_by_sort_order_then_pk(self):
        first_product = Product.objects.create(key='product-first', title='First', status='published', sort_order=1)
        second_product = Product.objects.create(key='product-second', title='Second', status='published', sort_order=1)
        Product.objects.create(key='product-draft', title='Draft', status='draft', sort_order=0)
        Product.objects.create(key='product-offline', title='Offline', status='offline', sort_order=0)

        first_scenario = ApplicationScenario.objects.create(
            key='scenario-first', title='First scenario', status='published', sort_order=1
        )
        second_scenario = ApplicationScenario.objects.create(
            key='scenario-second', title='Second scenario', status='published', sort_order=1
        )
        ApplicationScenario.objects.create(key='scenario-draft', title='Draft scenario', status='draft', sort_order=0)

        first_category = ProductCategory.objects.create(
            key='category-first', title='First category', status='published', sort_order=1
        )
        second_category = ProductCategory.objects.create(
            key='category-second', title='Second category', status='published', sort_order=1
        )
        ProductCategory.objects.create(key='category-offline', title='Offline category', status='offline', sort_order=0)

        first_honor = Honor.objects.create(key='honor-first', title='First honor', status='published', sort_order=1)
        second_honor = Honor.objects.create(key='honor-second', title='Second honor', status='published', sort_order=1)
        Honor.objects.create(key='honor-draft', title='Draft honor', status='draft', sort_order=0)

        first_section = PageSection.objects.create(
            page_key='about', section_key='section-first', title='First section', status='published', sort_order=1
        )
        second_section = PageSection.objects.create(
            page_key='about', section_key='section-second', title='Second section', status='published', sort_order=1
        )
        PageSection.objects.create(
            page_key='about', section_key='section-draft', title='Draft section', status='draft', sort_order=0
        )

        content = _load_query_service()()

        self.assertEqual([item.key for item in content.products], [first_product.key, second_product.key])
        self.assertEqual([item.key for item in content.scenarios], [first_scenario.key, second_scenario.key])
        self.assertEqual([item.key for item in content.categories], [first_category.key, second_category.key])
        self.assertEqual([item.key for item in content.honors], [first_honor.key, second_honor.key])
        self.assertEqual(
            [item.section_key for item in content.page_sections],
            [first_section.section_key, second_section.section_key],
        )

    def test_homepage_screens_are_visible_published_only_and_ordered_by_sort_order_then_pk(self):
        first = HomepageScreen.objects.create(
            key='first-screen',
            title='First screen',
            status='published',
            is_visible=True,
            sort_order=10,
        )
        second = HomepageScreen.objects.create(
            key='second-screen',
            title='Second screen',
            status='published',
            is_visible=True,
            sort_order=10,
        )
        HomepageScreen.objects.create(
            key='hidden-screen',
            title='Hidden screen',
            status='published',
            is_visible=False,
            sort_order=0,
        )
        HomepageScreen.objects.create(
            key='draft-screen',
            title='Draft screen',
            status='draft',
            is_visible=True,
            sort_order=0,
        )

        content = _load_query_service()()

        self.assertEqual(
            [item.key for item in content.homepage_screens],
            [first.key, second.key],
        )

    def test_relations_include_only_published_parents_and_products_in_link_order(self):
        first_product = Product.objects.create(key='product-first', title='First', status='published')
        second_product = Product.objects.create(key='product-second', title='Second', status='published')
        draft_product = Product.objects.create(key='product-draft', title='Draft', status='draft')
        published_scenario = ApplicationScenario.objects.create(
            key='scenario-published', title='Published', status='published'
        )
        draft_scenario = ApplicationScenario.objects.create(key='scenario-draft', title='Draft', status='draft')
        published_category = ProductCategory.objects.create(
            key='category-published', title='Published', status='published'
        )
        draft_category = ProductCategory.objects.create(key='category-draft', title='Draft', status='draft')

        ScenarioProduct.objects.create(scenario=published_scenario, product=draft_product, sort_order=0)
        ScenarioProduct.objects.create(scenario=published_scenario, product=first_product, sort_order=2)
        ScenarioProduct.objects.create(scenario=published_scenario, product=second_product, sort_order=1)
        ScenarioProduct.objects.create(scenario=draft_scenario, product=first_product, sort_order=0)

        CategoryProduct.objects.create(category=published_category, product=draft_product, sort_order=0)
        CategoryProduct.objects.create(category=published_category, product=first_product, sort_order=2)
        CategoryProduct.objects.create(category=published_category, product=second_product, sort_order=1)
        CategoryProduct.objects.create(category=draft_category, product=first_product, sort_order=0)

        content = _load_query_service()()

        self.assertEqual(
            content.scenario_product_keys[published_scenario.pk],
            ['product-second', 'product-first'],
        )
        self.assertEqual(content.product_scenario_keys[first_product.pk], ['scenario-published'])
        self.assertEqual(content.product_scenario_keys[second_product.pk], ['scenario-published'])
        self.assertNotIn(draft_product.pk, content.product_scenario_keys)

        self.assertEqual(
            content.category_product_keys[published_category.pk],
            ['product-second', 'product-first'],
        )
        self.assertEqual(content.product_category_keys[first_product.pk], ['category-published'])
        self.assertEqual(content.product_category_keys[second_product.pk], ['category-published'])
        self.assertNotIn(draft_product.pk, content.product_category_keys)


class ImageUrlServiceTests(ContentTestCase):
    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_image_wins_then_legacy_path_then_empty_string(self):
        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            uploaded = Product.objects.create(
                key='uploaded',
                title='Uploaded',
                image=make_test_image_upload('new.png'),
                legacy_image_path='/legacy/old.png',
            )
            legacy = Product.objects.create(
                key='legacy', title='Legacy', legacy_image_path='/legacy/legacy.png'
            )
            empty = Product.objects.create(key='empty', title='Empty')

            resolve_image_url = _load_image_service()
            self.assertTrue(resolve_image_url(uploaded).startswith('/media/optimized/product/'))
            self.assertTrue(resolve_image_url(uploaded).endswith('.webp'))
            self.assertEqual(resolve_image_url(legacy), '/legacy/legacy.png')
            self.assertEqual(resolve_image_url(empty), '')


class SiteContentPayloadServiceTests(ContentTestCase):
    def test_build_payload_matches_api_contract_and_endpoint_json(self):
        CompanyProfile.objects.create(
            key='main',
            name='Example Cable',
            english_name='Example Cable',
            intro='A cable manufacturer.',
            address='Example address',
            hotline='027-12345678',
            email='info@example.com',
        )
        product = Product.objects.create(
            key='product',
            title='Product',
            voltage='0.6/1kV',
            summary='Summary',
            specification='Specification',
            legacy_image_path='/legacy/product.png',
            is_featured=True,
            status='published',
            sort_order=1,
        )
        scenario = ApplicationScenario.objects.create(
            key='scenario',
            title='Scenario',
            english_title='Scenario',
            description='Description',
            icon='*',
            legacy_image_path='/legacy/scenario.png',
            status='published',
            sort_order=1,
        )
        category = ProductCategory.objects.create(
            key='category',
            title='Category',
            label='Label',
            note='Note',
            status='published',
            sort_order=1,
        )
        Honor.objects.create(
            key='honor',
            title='Honor',
            year=2025,
            category='Quality',
            description='Award',
            legacy_image_path='/legacy/honor.png',
            status='published',
            sort_order=1,
        )
        PageSection.objects.create(
            page_key='about',
            section_key='profile',
            title='Profile',
            subtitle='Subtitle',
            body='Body',
            legacy_image_path='/legacy/profile.png',
            status='published',
            sort_order=1,
        )
        ScenarioProduct.objects.create(scenario=scenario, product=product, sort_order=1)
        CategoryProduct.objects.create(category=category, product=product, sort_order=1)

        payload = build_site_content_payload()
        response = self.client.get('/api/site-content/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload, response.json())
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
        self.assertEqual(payload['companyProfile']['highlights'], [])
        self.assertEqual(payload['productCatalog'][0]['scenarioKeys'], ['scenario'])
        self.assertEqual(payload['productCatalog'][0]['categoryKeys'], ['category'])
        self.assertEqual(payload['applicationScenarios'][0]['relatedProductKeys'], ['product'])
        self.assertEqual(payload['productCategories'][0]['productKeys'], ['product'])
        self.assertEqual(payload['pageSections']['about']['profile']['sectionKey'], 'profile')
        self.assertEqual(payload['pageSections']['market'], {})
        self.assertEqual(payload['pageSections']['contact'], {})
