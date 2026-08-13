# Task 2 release report

Date: 2026-08-13  
Checkout: `E:\Codex-Space\Web-Building-D`

## Exact Task 2 files

- `config/settings.py`
  - Production (`DJANGO_DEBUG=0`) now raises `ImproperlyConfigured` when `DJANGO_SECRET_KEY` is missing or blank, or when `DJANGO_ALLOWED_HOSTS` is missing/empty.
  - Local development keeps the existing development secret and localhost host fallbacks.
  - `STATIC_URL` is `/static/` and `STATIC_ROOT` is the filesystem path `BASE_DIR / 'staticfiles'`.
  - `django.middleware.clickjacking.XFrameOptionsMiddleware` remains in runtime `MIDDLEWARE`.
- `config/urls.py`
  - `/cable-assets/`, `/static/`, and `/media/` development-serving routes are conditional on `settings.DEBUG`.
- `requirements.txt`
  - Declares `django-simpleui==2026.1.13`.
- `core/tests_production_config.py`
  - Covers production fail-closed behavior, blank secrets, `STATIC_ROOT`, runtime XFrameOptions middleware, and collectstatic configuration.
- `.superpowers/sdd/task-2-release-report.md`
  - This report.

No frontend files, core views/models/admin/migrations, database files, or unrelated user changes were modified. No reset, clean, stash, or commit was performed. The checkout contained other pre-existing worktree changes; they were preserved.

## TDD evidence

RED, before the whitespace-secret validation was implemented:

```text
.\.venv\Scripts\python.exe manage.py test core.tests_production_config -v 2
Found 4 test(s).
...
FAIL: test_production_settings_fail_closed_for_blank_secret_key
AssertionError: 0 == 0
Ran 4 tests in 1.672s
FAILED (failures=1)
```

The test demonstrated that `DJANGO_SECRET_KEY='   '` incorrectly started production settings.

GREEN, after the smallest settings change:

```text
.\.venv\Scripts\python.exe manage.py test core.tests_production_config -v 2
Found 4 test(s).
Ran 4 tests in 1.672s
OK
```

## Required verification

All commands ran from the exact checkout using `.venv\Scripts\python.exe`.

```text
$env:DJANGO_DEBUG='0'; $env:DJANGO_SECRET_KEY='release-test-secret-0123456789-abcdefghijklmnopqrstuvwxyz'; $env:DJANGO_ALLOWED_HOSTS='example.com'; .\.venv\Scripts\python.exe manage.py check --deploy
System check identified no issues (0 silenced).
```

```text
$env:DJANGO_DEBUG='0'; $env:DJANGO_SECRET_KEY='release-test-secret-0123456789-abcdefghijklmnopqrstuvwxyz'; $env:DJANGO_ALLOWED_HOSTS='example.com'; .\.venv\Scripts\python.exe manage.py collectstatic --dry-run --noinput
Exit code: 0
2711 static files copied to 'E:\Codex-Space\Web-Building-D\staticfiles'.
```

The collectstatic command was a dry run; it did not create the collected files.

```text
$env:DJANGO_DEBUG=$null; $env:DJANGO_SECRET_KEY=$null; $env:DJANGO_ALLOWED_HOSTS=$null; .\.venv\Scripts\python.exe manage.py test
Found 69 test(s).
Ran 69 tests in 4.788s
OK
```

## `/cable-assets/` production consequence

The route is intentionally registered only when `DEBUG` is true. A read-only resolver probe returned:

- Local development: `/cable-assets/`, `/static/`, and `/media/` resolve through `django.views.static`, preserving local behavior.
- Production (`DJANGO_DEBUG=0`): `/cable-assets/hero-cable.jpg` returns `Resolver404`; there is no Django production route.

This is not verified as an intentional external-server boundary, so it remains an unresolved deployment blocker. `collectstatic` copies `frontend/dist/cable-assets` into `staticfiles/cable-assets`, but the frontend source and built bundle contain absolute image URLs such as `/cable-assets/hero-cable.jpg`, `/cable-assets/factory.jpg`, and `/cable-assets/products/...`. Those image requests will break in a Django-only production deployment because `/cable-assets/` is not routed. They will work only if deployment infrastructure explicitly maps `/cable-assets/` to the collected `staticfiles/cable-assets` directory, or if the frontend contract is later changed to use the deployed static URL. That external mapping was not present or verified in this Task 2 scope, and no frontend files were changed.

## Status

`DONE_WITH_CONCERNS`: Task 2 configuration and focused/full verification passed, with the unresolved production static-asset mapping concern documented above.
