+# Final Cloud Release Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce and verify a cloud-ready source-and-runtime release archive whose fixture contains only safe business data plus a non-login `auth.user` placeholder at PK=1, with production configuration and deployment contracts validated.

**Architecture:** The existing SQLite export script remains the single fixture-generation entry point. It will use an exact whitelist (`core auth.user`), emit explicit primary/foreign keys, replace the local user with a deterministic generic unusable-password placeholder, and validate media/references/secrets before reporting. The existing package script will validate—not silently sanitize—the fixture contract, and the existing production scripts/docs will enforce explicit MySQL/production settings without migrations or fixture imports during routine startup.

**Tech Stack:** Django 6.0.7, Python, PowerShell 5.1, MySQL 8.4/mysqlclient, Waitress, Vue 3/Vite, Windows ZIP release tooling.

## Global Constraints

- Never modify `db.sqlite3`, existing backups, or the formal local MySQL database `web_building_d`.
- Never put a real password, password hash, secret, token, cookie, real `.env`, or database connection string in Git, the fixture, the archive, logs, or reports.
- Never run `flush`, `DROP`, `DELETE`, `TRUNCATE`, `makemigrations`, `migrate`, or `loaddata` against the formal local development database.
- Do not clean, reset, format, or overwrite unrelated user work.
- Cloud production uses MySQL and Waitress; SQLite is allowed only for tests or explicit maintenance mode.
- Any independent MySQL rehearsal must use a separately named test database and credentials supplied out-of-band; no password is read from chat or written to files.

---

### Task 1: Lock the safe fixture contract with failing tests

**Files:**
- Modify: `scripts/offline-release.test.ps1`
- Modify: `scripts/deployment-config.test.ps1`
- Modify: `scripts/export-sqlite-fixtures.ps1` only after the tests fail

**Interfaces:**
- The packaged fixture must contain exactly one `auth.user` record with `pk=1`, username `deployment_history`, blank email/names, false active/staff/superuser flags, empty groups/permissions, and an unusable password beginning with `!`.
- The five excluded system model labels must be absent.
- Every `core.cmschangelog` operator must be null or integer 1; the known dataset has 16 rows.
- The exporter must contain a whitelist command for exactly `core` and `auth.user`, and must not exclude `auth.user`.

- [ ] Add assertions for the exact placeholder and CmsChangeLog reference contract to the package test.
- [ ] Replace old exporter expectations that require `--exclude auth.user` with expectations for the exact whitelist and explicit primary-key export.
- [ ] Add negative package probes for a fixture with a real/hash password, active/staff/superuser user, or non-empty email/name/groups/permissions; each must fail before an archive is created.
- [ ] Run the focused PowerShell tests and observe the expected failures against the current exporter/package validator.

Commands:
```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\offline-release.test.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\deployment-config.test.ps1
```

---

### Task 2: Implement safe whitelist fixture generation

**Files:**
- Modify: `scripts/export-sqlite-fixtures.ps1`
- Modify: `scripts/offline-release.test.ps1`
- Modify: `scripts/source-release.test.ps1` only if fixture selection needs to distinguish the new safe batch

**Interfaces:**
- Export command runs with an explicit process `DJANGO_DB_ENGINE=sqlite` guard and reads SQLite only.
- Dumpdata whitelist is `core auth.user` with explicit PK/FK values.
- Output is a new path and never overwrites an existing fixture/media batch.
- The exported user is rewritten in-memory to `deployment_history`, PK 1, blank PII, false login flags, empty relations, and a Django-unusable password created by `set_unusable_password()` semantics.
- CmsChangeLog operator values are rewritten/validated as PK 1 without changing the SQLite source.
- The exporter validates JSON, model counts, PK uniqueness, all fixture foreign keys, media file references, local path/URL leakage, and sensitive credential patterns before it leaves the output file.

- [ ] Add a failing fixture-generation probe that proves the current output lacks explicit PK 1 and carries the local operator identity.
- [ ] Implement the whitelist dump and safe user transformation using UTF-8 JSON and a short embedded Python validation/transform step or an existing project helper; do not print sensitive field values.
- [ ] Ensure any failure removes only the newly-created output path, never an existing backup or SQLite file.
- [ ] Run the exporter to create a new timestamped safe fixture and report only counts, paths, sizes, and hashes.

Commands:
```powershell
$env:DJANGO_DB_ENGINE = 'sqlite'
.\scripts\export-sqlite-fixtures.ps1 -OutputPath .\backups\site-fixtures-YYYYMMDD-HHMMSS-release-safe.json
```

---

### Task 3: Make package validation reject unsafe fixtures

**Files:**
- Modify: `scripts/package-offline-release.ps1`
- Modify: `scripts/offline-release.test.ps1`

**Interfaces:**
- Packaging accepts only the exact safe placeholder contract; it never mutates a supplied fixture.
- Packaging rejects excluded system records, missing/duplicate `auth.user`, non-PK-1 user, real/hash password, non-empty PII, active/staff/superuser flags, non-empty group/permission relations, invalid CmsChangeLog operators, local absolute paths, localhost development addresses, or credential-like content.
- The archive continues to preserve both existing command wrappers, current frontend dist, media, staticfiles, manifests, and deployment docs while excluding backups, SQLite, virtualenvs, pycache, bytecode, node_modules, logs, IDE files, and env files.

