from types import SimpleNamespace

from django.contrib import admin
from django.contrib.auth.models import Permission
from django.contrib.contenttypes.models import ContentType
from django.test import RequestFactory, TestCase

from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    ContactInquiry,
    Honor,
    News,
    PageSection,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)

try:
    from .cms_permissions import allowed_status_choices, can_publish
except (ImportError, ModuleNotFoundError):
    allowed_status_choices = None
    can_publish = None


CMS_MODELS = (
    CompanyProfile,
    CompanyHighlight,
    ApplicationScenario,
    Product,
    ProductTag,
    ProductFeature,
    ProductCategory,
    ScenarioProduct,
    CategoryProduct,
    Honor,
    PageSection,
    News,
    ContactInquiry,
)

PUBLISHABLE_MODELS = (
    ApplicationScenario,
    Product,
    ProductCategory,
    Honor,
    PageSection,
    News,
)

KEY_MODELS = (
    CompanyProfile,
    ApplicationScenario,
    Product,
    ProductCategory,
    Honor,
)


class StubUser:
    def __init__(self, permissions=(), *, is_superuser=False):
        self.permissions = set(permissions)
        self.is_superuser = is_superuser
        self.requested_permissions = []

    def has_perm(self, permission):
        self.requested_permissions.append(permission)
        return permission in self.permissions


