# CMS task 1 report

## Scope

Implemented and verified the CMS model layer, content-image resolver, schema migration, and model tests within the delegated file allowlist. Existing `News` and `ContactInquiry` definitions were preserved.

The target files were already present when this worker took over the shared workspace. They were retained; no Git commands were used.

## TDD evidence

### RED

Initial command:

```text
./.venv/Scripts/python.exe manage.py test core.tests_cms_models -v 2
```

Result: `FAILED`, 6 tests ran, 5 errors. The CMS models and `0004` migration were already loaded successfully. The errors were caused by expected `IntegrityError` assertions leaving Django `TestCase`'s outer transaction broken, so later assertions raised `TransactionManagementError`. This was a test-isolation failure, not a missing-model import failure.

Because the shared workspace already contained the model implementation, migration, resolver, and tests, the implementation was not removed to manufacture a model-missing failure; doing so would violate the no-rollback requirement.

### GREEN

The tests were isolated with `TransactionTestCase`, the required status-default and `PageSection` ordering assertions were added, and the schema ordering was aligned. Final focused result:

```text
./.venv/Scripts/python.exe manage.py test core.tests_cms_models -v 2
Ran 7 tests ... OK
```

## Implemented contract

- CMS models cover company profile/highlights, application scenarios, products/tags/features, product categories, scenario/category product links, honors, and page sections.
- Stable keys and pair/page-section uniqueness are enforced.
- Uploads use `scenarios/`, `products/`, `honors/`, and `pages/`.
- Published-content statuses are `draft`, `published`, and `offline`, defaulting to `draft`.
- Ordered relations and page sections use `sort_order`, then `pk`.
- `resolve_content_image()` returns the uploaded image URL first, then `legacy_image_path`, then an empty string.

## Verification

```text
./.venv/Scripts/python.exe manage.py test core.tests_cms_models -v 2  # 7 passed
./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run # No changes detected
./.venv/Scripts/python.exe manage.py check                            # no issues
./.venv/Scripts/python.exe manage.py test core.tests -v 2              # 15 passed
```

## Concerns

- A genuine model-missing RED could not be replayed after takeover without deleting or reverting another worker's existing implementation; the limitation is recorded above.
- No frontend files, existing `News`/`ContactInquiry` behavior, or Git state were changed intentionally.