- [ ] Add a reusable PowerShell validator block with no password output.
- [ ] Add negative and positive package contract tests.
- [ ] Run the focused package and source-release tests.

Commands:
```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\offline-release.test.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\source-release.test.ps1
```

---

### Task 4: Close production configuration and deployment contracts

**Files:**
- Modify: `config/settings.py`
- Modify: `scripts/check-release.ps1`
- Modify: `scripts/start-production.ps1` only where a missing required production guard is proven
- Modify: `scripts/import-mysql-fixtures.ps1` only if the existing import path would flush a migrated cloud database
- Modify: `docs/deployment/mysql-windows-runbook.md`
- Create: `deployment/.env.example`
- Modify: `scripts/deployment-config.test.ps1`, `scripts/check-release.test.ps1`, `scripts/start-production.test.ps1`

**Interfaces:**
- Production settings require DEBUG off, non-empty `DJANGO_SECRET_KEY` (minimum 50 chars), `DJANGO_ALLOWED_HOSTS`, explicit MySQL engine/name/user/password/host/port, and environment-configured CSRF trusted origins.
- SQLite remains available only when explicitly selected or by the existing test command compatibility path.
- `X_FRAME_OPTIONS=SAMEORIGIN), static/media roots and URLs remain stable, and trusted forwarded HTTPS is explicit.
- Production startup uses the packaged `.venv\Scripts\python.exe`, Waitress, no migration/import/reset command, and fails closed on any missing MySQL setting.
- Cloud first deployment after `migrate` loads the fixture without `flush`; routine startup performs no schema/data commands.

- [ ] Add failing tests for missing/invalid production database variables and missing CSRF origin handling.
- [ ] Implement only the required configuration guards and no business-logic changes.
- [ ] Replace any unsafe documented `flush`-based cloud import path with a preflight-and-loaddata path that requires all migrations applied and a target-state check.
- [ ] Add a password-free env example and Nginx/Waitress/Windows service guidance using placeholders only.
- [ ] Run settings, deployment, and Django check tests with SQLite explicitly selected where database access is needed.

---

### Task 5: Rebuild assets and perform static/archive security checks

**Files:**
- Modify: `scripts/package-offline-release.ps1` only if archive filtering misses a prohibited path
- Modify: `scripts/offline-release.test.ps1` and related release tests
- Generated ignored outputs: `backups/site-fixtures-*-release-safe.json`, `artifacts/*.zip`

**Interfaces:**
- The package uses the newest safe fixture explicitly and has a fresh frontend build and static collection.
- A fresh extraction into a temporary directory is independently checked for required files, forbidden files, fixture content, manifest hashes, media references, and sensitive patterns.

- [ ] Run frontend tests and production build.
- [ ] Run `collectstatic --noinput` with explicit SQLite process settings only if the command has no data-write requirement beyond static files.
- [ ] Generate a new source-and-runtime archive without overwriting any prior archive.
- [ ] Extract it to a fresh temporary directory and scan file names and text/binary metadata for secrets, hashes, local paths, real administrator identity, env files, bytecode, caches, and test databases.
- [ ] Verify archive manifest file count and SHA-256 entries.

---

### Task 6: Rehearse in isolated MySQL and finish delivery evidence

**Files:**
- Modify: `docs/deployment/mysql-windows-runbook.md` only for exact proven commands
- Generated ignored outputs only; no formal local DB changes

**Interfaces:**
- The rehearsal database name must be distinct from `web_building_d`; it starts empty, receives only `migrate` and `loaddata`, then runs checks/count/FK/AUTO_INCREMENT validation.
- Credentials are entered interactively or provided by the operator out-of-band; they are never echoed, persisted, or included in output.

- [ ] Check whether an already-authorized isolated MySQL rehearsal target exists without printing credentials.
- [ ] If no isolated target/credential is available, stop this gate and report the exact manual command sequence rather than touching `web_building_d`.
- [ ] When an isolated target is available, run migrate, loaddata, Django check, migration status, model counts, CmsChangeLog FK verification, and AUTO_INCREMENT checks.
- [ ] Produce final SHA-256, archive size, file count, fixture total/model counts, placeholder status, sensitive scan result, and cloud next-step checklist.
- [ ] Mark prior unsafe archives as deprecated in the handoff; do not delete them.

---

## Final self-review checklist

- [ ] No task writes or modifies `db.sqlite3`, existing backups, or `web_building_d`.
- [ ] Fixture whitelist contains exactly `core` and `auth.user`.
- [ ] Placeholder is PK 1, `deployment_history`, unusable password, blank PII, all login flags false, empty groups/permissions.
- [ ] All 16 CmsChangeLog operators resolve to PK 1 or null.
- [ ] Excluded system labels are absent.
- [ ] Archive excludes all prohibited files and includes all required release content.
- [ ] Production settings and scripts fail closed to MySQL and Waitress.
- [ ] Independent MySQL rehearsal is either evidenced or explicitly blocked on an out-of-band credential/isolated target.
- [ ] No success claim is made without fresh command output.
