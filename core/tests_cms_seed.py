import importlib

from django.apps import apps as django_apps
from django.test import TransactionTestCase

from . import content_seed
from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    Honor,
    HomepageScreen,
    PageSection,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)


class CmsSeedMigrationTests(TransactionTestCase):
    def setUp(self):
        ScenarioProduct.objects.all().delete()
        CategoryProduct.objects.all().delete()
        ProductTag.objects.all().delete()
        ProductFeature.objects.all().delete()
        Product.objects.all().delete()
        ApplicationScenario.objects.all().delete()
        ProductCategory.objects.all().delete()
        CompanyHighlight.objects.all().delete()
        CompanyProfile.objects.all().delete()
        Honor.objects.all().delete()
        PageSection.objects.all().delete()
        HomepageScreen.objects.all().delete()

    @staticmethod
    def migration_module():
        try:
            return importlib.import_module('core.migrations.0006_seed_site_content')
        except ModuleNotFoundError as error:
            raise AssertionError(f'CMS seed migration is missing: {error}') from error

    @staticmethod
    def homepage_migration_module():
        try:
            return importlib.import_module('core.migrations.0010_homepage_screen')
        except ModuleNotFoundError as error:
            raise AssertionError(f'HomepageScreen migration is missing: {error}') from error

    def run_seed(self):
        self.migration_module().seed_site_content(django_apps, None)

    def run_homepage_seed(self):
        self.homepage_migration_module().seed_homepage_screens(django_apps, None)

    def test_runtime_homepage_seed_snapshot_matches_migration_snapshot(self):
        self.assertEqual(
            content_seed.HOMEPAGE_SCREENS,
            self.homepage_migration_module().HOMEPAGE_SCREENS,
        )

    @staticmethod
    def seeded_counts():
        return {
            'company_profiles': CompanyProfile.objects.count(),
            'company_highlights': CompanyHighlight.objects.count(),
            'application_scenarios': ApplicationScenario.objects.count(),
            'products': Product.objects.count(),
            'product_tags': ProductTag.objects.count(),
            'product_features': ProductFeature.objects.count(),
            'product_categories': ProductCategory.objects.count(),
            'scenario_products': ScenarioProduct.objects.count(),
            'category_products': CategoryProduct.objects.count(),
            'honors': Honor.objects.count(),
            'page_sections': PageSection.objects.count(),
        }

    def test_seed_creates_the_frozen_content_in_an_empty_database(self):
        self.run_seed()

        self.assertEqual(
            self.seeded_counts(),
            {
                'company_profiles': 1,
                'company_highlights': 3,
                'application_scenarios': 6,
                'products': 10,
                'product_tags': 30,
                'product_features': 29,
                'product_categories': 6,
                'scenario_products': 13,
                'category_products': 12,
                'honors': 19,
                'page_sections': 17,
            },
        )

        self.assertEqual(CompanyProfile.objects.get(key='main').email, '1084697549@qq.com')
        self.assertEqual(
            list(
                ScenarioProduct.objects.filter(
                    scenario__key='building-distribution',
                ).order_by('sort_order', 'pk').values_list('product__key', flat=True)
            ),
            ['low-voltage-power-cable', 'building-wire', 'branch-cable'],
        )
        self.assertEqual(
            list(
                CategoryProduct.objects.filter(category__key='pv')
                .order_by('sort_order', 'pk')
                .values_list('product__key', flat=True)
            ),
            ['photovoltaic-cable'],
        )

    def test_repeated_seed_calls_do_not_create_duplicates(self):
        self.run_seed()
        counts = self.seeded_counts()

        self.run_seed()
        self.run_seed()

        self.assertEqual(self.seeded_counts(), counts)

    def test_existing_product_fields_are_not_overwritten_on_rerun(self):
        self.run_seed()
        product = Product.objects.get(key='10kv-power-cable')
        product.title = '人工修改后的产品标题'
        product.save(update_fields=['title'])

        self.run_seed()

        product.refresh_from_db()
        self.assertEqual(product.title, '人工修改后的产品标题')

    def test_seed_keeps_legacy_images_under_the_cable_assets_path(self):
        self.run_seed()

        for model in (ApplicationScenario, Product, Honor, PageSection):
            paths = list(
                model.objects.exclude(legacy_image_path='').values_list(
                    'legacy_image_path', flat=True
                )
            )
            with self.subTest(model=model.__name__):
                self.assertTrue(paths)
                self.assertTrue(all(path.startswith('/cable-assets/') for path in paths))

    def test_each_published_product_has_a_seeded_scenario_or_category_relation(self):
        self.run_seed()

        for product in Product.objects.filter(status='published'):
            with self.subTest(product=product.key):
                self.assertTrue(
                    ScenarioProduct.objects.filter(product=product).exists()
                    or CategoryProduct.objects.filter(product=product).exists()
                )

    def test_seed_migration_reverse_is_a_noop(self):
        from django.db import migrations

        run_python = next(
            operation
            for operation in self.migration_module().Migration.operations
            if isinstance(operation, migrations.RunPython)
        )

        self.assertIs(run_python.reverse_code, migrations.RunPython.noop)

    def test_homepage_seed_creates_the_four_default_screens(self):
        self.run_homepage_seed()

        self.assertEqual(
            list(
                HomepageScreen.objects.order_by('sort_order', 'pk').values_list(
                    'key',
                    'title',
                    'status',
                    'is_visible',
                    'legacy_background_path',
                    'desktop_height_vh',
                    'mobile_height_vh',
                    'container_mode',
                )
            ),
            [
                (
                    'about',
                    '关于我们',
                    'published',
                    True,
                    '/cable-assets/about-background-v1.png',
                    100,
                    100,
                    'frame',
                ),
                (
                    'application-scenarios',
                    '应用场景',
                    'published',
                    True,
                    '',
                    100,
                    100,
                    'frame',
                ),
                (
                    'market-network',
                    '市场网络',
                    'published',
                    True,
                    '/cable-assets/market-network-background-v2.png',
                    100,
                    100,
                    'frame',
                ),
                (
                    'news-events',
                    '新闻动态',
                    'published',
                    True,
                    '/cable-assets/news-events-background-v1.png',
                    100,
                    100,
                    'frame',
                ),
            ],
        )

    def test_homepage_seed_is_idempotent_and_does_not_overwrite_manual_fields(self):
        self.run_homepage_seed()
        screen = HomepageScreen.objects.get(key='about')
        screen.title = '人工维护标题'
        screen.save(update_fields=['title'])

        self.run_homepage_seed()

        self.assertEqual(HomepageScreen.objects.count(), 4)
        screen.refresh_from_db()
        self.assertEqual(screen.title, '人工维护标题')

    def test_homepage_seed_migration_reverse_is_a_noop(self):
        from django.db import migrations

        run_python = next(
            operation
            for operation in self.homepage_migration_module().Migration.operations
            if isinstance(operation, migrations.RunPython)
            and operation.code.__name__ == 'seed_homepage_screens'
        )

        self.assertIs(run_python.reverse_code, migrations.RunPython.noop)
