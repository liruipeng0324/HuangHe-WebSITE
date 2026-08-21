# Backend Optimization Task 2 Fix Report

## RED

The required focused regression test failed before the fix:

```text
Command:
 .\.venv\Scripts\python.exe manage.py test core.tests_api_security.CmsRelationAdminSecurityTests -v 1
Found 2 test(s).
FAILED (failures=1)
CmsRelationAdminSecurityTests.test_relation_admins_are_read_only_for_non_superusers
CompanyProfile: has_add_permission(editor_request) returned True
```

## GREEN

The focused regression test now passes:

```text
Command:
 .\.venv\Scripts\python.exe manage.py test core.tests_api_security.CmsRelationAdminSecurityTests -v 1
Found 2 test(s).
Ran 2 tests in 0.001s
OK
```

The CMS Admin permission and inline regression suite passes:

```text
Command:
 .\.venv\Scripts\python.exe manage.py test core.tests_cms_admin -v 1
Found 18 test(s).
Ran 18 tests in 0.045s
OK
```

Django system checks pass:

```text
Command:
 .\.venv\Scripts\python.exe manage.py check
System check identified no issues (0 silenced).
```

## Fix

- Added `ReadOnlyRelationAdminMixin` in `core/admin.py`.
- The mixin returns `{}` from `get_model_perms()` and permits add/change/delete
  only for superusers.
- `CompanyProfileAdmin`, `CompanyHighlightAdmin`, `ProductTagAdmin`,
  `ProductFeatureAdmin`, `ScenarioProductAdmin`, and `CategoryProductAdmin`
  use the new mixin.
- `InlineManagedAdminMixin` remains exclusive to inline classes, so inline
  add/change/delete permissions continue to follow the parent model.
- Updated `core/tests_cms_admin.py` to include `CompanyProfile` in the hidden,
  registered read-only relation-admin menu contract.

## Scope

Modified only:

- `core/admin.py`
- `core/tests_cms_admin.py`
- `.superpowers/sdd/backend-opt-task2-fix-report.md`

No models, migrations, APIs, frontend files, or Git operations were changed by
this fix.

## Status

GREEN
