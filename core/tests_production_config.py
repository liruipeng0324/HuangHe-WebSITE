import json
import os
import subprocess
import sys
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core import management
from django.test import SimpleTestCase, TestCase


VALID_RELEASE_SECRET_KEY = 'release-test-secret-key-' + 'x' * 26


class ProductionConfigurationTests(SimpleTestCase):
    def run_settings_probe(
        self,
        extra_environment=None,
        remove_environment=(),
        database_engine='sqlite',
    ):
        environment = os.environ.copy()
        for key in remove_environment:
            environment.pop(key, None)
        if (
            database_engine is not None
            and 'DJANGO_DB_ENGINE' not in (extra_environment or {})
        ):
            environment['DJANGO_DB_ENGINE'] = database_engine
        if (
            database_engine == 'sqlite'
            and 'DJANGO_SQLITE_MAINTENANCE' not in (extra_environment or {})
        ):
            environment['DJANGO_SQLITE_MAINTENANCE'] = '1'
        if (
            (extra_environment or {}).get('DJANGO_DEBUG') == '0'
            and 'DJANGO_CSRF_TRUSTED_ORIGINS' not in (extra_environment or {})
        ):
            environment['DJANGO_CSRF_TRUSTED_ORIGINS'] = 'https://release.example'
        environment.update(extra_environment or {})
        return subprocess.run(
            [
                sys.executable,
                '-c',
                (
                    'import django; '
                    'django.setup(); '
                    'from django.conf import settings; '
                    'print(__import__("json").dumps({'
                    '"debug": settings.DEBUG, '
                    '"static_root": str(settings.STATIC_ROOT), '
                    '"static_url": settings.STATIC_URL, '
                    '"middleware": list(settings.MIDDLEWARE), '
                    '"x_frame_options": settings.X_FRAME_OPTIONS, '
                    '"csrf_trusted_origins": list(settings.CSRF_TRUSTED_ORIGINS), '
                    '"secure_proxy_ssl_header": settings.SECURE_PROXY_SSL_HEADER, '
                    '"database_engine": settings.DATABASES["default"]["ENGINE"], '
                    '"database_name": str(settings.DATABASES["default"]["NAME"]), '
                    '"database_user": settings.DATABASES["default"].get("USER", ""), '
                    '"database_host": settings.DATABASES["default"].get("HOST", ""), '
                    '"database_port": settings.DATABASES["default"].get("PORT", "")'
                    '}))'
                ),
            ],
            cwd=settings.BASE_DIR,
            env=environment,
            capture_output=True,
            text=True,
            check=False,
        )

    def test_production_settings_fail_closed_without_required_environment(self):
        base_environment = {'DJANGO_DEBUG': '0'}
        for missing_key in ('DJANGO_SECRET_KEY', 'DJANGO_ALLOWED_HOSTS'):
            with self.subTest(missing_key=missing_key):
                environment = {
                    **base_environment,
                    'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                    'DJANGO_ALLOWED_HOSTS': 'release.example',
                }
                environment.pop(missing_key)
                result = self.run_settings_probe(
                    environment,
                    remove_environment=(
                        'DJANGO_DEBUG',
                        'DJANGO_SECRET_KEY',
                        'DJANGO_ALLOWED_HOSTS',
                    ),
                )

                self.assertNotEqual(result.returncode, 0)
                self.assertIn(missing_key, result.stderr)

    def test_production_settings_fail_closed_for_blank_secret_key(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': '   ',
                'DJANGO_ALLOWED_HOSTS': 'release.example',
            },
            remove_environment=('DJANGO_DEBUG', 'DJANGO_SECRET_KEY', 'DJANGO_ALLOWED_HOSTS'),
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn('DJANGO_SECRET_KEY', result.stderr)

    def test_production_settings_fail_closed_for_short_secret_key(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': 'x' * 49,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
            },
            remove_environment=('DJANGO_DEBUG', 'DJANGO_SECRET_KEY', 'DJANGO_ALLOWED_HOSTS'),
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn('at least 50 characters', result.stderr)

    def test_production_settings_fail_closed_for_sqlite_without_maintenance_mode(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_DB_ENGINE': 'sqlite',
                'DJANGO_SQLITE_MAINTENANCE': '0',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_DB_ENGINE',
                'DJANGO_SQLITE_MAINTENANCE',
            ),
            database_engine=None,
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn('SQLite', result.stderr)

    def test_production_settings_read_csrf_trusted_origins_from_environment(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_CSRF_TRUSTED_ORIGINS': 'https://release.example,http://release.example',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_CSRF_TRUSTED_ORIGINS',
            ),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertEqual(
            contract['csrf_trusted_origins'],
            ['https://release.example', 'http://release.example'],
        )

    def test_forwarded_proto_trust_is_disabled_without_explicit_environment_flag(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_TRUST_X_FORWARDED_PROTO',
            ),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertIsNone(contract['secure_proxy_ssl_header'])

    def test_development_settings_keep_forwarded_proto_trust_disabled_by_default(self):
        result = self.run_settings_probe(
            {'DJANGO_DEBUG': '1'},
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_TRUST_X_FORWARDED_PROTO',
            ),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertTrue(contract['debug'])
        self.assertIsNone(contract['secure_proxy_ssl_header'])

    def test_forwarded_proto_trust_can_be_enabled_explicitly(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_TRUST_X_FORWARDED_PROTO': '1',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_TRUST_X_FORWARDED_PROTO',
            ),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertEqual(
            contract['secure_proxy_ssl_header'],
            ['HTTP_X_FORWARDED_PROTO', 'https'],
        )

    def test_production_settings_expose_static_root_and_runtime_xframe_middleware(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
            },
            remove_environment=('DJANGO_DEBUG', 'DJANGO_SECRET_KEY', 'DJANGO_ALLOWED_HOSTS'),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertFalse(contract['debug'])
        self.assertEqual(contract['static_url'], '/static/')
        self.assertEqual(
            Path(contract['static_root']),
            settings.BASE_DIR / 'staticfiles',
        )
        self.assertIn(
            'django.middleware.clickjacking.XFrameOptionsMiddleware',
            contract['middleware'],
        )
        self.assertEqual(contract['x_frame_options'], 'SAMEORIGIN')

    def test_collectstatic_dry_run_has_a_configured_static_root(self):
        output = StringIO()
        management.call_command(
            'collectstatic',
            dry_run=True,
            interactive=False,
            verbosity=0,
            stdout=output,
        )

        self.assertTrue(settings.STATIC_ROOT)
        self.assertTrue(Path(settings.STATIC_ROOT).is_absolute())

    def test_mysql_database_configuration_reads_environment_variables(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_DB_ENGINE': 'mysql',
                'DJANGO_DB_NAME': 'huanghe_release',
                'DJANGO_DB_USER': 'huanghe_app',
                'DJANGO_DB_PASSWORD': 'not-a-real-password',
                'DJANGO_DB_HOST': 'db.example.internal',
                'DJANGO_DB_PORT': '3306',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_DB_ENGINE',
                'DJANGO_DB_NAME',
                'DJANGO_DB_USER',
                'DJANGO_DB_PASSWORD',
                'DJANGO_DB_HOST',
                'DJANGO_DB_PORT',
            ),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertEqual(contract['database_engine'], 'django.db.backends.mysql')
        self.assertEqual(contract['database_name'], 'huanghe_release')
        self.assertEqual(contract['database_user'], 'huanghe_app')
        self.assertEqual(contract['database_host'], 'db.example.internal')
        self.assertEqual(contract['database_port'], '3306')

    def test_mysql_database_configuration_fails_closed_for_missing_credentials(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_DB_ENGINE': 'mysql',
                'DJANGO_DB_NAME': 'huanghe_release',
                'DJANGO_DB_USER': 'huanghe_app',
                'DJANGO_DB_HOST': 'db.example.internal',
                'DJANGO_DB_PORT': '3306',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_DB_ENGINE',
                'DJANGO_DB_NAME',
                'DJANGO_DB_USER',
                'DJANGO_DB_PASSWORD',
                'DJANGO_DB_HOST',
                'DJANGO_DB_PORT',
            ),
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn('DJANGO_DB_PASSWORD', result.stderr)

    def test_database_configuration_rejects_unknown_engine(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_DB_ENGINE': 'oracle',
            },
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_DB_ENGINE',
                'DJANGO_DB_NAME',
                'DJANGO_DB_USER',
                'DJANGO_DB_PASSWORD',
                'DJANGO_DB_HOST',
                'DJANGO_DB_PORT',
            ),
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn('DJANGO_DB_ENGINE', result.stderr)

    def test_database_configuration_requires_engine_outside_test_commands(self):
        result = self.run_settings_probe(
            {'DJANGO_DEBUG': '1'},
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_DB_ENGINE',
                'DJANGO_DB_NAME',
                'DJANGO_DB_USER',
                'DJANGO_DB_PASSWORD',
                'DJANGO_DB_HOST',
                'DJANGO_DB_PORT',
            ),
            database_engine=None,
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn('DJANGO_DB_ENGINE', result.stderr)

    def test_database_configuration_keeps_explicit_sqlite_available(self):
        result = self.run_settings_probe(
            {'DJANGO_DEBUG': '1', 'DJANGO_DB_ENGINE': 'sqlite'},
            remove_environment=(
                'DJANGO_DEBUG',
                'DJANGO_SECRET_KEY',
                'DJANGO_ALLOWED_HOSTS',
                'DJANGO_DB_ENGINE',
                'DJANGO_DB_NAME',
                'DJANGO_DB_USER',
                'DJANGO_DB_PASSWORD',
                'DJANGO_DB_HOST',
                'DJANGO_DB_PORT',
            ),
            database_engine=None,
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertEqual(contract['database_engine'], 'django.db.backends.sqlite3')


class AdminFramePolicyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin_user = get_user_model().objects.create_superuser(
            username='frame-policy-admin',
            email='frame-policy@example.com',
            password='test-password-not-for-production',
        )

    def setUp(self):
        self.client.force_login(self.admin_user)

    def test_simpleui_admin_pages_allow_same_origin_iframe(self):
        for path in ('/admin/', '/admin/core/product/'):
            with self.subTest(path=path):
                response = self.client.get(path)

                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers.get('X-Frame-Options'), 'SAMEORIGIN')

    def test_admin_response_blocks_third_party_iframe(self):
        response = self.client.get('/admin/core/product/')

        self.assertEqual(response.headers.get('X-Frame-Options'), 'SAMEORIGIN')
        self.assertNotEqual(response.headers.get('X-Frame-Options'), 'ALLOWALL')
