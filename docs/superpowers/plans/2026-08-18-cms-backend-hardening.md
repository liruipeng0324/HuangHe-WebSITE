# CMS Backend Hardening Implementation Plan

> This plan is executed inline in the current protected workspace. No Git commit,
> reset, checkout, clean, stash, or unrelated file change is authorized.

**Goal:** Make CMS content maintenance safe for ordinary company staff while adding
lightweight auditability, contact throttling, reliable content version timestamps,
and a non-migration runtime seed source.

**Architecture:** Keep Django Admin as the write boundary. `CompanyProfile` follows
its existing model permissions, while child relationships remain inline-only. A
small `CmsChangeLog` model records Admin mutations without storing field values.
Relationship saves refresh the relevant public-content parent timestamp. The public
contact endpoint uses Django's cache keyed by the client IP and the seed command
imports a normal application seed module, while migration `0006` retains its own
historical replay implementation.

**Tech Stack:** Django 6, SQLite/MySQL-compatible Django ORM, Django cache API,
Django Admin, unittest/Django TestCase.

## Global Constraints

- Modify only `core/`, `config/`, `requirements.txt`, or directly related backend
  docs under `docs/superpowers/specs/` and `docs/superpowers/plans/`.
- Preserve all existing uncommitted work; do not reset, checkout, clean, stash, or
  commit.
- Do not modify `frontend/`, `scripts/`, `web.config.example`, or unrelated docs.
- Preserve the existing public API JSON contract.
- Write and observe failing tests before production changes for every behavior.

### Task 1: CompanyProfile Admin permissions

**Files:** `core/tests_cms_admin.py`, `core/admin.py`.

- Add a regression test proving a user with `add_companyprofile` and
  `change_companyprofile` can maintain `CompanyProfile`, while a user without
  `delete_companyprofile` cannot delete it.
- Keep `CompanyHighlight` direct Admin access read-only and keep its inline
  permissions derived from the parent.
- Keep publishable model status choices restricted to editors; retain the existing
  published-content downgrade guard.

### Task 2: CMS audit log

**Files:** `core/models.py`, `core/audit.py`, `core/admin.py`, a new migration,
`core/tests_cms_admin.py`, `core/tests_cms_models.py`.

- Add `CmsChangeLog` with model label, object id/label, action, nullable operator,
  timestamp, and JSON summary of changed field names.
- Add Admin hooks for CMS parent saves/deletes and inline child saves/deletes.
- Register an immutable read-only Admin list/detail view.
- Add migration and materialize audit view permissions for content editor/publisher
  groups without editing historical migrations.

### Task 3: Contact inquiry cache throttling

**Files:** `core/views.py`, `config/settings.py` only if a default setting is needed,
`core/tests_api_security.py`.

- Add a default short-window cache setting and a cache key derived only from the
  normalized client IP.
- Apply the check after payload validation and before database creation so malformed
  requests do not consume a valid-submission slot.
- Return a JSON 429 for a repeated valid request; do not log IP or payload data.

### Task 4: Public content version timestamps

**Files:** `core/models.py`, `core/cms_api.py`, `core/tests_cms_api.py`,
`core/tests_content_services.py`.

- Refresh `CompanyProfile.updated_at` when a highlight changes.
- Refresh `Product.updated_at` when a tag/feature changes.
- Refresh `ApplicationScenario.updated_at` and `ProductCategory.updated_at` when
  their relationship rows change.
- Include child/relationship timestamps in the existing `updatedAt` aggregate while
  preserving its JSON shape.

### Task 5: Runtime seed source separation

**Files:** new `core/content_seed.py`, `core/management/commands/seed_site_content.py`,
`core/migrations/0006_seed_site_content.py` only as required to preserve replay,
`core/tests_seed_command.py`, `core/tests_cms_seed.py`, `core/tests_release_contract.py`.

- Move the runtime command's frozen data import to `core.content_seed`.
- Keep migration `0006` self-contained and replayable as a historical snapshot.
- Add a source-level regression that the runtime command does not import a migration
  module, plus existing behavior/count regressions.

### Task 6: Verification

Run focused RED/GREEN tests after each implementation, then run the exact user
commands:

```powershell
.\\.venv\\Scripts\\python.exe manage.py test core.tests_cms_admin core.tests_api_security core.tests_cms_api core.tests_cms_models core.tests_seed_command core.tests_content_services -v 1
.\\.venv\\Scripts\\python.exe manage.py check
.\\.venv\\Scripts\\python.exe manage.py makemigrations --check --dry-run
```

Report exact modified files, verification output, and unresolved risks; do not
commit Git.
