from contextlib import redirect_stdout
from io import StringIO
import importlib
import inspect

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TransactionTestCase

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


class SeedSiteContentCommandTests(TransactionTestCase):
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
        TechnicalAchievement.objects.all().delete()
        PageSection.objects.all().delete()
        Partner.objects.all().delete()
        HomepageScreen.objects.all().delete()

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
            'technical_achievements': TechnicalAchievement.objects.count(),
            'page_sections': PageSection.objects.count(),
            'homepage_screens': HomepageScreen.objects.count(),
            'partners': Partner.objects.count(),
        }

    @staticmethod
    def run_command(*args):
        output = StringIO()
        call_command('seed_site_content', *args, stdout=output)
        return output.getvalue()

    def test_runtime_seed_command_uses_a_non_migration_seed_module(self):
        command_module = importlib.import_module('core.management.commands.seed_site_content')
        command_source = inspect.getsource(command_module)
        self.assertNotIn('core.migrations.0006_seed_site_content', command_source)

        runtime_seed = importlib.import_module('core.content_seed')
        migration_seed = importlib.import_module('core.migrations.0006_seed_site_content')
        self.assertEqual(runtime_seed.COMPANY_PROFILE, migration_seed.COMPANY_PROFILE)
        self.assertEqual(runtime_seed.PRODUCT_CATALOG, migration_seed.PRODUCT_CATALOG)

    def test_empty_database_is_seeded_and_summary_reports_created_records(self):
        output = self.run_command()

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
                'technical_achievements': 21,
                'page_sections': 17,
                'homepage_screens': 4,
                'partners': 14,
            },
        )
        self.assertIn('created=185', output)
        self.assertIn('skipped=0', output)
        self.assertIn('updated=0', output)

    def test_all_modes_are_idempotent_for_records_and_associations(self):
        self.run_command()
        counts = self.seeded_counts()

        fill_output = self.run_command('--fill-empty')
        replace_output = self.run_command('--replace')

        self.assertEqual(self.seeded_counts(), counts)
        self.assertIn('updated=', fill_output)
        self.assertIn('updated=', replace_output)

    def test_default_mode_does_not_overwrite_manual_fields(self):
        self.run_command()
        product = Product.objects.get(key='10kv-power-cable')
        product.title = '人工维护的产品标题'
        product.voltage = '人工规格'
        product.save(update_fields=['title', 'voltage'])

        output = self.run_command()

        product.refresh_from_db()
        self.assertEqual(product.title, '人工维护的产品标题')
        self.assertEqual(product.voltage, '人工规格')
        self.assertIn('updated=0', output)

    def test_fill_empty_only_populates_empty_fields(self):
        self.run_command()
        product = Product.objects.get(key='10kv-power-cable')
        product.title = ''
        product.voltage = '人工规格'
        product.legacy_image_path = ''
        product.save(update_fields=['title', 'voltage', 'legacy_image_path'])

        self.run_command('--fill-empty')

        product.refresh_from_db()
        self.assertEqual(product.title, '10KV电力电缆')
        self.assertEqual(product.voltage, '人工规格')
        self.assertTrue(product.legacy_image_path.startswith('/cable-assets/'))

    def test_replace_overwrites_seeded_fields_without_deleting_records_or_users(self):
        self.run_command()
        product = Product.objects.get(key='10kv-power-cable')
        product.title = '人工维护的产品标题'
        product.status = 'draft'
        product.sort_order = 99
        product.save(update_fields=['title', 'status', 'sort_order'])

        relation = ScenarioProduct.objects.get(
            scenario__key='power-transmission-projects',
            product=product,
        )
        relation.sort_order = 99
        relation.save(update_fields=['sort_order'])

        extra_product = Product.objects.create(
            key='manual-product',
            title='不可删除的人工记录',
            status='draft',
        )
        user_model = get_user_model()
        user = user_model.objects.create_user(
            username='seed-command-user',
            password='not-used-in-test',
        )

        self.run_command('--replace')

        product.refresh_from_db()
        relation.refresh_from_db()
        self.assertEqual(product.title, '10KV电力电缆')
        self.assertEqual(product.status, 'published')
        self.assertEqual(product.sort_order, 0)
        self.assertEqual(relation.sort_order, 0)
        self.assertTrue(Product.objects.filter(pk=extra_product.pk).exists())
        self.assertTrue(user_model.objects.filter(pk=user.pk).exists())

    def test_help_describes_the_modes(self):
        output = StringIO()

        with self.assertRaises(SystemExit) as raised:
            with redirect_stdout(output):
                call_command('seed_site_content', '--help')

        self.assertEqual(raised.exception.code, 0)
        self.assertIn('--fill-empty', output.getvalue())
        self.assertIn('--replace', output.getvalue())
