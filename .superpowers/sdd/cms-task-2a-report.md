# CMS task 2a report

## Status

DONE

## Scope

Implemented CMS permission helpers and Django Admin support only. No seed data,
user groups, users, or seed-data migration was added.

## Implemented

- Added `can_publish(user, model)` with superuser or model-specific
  `core.publish_<model>` permission support.
- Added `allowed_status_choices(user, model)`:
  - publishers: `draft`, `published`, `offline`;
  - ordinary editors: `draft` only.
- Added status-form validation preventing an ordinary editor from saving an
  existing published object back as `draft`; the form reports a validation
  error.
- Registered all concrete CMS models, while preserving the existing
  `ContactInquiryAdmin` and `NewsAdmin` filters, searches, ordering, and audit
  read-only fields. News additionally exposes the CMS image thumbnail column.
- Added list display/filter/search/ordering configuration, audit read-only
  fields, and image thumbnails for CMS Admins.
- Made stable `key` fields editable on create and read-only after creation.
- Added ordered inlines for product tags, product features, product-scenario
  relations, and product-category relations.
- Declared and synchronized custom publish permissions for `News`,
  `ApplicationScenario`, `Product`, `ProductCategory`, `Honor`, and
  `PageSection` in `core/models.py` and `core/migrations/0004_content_cms_models.py`.

## TDD evidence

The tests were written before the implementation. The final RED run reported
14 tests with 48 assertion failures and 0 errors, including the expected
missing Admin registrations and permission helper. The existing three News
Admin regression tests passed during RED.

The final GREEN run passed all 15 focused tests, including registration,
permissions, status choices, published-object protection, stable keys,
audit fields, inlines, thumbnails, custom permission materialization, and News
Admin regression coverage.

## Verification

The requested three checks were run once against the final implementation:

```text
.\.venv\Scripts\python.exe manage.py test core.tests_cms_admin core.tests.NewsAdminTests -v 2
Ran 15 tests ... OK

.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
No changes detected

.\.venv\Scripts\python.exe manage.py check
System check identified no issues (0 silenced).
```

## Modified files

- `core/admin.py`
- `core/cms_permissions.py`
- `core/tests_cms_admin.py`
- `core/models.py`
- `core/migrations/0004_content_cms_models.py`
- `.superpowers/sdd/cms-task-2a-report.md`

## CONCERNS

No concerns within the requested scope. User groups and seed content remain
intentionally unimplemented for the separate migration task.
