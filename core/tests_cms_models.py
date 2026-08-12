from tempfile import TemporaryDirectory

from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import TransactionTestCase, override_settings

from .cms_images import resolve_content_image
from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    Honor,
    PageSection,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)


class CmsModelTests(TransactionTestCase):
    def test_stable_keys_and_page_sections_are_unique(self):
        CompanyProfile.objects.create(key='main', name='黄鹤电缆')
        with self.assertRaises(IntegrityError):
            CompanyProfile.objects.create(key='main', name='重复资料')
        PageSection.objects.create(page_key='about', section_key='profile', title='公司简介')
        with self.assertRaises(IntegrityError):
            PageSection.objects.create(page_key='about', section_key='profile', title='重复区块')

    def test_ordered_through_models_keep_explicit_order(self):
        scenario = ApplicationScenario.objects.create(key='power-grid', title='电网工程', status='published')
        category = ProductCategory.objects.create(key='power', title='电力电缆', status='published')
        later = Product.objects.create(key='later', title='后显示', status='published', sort_order=20)
        first = Product.objects.create(key='first', title='先显示', status='published', sort_order=10)
        ScenarioProduct.objects.create(scenario=scenario, product=later, sort_order=2)
        ScenarioProduct.objects.create(scenario=scenario, product=first, sort_order=1)
        CategoryProduct.objects.create(category=category, product=later, sort_order=2)
        CategoryProduct.objects.create(category=category, product=first, sort_order=1)
        self.assertEqual(list(scenario.scenario_products.values_list('product__key', flat=True)), ['first', 'later'])
        self.assertEqual(list(category.category_products.values_list('product__key', flat=True)), ['first', 'later'])

    def test_relationships_reject_duplicate_pairs(self):
        scenario = ApplicationScenario.objects.create(key='duplicate-scenario', title='场景', status='published')
        category = ProductCategory.objects.create(key='duplicate-category', title='分类', status='published')
        product = Product.objects.create(key='duplicate-product', title='产品', status='published')

        ScenarioProduct.objects.create(scenario=scenario, product=product)
        with self.assertRaises(IntegrityError):
            ScenarioProduct.objects.create(scenario=scenario, product=product)

        CategoryProduct.objects.create(category=category, product=product)
        with self.assertRaises(IntegrityError):
            CategoryProduct.objects.create(category=category, product=product)

    def test_content_models_keep_stable_keys_and_upload_directories(self):
        for model in (ApplicationScenario, Product, ProductCategory, Honor):
            with self.subTest(model=model.__name__):
                model.objects.create(key='stable-key', title='第一条', status='published')
                with self.assertRaises(IntegrityError):
                    model.objects.create(key='stable-key', title='第二条', status='published')

        self.assertEqual(ApplicationScenario._meta.get_field('image').upload_to, 'scenarios/')
        self.assertEqual(Product._meta.get_field('image').upload_to, 'products/')
        self.assertEqual(Honor._meta.get_field('image').upload_to, 'honors/')
        self.assertEqual(PageSection._meta.get_field('image').upload_to, 'pages/')

        self.assertEqual(PageSection._meta.get_field('page_key').choices, [
            ('about', '关于我们'),
            ('market', '市场服务'),
            ('contact', '联系我们'),
        ])

    def test_ordered_child_models_use_sort_order_then_primary_key(self):
        self.assertEqual(CompanyHighlight._meta.ordering, ['sort_order', 'pk'])
        self.assertEqual(ProductTag._meta.ordering, ['sort_order', 'pk'])
        self.assertEqual(ProductFeature._meta.ordering, ['sort_order', 'pk'])
        self.assertEqual(ScenarioProduct._meta.ordering, ['sort_order', 'pk'])
        self.assertEqual(CategoryProduct._meta.ordering, ['sort_order', 'pk'])
        self.assertEqual(PageSection._meta.ordering, ['sort_order', 'pk'])

    def test_published_content_status_defaults_to_draft(self):
        models_and_values = (
            (ApplicationScenario, {'key': 'default-scenario', 'title': 'Scenario'}),
            (Product, {'key': 'default-product', 'title': 'Product'}),
            (ProductCategory, {'key': 'default-category', 'title': 'Category'}),
            (Honor, {'key': 'default-honor', 'title': 'Honor'}),
            (PageSection, {'page_key': 'about', 'section_key': 'default-status'}),
        )
        for model, values in models_and_values:
            with self.subTest(model=model.__name__):
                instance = model.objects.create(**values)
                self.assertEqual(instance.status, 'draft')
                self.assertEqual(
                    [value for value, _label in model._meta.get_field('status').choices],
                    ['draft', 'published', 'offline'],
                )

    def test_uploaded_image_wins_then_legacy_then_empty(self):
        with TemporaryDirectory() as media_root, override_settings(
            MEDIA_ROOT=media_root,
            MEDIA_URL='/media/',
        ):
            legacy = Product.objects.create(key='legacy', title='旧图', legacy_image_path='/cable-assets/legacy.png')
            empty = Product.objects.create(key='empty', title='无图')
            uploaded = Product.objects.create(
                key='uploaded',
                title='上传图',
                legacy_image_path='/cable-assets/old.png',
                image=SimpleUploadedFile('new.png', b'image', content_type='image/png'),
            )
            self.assertEqual(resolve_content_image(legacy), '/cable-assets/legacy.png')
            self.assertEqual(resolve_content_image(empty), '')
            self.assertTrue(resolve_content_image(uploaded).startswith('/media/products/'))
