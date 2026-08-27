import importlib
import json
import os
import subprocess
import sys

from django.conf import settings
from django.test import SimpleTestCase


CANONICAL_CONTACT_EMAIL = '1084697549@qq.com'
VALID_RELEASE_SECRET_KEY = 'release-test-secret-key-' + 'x' * 26


class ReleaseContractTests(SimpleTestCase):
    def test_canonical_contact_email_is_frozen_in_the_seed_contract(self):
        seed_module = importlib.import_module('core.migrations.0006_seed_site_content')

        self.assertEqual(seed_module.COMPANY_PROFILE['email'], CANONICAL_CONTACT_EMAIL)
        email_section = next(
            section
            for section in seed_module.PAGE_SECTIONS
            if section['page_key'] == 'contact' and section['section_key'] == 'email'
        )
        self.assertEqual(email_section['body'], CANONICAL_CONTACT_EMAIL)

    def test_production_environment_has_deterministic_release_settings(self):
        probe = """
import json
from config import settings

print(json.dumps({
    'debug': settings.DEBUG,
    'allowed_hosts': settings.ALLOWED_HOSTS,
    'csrf_trusted_origins': settings.CSRF_TRUSTED_ORIGINS,
    'secure_ssl_redirect': settings.SECURE_SSL_REDIRECT,
    'secure_proxy_ssl_header': settings.SECURE_PROXY_SSL_HEADER,
    'session_cookie_secure': settings.SESSION_COOKIE_SECURE,
    'csrf_cookie_secure': settings.CSRF_COOKIE_SECURE,
    'secure_hsts_seconds': settings.SECURE_HSTS_SECONDS,
    'secure_hsts_include_subdomains': settings.SECURE_HSTS_INCLUDE_SUBDOMAINS,
    'secure_hsts_preload': settings.SECURE_HSTS_PRELOAD,
    'staticfiles_dirs': [str(path) for path in settings.STATICFILES_DIRS],
    'database_engine': settings.DATABASES['default']['ENGINE'],
    'database_name': str(settings.DATABASES['default']['NAME']),
}))
"""
        environment = os.environ.copy()
        environment.update(
            {
                'DJANGO_DEBUG': '0',
                'DJANGO_SECRET_KEY': VALID_RELEASE_SECRET_KEY,
                'DJANGO_ALLOWED_HOSTS': 'release.example',
                'DJANGO_CSRF_TRUSTED_ORIGINS': 'https://release.example',
                'DJANGO_DB_ENGINE': 'sqlite',
                'DJANGO_SQLITE_MAINTENANCE': '1',
                'DJANGO_SECURE_SSL_REDIRECT': '1',
                'DJANGO_SESSION_COOKIE_SECURE': '1',
                'DJANGO_CSRF_COOKIE_SECURE': '1',
                'DJANGO_SECURE_HSTS_SECONDS': '31536000',
                'DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS': '1',
                'DJANGO_SECURE_HSTS_PRELOAD': '1',
            }
        )
        environment.pop('DJANGO_TRUST_X_FORWARDED_PROTO', None)

        result = subprocess.run(
            [sys.executable, '-c', probe],
            cwd=settings.BASE_DIR,
            env=environment,
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        contract = json.loads(result.stdout)
        self.assertEqual(contract['debug'], False)
        self.assertEqual(contract['allowed_hosts'], ['release.example'])
        self.assertEqual(contract['csrf_trusted_origins'], ['https://release.example'])
        self.assertTrue(contract['secure_ssl_redirect'])
        self.assertIsNone(contract['secure_proxy_ssl_header'])
        self.assertTrue(contract['session_cookie_secure'])
        self.assertTrue(contract['csrf_cookie_secure'])
        self.assertEqual(contract['secure_hsts_seconds'], 31536000)
        self.assertTrue(contract['secure_hsts_include_subdomains'])
        self.assertTrue(contract['secure_hsts_preload'])
        self.assertEqual(
            contract['staticfiles_dirs'],
            [str(settings.BASE_DIR / 'frontend' / 'dist')],
        )
        self.assertEqual(contract['database_engine'], 'django.db.backends.sqlite3')
        self.assertEqual(contract['database_name'], str(settings.BASE_DIR / 'db.sqlite3'))
