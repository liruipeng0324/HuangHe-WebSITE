# Backend Optimization Task 2 Report

## Scope

Implemented Admin menu and inline permission cleanup without changing models,
migrations, APIs, frontend files, unrelated tests, or Git state.

## TDD evidence

### RED

After adding the task-2 regression tests and before changing production code:

```text
manage.py test core.tests_cms_admin -v 1
Found 18 test(s).
FAILED (failures=12)
```

The existing implementation returned `False` for all ordinary-user inline
permissions even when the parent had add/change/delete permissions, and each
inline-only ModelAdmin returned a full permission dictionary instead of `{}`.

### GREEN

After the minimal implementation:

```text
manage.py test core.tests_cms_admin -v 1
Found 18 test(s).
OK
```

## Admin menu model collection

Primary menu entries retained:

- `CompanyProfile`
- `Product`
- `ProductCategory`
- `ApplicationScenario`
- `Honor`
- `PageSection`
- `News`
- `ContactInquiry`

Inline-only models remain registered in `admin.site._registry`, but their
ModelAdmin `get_model_perms()` returns `{}` and they are excluded from the
Admin menu:

- `ProductTag`
- `ProductFeature`
- `ScenarioProduct`
- `CategoryProduct`
- `CompanyHighlight`

## Inline permission matrix

| Context | add | change | delete |
| --- | --- | --- | --- |
| Superuser | True | True | True |
| Ordinary user with parent add/change/delete | True | True | True |
| Parent view-only user | False | False | False |
| User without parent permissions | False | False | False |
| Ordinary user accessing a related ModelAdmin directly | False | False | False |

Parent-to-inline coverage:

- `CompanyProfile` -> `CompanyHighlight`
- `Product` -> `ProductTag`, `ProductFeature`, `ScenarioProduct`, `CategoryProduct`
- `ApplicationScenario` -> `ScenarioProduct`
- `ProductCategory` -> `CategoryProduct`

The related ModelAdmin URL boundary remains unchanged; parent permissions are
only consulted by inline instances that have `parent_model`.

## Verification

```text
manage.py test core.tests_cms_admin core.tests_cms_groups core.tests -v 1
Found 39 test(s).
OK

manage.py check
System check identified no issues (0 silenced).

manage.py makemigrations --check --dry-run
No changes detected
```

Existing status permissions, search/filter declarations, image thumbnails, and
ContactInquiry/News Admin contracts remain covered by the test suite.

## Modified files

- `core/admin.py`
- `core/cms_permissions.py`
- `core/tests_cms_admin.py`
- `.superpowers/sdd/backend-opt-task2-report.md`
