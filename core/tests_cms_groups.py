import importlib

from django.apps import apps as django_apps
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.contenttypes.models import ContentType
from django.db import migrations
from django.test import TestCase

from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    ContactInquiry,
    CmsChangeLog,
    Honor,
    HomepageScreen,
    News,
    PageSection,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)


CONTENT_MODELS = (
    News,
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
    HomepageScreen,
)

GROUP_NAMES = ('内容编辑员', '内容发布员', '咨询处理员')


class CmsGroupMigrationTests(TestCase):
    def migration_module(self):
        try:
            return importlib.import_module('core.migrations.0005_create_cms_groups')
        except ModuleNotFoundError as error:
            self.fail(f'CMS group migration is missing: {error}')

    @staticmethod
    def permission_keys(group):
        return set(
            group.permissions.values_list(
                'content_type__app_label',
                'content_type__model',
                'codename',
            )
        )

    @staticmethod
    def permission_keys_for(models, actions):
        keys = set()
        for model in models:
            content_type = ContentType.objects.get_for_model(model)
            keys.update(
                (content_type.app_label, content_type.model, f'{action}_{model._meta.model_name}')
                for action in actions
            )
        return keys

    @staticmethod
    def publish_permission_keys_for(models):
        keys = set()
        for model in models:
            content_type = ContentType.objects.get_for_model(model)
            keys.update(
                (content_type.app_label, content_type.model, codename)
                for codename, _label in model._meta.permissions
                if codename.startswith('publish_')
            )
        return keys

    def test_migration_creates_the_three_named_groups(self):
        self.assertEqual(
            set(Group.objects.filter(name__in=GROUP_NAMES).values_list('name', flat=True)),
            set(GROUP_NAMES),
        )

    def test_editor_group_has_content_edit_permissions_without_delete_or_publish(self):
        editor = Group.objects.filter(name='内容编辑员').first()
        self.assertIsNotNone(editor, '内容编辑员 group must exist after migration')
        if editor is None:
            return
        expected = self.permission_keys_for(CONTENT_MODELS, ('view', 'add', 'change'))
        audit_content_type = ContentType.objects.get_for_model(CmsChangeLog)
        expected.add((audit_content_type.app_label, audit_content_type.model, 'view_cmschangelog'))

        self.assertEqual(self.permission_keys(editor), expected)
        self.assertFalse(any(codename.startswith('publish_') for _app, _model, codename in expected))

    def test_publisher_group_has_content_edit_delete_and_declared_publish_permissions(self):
        publisher = Group.objects.filter(name='内容发布员').first()
        self.assertIsNotNone(publisher, '内容发布员 group must exist after migration')
        if publisher is None:
            return
        expected = self.permission_keys_for(CONTENT_MODELS, ('view', 'add', 'change', 'delete'))
        expected |= self.publish_permission_keys_for(CONTENT_MODELS)
        audit_content_type = ContentType.objects.get_for_model(CmsChangeLog)
        expected.add((audit_content_type.app_label, audit_content_type.model, 'view_cmschangelog'))

        self.assertTrue(self.publish_permission_keys_for(CONTENT_MODELS))
        self.assertEqual(self.permission_keys(publisher), expected)

    def test_inquiry_group_only_has_contact_view_and_change_permissions(self):
        inquiry_group = Group.objects.filter(name='咨询处理员').first()
        self.assertIsNotNone(inquiry_group, '咨询处理员 group must exist after migration')
        if inquiry_group is None:
            return
        content_type = ContentType.objects.get_for_model(ContactInquiry)
        expected = {
            (content_type.app_label, content_type.model, 'view_contactinquiry'),
            (content_type.app_label, content_type.model, 'change_contactinquiry'),
        }

        self.assertEqual(self.permission_keys(inquiry_group), expected)

    def test_content_groups_can_view_cms_change_logs_without_mutation_permissions(self):
        content_type = ContentType.objects.get_for_model(CmsChangeLog)
        view_key = (content_type.app_label, content_type.model, 'view_cmschangelog')
        mutation_keys = {
            (content_type.app_label, content_type.model, codename)
            for codename in ('add_cmschangelog', 'change_cmschangelog', 'delete_cmschangelog')
        }

        for group_name in ('内容编辑员', '内容发布员'):
            with self.subTest(group=group_name):
                keys = self.permission_keys(Group.objects.get(name=group_name))
                self.assertIn(view_key, keys)
                self.assertTrue(mutation_keys.isdisjoint(keys))

    def test_migration_does_not_create_users_and_initialization_is_idempotent(self):
        self.assertEqual(get_user_model().objects.count(), 0)

        migration = self.migration_module()
        migration.initialize_cms_groups(django_apps, None)
        migration.initialize_cms_groups(django_apps, None)

        for name in GROUP_NAMES:
            with self.subTest(group=name):
                self.assertEqual(Group.objects.filter(name=name).count(), 1)

    def test_migration_reverse_is_a_noop(self):
        migration = self.migration_module()
        run_python = next(
            operation
            for operation in migration.Migration.operations
            if isinstance(operation, migrations.RunPython)
        )

        self.assertIs(run_python.reverse_code, migrations.RunPython.noop)
