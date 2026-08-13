# Task 2: Make Django production configuration and static delivery safe

Read this first. This is the exact Task 2 scope from the approved plan.

## Goal

Make production configuration fail closed, add a valid static collection root, declare the installed SimpleUI dependency, and preserve the X-Frame security header at runtime.

## Allowed files

- Modify `config/settings.py` only in environment/security/static settings.
- Modify `config/urls.py` only in static/media routing.
- Modify `requirements.txt`.
- Create `core/tests_production_config.py`.
- Create `docs/deployment/static-assets.md`.

## Prohibited files and behavior

- Do not modify frontend files, core views/models/admin/migrations, database, or unrelated user-owned files.
- Do not reset, clean, stash, or commit the existing dirty workspace.
- Do not make Django runserver the production static server.

## Required behavior

1. With `DJANGO_DEBUG=0`, missing `DJANGO_SECRET_KEY` or `DJANGO_ALLOWED_HOSTS` must raise a clear startup configuration error instead of using development fallbacks.
2. `STATIC_ROOT` must be a filesystem path and `collectstatic --dry-run --noinput` must not raise `ImproperlyConfigured`.
3. The installed `django-simpleui` version must be declared in `requirements.txt`.
4. Runtime middleware must retain `django.middleware.clickjacking.XFrameOptionsMiddleware`.
5. Existing local development behavior remains usable.
6. The deployment boundary explicitly maps `/static/`, `/cable-assets/`, and `/media/` to their collected filesystem roots; the document must state that Django static serving is development-only.

## TDD sequence

1. Add focused tests for production settings, static root, and runtime middleware.
2. Run the focused tests and the current `collectstatic` command to capture RED evidence.
3. Implement the smallest settings/URL/dependency change.
4. Run focused tests, `manage.py check --deploy` with explicit safe variables, and the existing Django test suite.

## Verification

```powershell
$env:DJANGO_DEBUG='0'
$env:DJANGO_SECRET_KEY='a-very-long-test-secret-key-for-deploy-check-only-1234567890'
$env:DJANGO_ALLOWED_HOSTS='example.com'
.\.venv\Scripts\python.exe manage.py check --deploy
.\.venv\Scripts\python.exe manage.py collectstatic --dry-run --noinput
.\.venv\Scripts\python.exe manage.py test core.tests_production_config core.tests
```

Expected: no deployment warnings, static collection succeeds, and all backend tests pass. If SimpleUI still mutates middleware, report the exact runtime mechanism and address it within the allowed settings/config scope.

## Report

Write the full report to `.superpowers/sdd/task-2-release-report.md` containing status, changed files, RED command/output, GREEN command/output, full backend result, and concerns. Do not commit because the current checkout contains user-owned uncommitted changes.
