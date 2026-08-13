# Task 3 Report

Status: DONE_WITH_CONCERNS

Checkout: `E:\Codex-Space\Web-Building-D`

## Changed files

- `core/views.py`
- `core/cms_api.py`
- `core/admin.py`
- `core/tests_api_security.py`

No frontend files, settings, URLs, requirements, database, migrations, or unrelated user-owned files were modified for this task.

## TDD evidence

RED:

- `manage.py test core.tests_api_security` initially found 7 tests but produced 3 errors and 16 failures.
- The errors reproduced `AttributeError` for JSON arrays, `null`, and strings.
- The failures reproduced accepted invalid phone/type/length payloads and writable direct relation admin models.

GREEN:

- `.\.venv\Scripts\python.exe manage.py test core.tests_api_security`: 9/9 passed.
- `.\.venv\Scripts\python.exe manage.py test core.tests_cms_api core.tests_api_security`: 20/20 passed.
- `.\.venv\Scripts\python.exe manage.py test`: 78/78 passed.
- `.\.venv\Scripts\python.exe manage.py check`: passed with no issues.

## Implemented behavior

- Contact submissions require JSON object payloads with string `name`, `phone`, and `message` fields.
- Malformed JSON, invalid UTF-8, wrong types, missing fields, oversized fields, invalid phone values, non-JSON content types, and oversized request bodies return JSON 400 responses with both `detail` and legacy-compatible `message` fields.
- Contact objects call `full_clean()` before saving.
- News and CMS API method/404 errors now use JSON responses.
- Direct admin writes for `CompanyProfile`, `CompanyHighlight`, `ProductTag`, `ProductFeature`, `ScenarioProduct`, and `CategoryProduct` are restricted to superusers; parent inline workflows remain registered.
- CMS product tags/features and company highlights use prefetched querysets without changing the public JSON schema.
- Existing news and site-content method/not-found errors remain JSON responses with a `detail` field.

## Concern

- The request-size guard is enforced both from `Content-Length` and from a bounded stream read when that header is absent; it is not a distributed rate limiter. A production edge or WAF rate limit should still be configured before public launch.