class CmsAdminTests(TestCase):
    @staticmethod
    def request_for(user):
        request = RequestFactory().get('/admin/')
        request.user = user
        return request

    def admin_for(self, model):
        model_admin = admin.site._registry.get(model)
        self.assertIsNotNone(model_admin, f'{model.__name__} must be registered in Django Admin')
        return model_admin

    def test_all_concrete_cms_models_are_registered_with_admin_controls(self):
        for model in CMS_MODELS:
            with self.subTest(model=model.__name__):
                model_admin = self.admin_for(model)
                self.assertTrue(model_admin.list_display)
                self.assertTrue(model_admin.list_filter)
                self.assertTrue(model_admin.search_fields)
                if model is not ContactInquiry:
                    self.assertTrue(model_admin.ordering)

    def test_publish_permission_helpers_allow_superuser_or_model_permission_only(self):
        self.assertIsNotNone(can_publish, 'core.cms_permissions.can_publish must exist')
        if can_publish is None:
            return

        superuser = StubUser(is_superuser=True)
        self.assertTrue(can_publish(superuser, Product))
        self.assertEqual(superuser.requested_permissions, [])

        publisher = StubUser({'core.publish_product'})
        self.assertTrue(can_publish(publisher, Product))
        self.assertEqual(publisher.requested_permissions, ['core.publish_product'])

        unrelated_publisher = StubUser({'core.publish_news'})
        self.assertFalse(can_publish(unrelated_publisher, Product))
        self.assertEqual(unrelated_publisher.requested_permissions, ['core.publish_product'])

    def test_status_helper_limits_editors_to_draft_and_publishers_to_three_states(self):
        self.assertIsNotNone(allowed_status_choices, 'core.cms_permissions.allowed_status_choices must exist')
        if allowed_status_choices is None:
            return

        editor = StubUser()
        publisher = StubUser({'core.publish_product'})
        self.assertEqual(
            [value for value, _label in allowed_status_choices(editor, Product)],
            ['draft'],
        )
        self.assertEqual(
            [value for value, _label in allowed_status_choices(publisher, Product)],
            ['draft', 'published', 'offline'],
        )

    def test_publishable_models_declare_assignable_publish_permissions(self):
        for model in PUBLISHABLE_MODELS:
            with self.subTest(model=model.__name__):
                permission_codenames = {codename for codename, _label in model._meta.permissions}
                self.assertIn(f'publish_{model._meta.model_name}', permission_codenames)

    def test_publish_permissions_are_materialized_for_each_publishable_model(self):
        for model in PUBLISHABLE_MODELS:
            with self.subTest(model=model.__name__):
                content_type = ContentType.objects.get_for_model(model)
                self.assertTrue(
                    Permission.objects.filter(
                        content_type=content_type,
                        codename=f'publish_{model._meta.model_name}',
                    ).exists()
                )

    def test_status_forms_use_request_permissions_for_all_publishable_models(self):
        editor_request = self.request_for(StubUser())
        publisher_request = self.request_for(
            StubUser({f'core.publish_{model._meta.model_name}' for model in PUBLISHABLE_MODELS})
        )

        for model in PUBLISHABLE_MODELS:
            with self.subTest(model=model.__name__):
                model_admin = self.admin_for(model)
                editor_form = model_admin.get_form(editor_request)
                publisher_form = model_admin.get_form(publisher_request)
                self.assertEqual(
                    [value for value, _label in editor_form.base_fields['status'].choices if value],
                    ['draft'],
                )
                self.assertEqual(
                    [value for value, _label in publisher_form.base_fields['status'].choices if value],
                    ['draft', 'published', 'offline'],
                )

    def test_editor_cannot_save_a_published_news_object_as_draft(self):
        published = News.objects.create(title='已发布新闻', status='published')
        editor_request = self.request_for(StubUser())
        news_admin = self.admin_for(News)
        form_class = news_admin.get_form(editor_request, obj=published)

        form = form_class({'status': 'draft'}, instance=published)

        self.assertFalse(form.is_valid())
        self.assertIn('status', form.errors)

    def test_stable_keys_are_editable_on_create_but_read_only_after_creation(self):
        request = self.request_for(StubUser())
        for model in KEY_MODELS:
            with self.subTest(model=model.__name__):
                model_admin = self.admin_for(model)
                new_readonly = set(model_admin.get_readonly_fields(request, None))
                existing_readonly = set(model_admin.get_readonly_fields(request, SimpleNamespace(pk=1)))
                self.assertNotIn('key', new_readonly)
                self.assertIn('key', existing_readonly)

    def test_audit_fields_are_read_only(self):
        request = self.request_for(StubUser())
        expected_fields = {
            CompanyProfile: {'updated_at'},
            ApplicationScenario: {'created_at', 'updated_at'},
            Product: {'created_at', 'updated_at'},
            ProductCategory: {'created_at', 'updated_at'},
            Honor: {'created_at', 'updated_at'},
            PageSection: {'created_at', 'updated_at'},
            News: {'created_at', 'updated_at'},
            ContactInquiry: {'created_at'},
        }
        for model, fields in expected_fields.items():
            with self.subTest(model=model.__name__):
                readonly_fields = set(self.admin_for(model).get_readonly_fields(request, None))
                self.assertTrue(fields.issubset(readonly_fields))

    def test_required_relationships_are_available_as_admin_inlines(self):
        expected_inlines = {
            CompanyProfile: {CompanyHighlight},
            Product: {ProductTag, ProductFeature, ScenarioProduct, CategoryProduct},
            ApplicationScenario: {ScenarioProduct},
            ProductCategory: {CategoryProduct},
        }
        for parent_model, child_models in expected_inlines.items():
            with self.subTest(model=parent_model.__name__):
                inline_models = {inline.model for inline in self.admin_for(parent_model).inlines}
                self.assertTrue(child_models.issubset(inline_models))

    def test_image_admins_expose_thumbnail_columns(self):
        for model in (ApplicationScenario, Product, Honor, PageSection, News):
            with self.subTest(model=model.__name__):
                self.assertIn('image_thumbnail', self.admin_for(model).list_display)

        news = News(image='news/headline.png')
        news_admin = self.admin_for(News)
        self.assertTrue(hasattr(news_admin, 'image_thumbnail'))
        if not hasattr(news_admin, 'image_thumbnail'):
            return
        thumbnail = news_admin.image_thumbnail(news)
        self.assertIn('<img', str(thumbnail))
        self.assertIn('news/headline.png', str(thumbnail))

    def test_existing_contact_and_news_admin_contracts_remain(self):
        contact_admin = self.admin_for(ContactInquiry)
        self.assertEqual(contact_admin.list_display, ('name', 'phone', 'status', 'created_at'))
        self.assertEqual(contact_admin.list_filter, ('status', 'created_at'))
        self.assertEqual(contact_admin.search_fields, ('name', 'phone', 'message'))
        self.assertEqual(contact_admin.readonly_fields, ('created_at',))

        news_admin = self.admin_for(News)
        for field in ('title', 'tag', 'status', 'is_featured', 'sort_order', 'published_at', 'updated_at'):
            self.assertIn(field, news_admin.list_display)
        self.assertEqual(news_admin.list_filter, ('status', 'tag', 'is_featured'))
        self.assertEqual(news_admin.search_fields, ('title', 'summary'))
        self.assertEqual(news_admin.readonly_fields, ('created_at', 'updated_at'))
        self.assertEqual(news_admin.ordering, ('-is_featured', 'sort_order', '-published_at'))
