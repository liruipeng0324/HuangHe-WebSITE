import json
import os
import subprocess
import sys
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.core import management
from django.test import SimpleTestCase


class ProductionConfigurationTests(SimpleTestCase):
    def run_settings_probe(self, extra_environment=None, remove_environment=()):
        environment = os.environ.copy()
        for key in remove_environment:
            environment.pop(key, None)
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
                    '"middleware": list(settings.MIDDLEWARE)'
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
                    'DJANGO_SECRET_KEY': 'a-long-release-test-secret-key-1234567890',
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

    def test_production_settings_expose_static_root_and_runtime_xframe_middleware(self):
        result = self.run_settings_probe(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': 'a-long-release-test-secret-key-1234567890',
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
