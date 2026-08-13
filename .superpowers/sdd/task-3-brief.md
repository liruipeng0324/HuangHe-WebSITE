# Task 3: Harden contact API and CMS publication permissions

Read this first. This is the exact Task 3 scope from the approved plan.

## Goal

Prevent malformed public contact submissions from returning 200/500, enforce explicit request validation, and stop editors from directly changing public unversioned CMS relations.

## Allowed files

- Modify `core/views.py` for contact API input/error handling and JSON errors for the existing public news endpoints.
- Modify `core/models.py` only for validation constraints that support the API contract.
- Modify `core/admin.py` only for editor publication permissions.
- Modify `core/cms_api.py` for relationship query efficiency and JSON method errors; keep the success JSON schema unchanged.
- Modify `core/migrations/0005_create_cms_groups.py` only if a new permission migration is required; prefer a new migration if the existing migration is already applied.
- Create or modify `core/tests_api_security.py`.

## Prohibited files and behavior

- Do not modify frontend files, settings, URLs, requirements, database, or unrelated user-owned files.
- Do not reset, clean, stash, or commit the existing dirty workspace.
- Do not remove CSRF protection or expose unpublished content.
- Do not change the public API success schema.

## Required behavior

1. `POST /api/contact-inquiries/` accepts a JSON object with string `name`, `phone`, and `message`.
2. JSON arrays, null values, wrong field types, malformed JSON, invalid UTF-8, missing fields, overlong values, and invalid phone values return JSON HTTP 400.
3. Valid submissions continue returning the current success response and use the canonical website contact flow.
4. Editor users cannot directly change `CompanyProfile`, `CompanyHighlight`, `ProductTag`, `ProductFeature`, `ScenarioProduct`, or `CategoryProduct` in a way that changes public content outside the parent draft/publish boundary.
5. Public content queries use `prefetch_related` where it reduces the existing N+1 relationship queries, without changing output shape.
6. Existing public news and site-content method/not-found errors are JSON responses with a `detail` field.

## TDD sequence

1. Add focused API and admin permission tests.
2. Run them and capture the current incorrect 200/500 behavior.
3. Implement one validation boundary and one permission/query change at a time.
4. Run focused tests, the full backend suite, and `manage.py check`.

## Verification

```powershell
.\.venv\Scripts\python.exe manage.py test core.tests_api_security
.\.venv\Scripts\python.exe manage.py test
.\.venv\Scripts\python.exe manage.py check
```

Expected: all API security tests and the full backend suite pass; malformed inputs never reach model creation.

## Report

Write the full report to `.superpowers/sdd/task-3-report.md` with status, changed files, RED/GREEN evidence, test commands/results, and concerns. Do not commit because the current checkout contains user-owned uncommitted changes.
