# MySQL 与 Windows 生产部署 Implementation Plan

> **For agentic workers:** Execute the tasks inline with review checkpoints. Preserve the existing dirty worktree and never reset, checkout, or bulk-clean it.

**Goal:** Add production-safe MySQL configuration, reversible SQLite-to-MySQL migration tooling, and a Windows WSGI/static deployment path without changing existing frontend/API contracts.

**Architecture:** `config/settings.py` selects SQLite by default and MySQL only when `DJANGO_DB_ENGINE=mysql`; all MySQL credentials come from environment variables. `scripts/` owns backup, fixture transfer, connection checks, and production startup. IIS/Nginx remains the static/HTTPS edge while Waitress serves `config.wsgi:application`.

**Tech Stack:** Django 6.0, Python 3.12+, MySQL, `mysqlclient>=2.2.1,<3`, Waitress, PowerShell, Vue 3/Vite.

## Global Constraints

- Never delete or overwrite `db.sqlite3`.
- Never commit database passwords, TLS private keys, or production secrets.
- Keep SQLite as the default local-development backend.
- Production requires `DJANGO_DEBUG=0`, non-empty `DJANGO_SECRET_KEY`, and `DJANGO_ALLOWED_HOSTS`.
- All existing frontend tests, backend tests, and release checks must remain green.
- Do not use Django `runserver` as the production process.

---

### Task 1: Add failing database configuration contracts

**Files:**
- Modify: `core/tests_production_config.py`
- Modify: `core/tests_release_contract.py`
- Modify: `config/settings.py`

**Interfaces:**
- `DJANGO_DB_ENGINE` accepts `sqlite` or `mysql`; unknown values fail closed.
- MySQL reads `DJANGO_DB_NAME`, `DJANGO_DB_USER`, `DJANGO_DB_PASSWORD`, `DJANGO_DB_HOST`, and `DJANGO_DB_PORT`.

- [ ] Add tests for SQLite fallback, complete MySQL settings, unknown engine rejection, and missing required MySQL settings.
- [ ] Run the focused Django tests and confirm the new contracts fail against the current SQLite-only settings.
- [ ] Implement the smallest environment-driven database selector.
- [ ] Run the focused tests again and confirm they pass.

### Task 2: Add MySQL dependency and reversible data-transfer commands

**Files:**
- Modify: `requirements.txt`
- Create: `scripts/check-mysql.ps1`
- Create: `scripts/export-sqlite-fixtures.ps1`
- Create: `scripts/import-mysql-fixtures.ps1`
- Create: `scripts/backup-sqlite.ps1`

**Interfaces:**
- Scripts require explicit environment variables and stop on missing credentials.
- Export creates a timestamped fixture from the existing SQLite database without modifying it.
- Import runs only against `DJANGO_DB_ENGINE=mysql`, requires an explicit fixture path and `-AllowTargetReset`, then runs `migrate`, `flush`, and `loaddata` for a confirmed empty/new target database.

- [ ] Add script contract checks for missing environment and safe paths.
- [ ] Run checks to confirm they fail before the scripts exist.
- [ ] Add `mysqlclient` and the scripts with clear exit codes and no secrets in output.
- [ ] Verify SQLite backup/export locally; skip live MySQL import until port 3306 and credentials exist.

### Task 3: Add Windows production process and edge configuration

**Files:**
- Modify: `requirements.txt`
- Create: `scripts/start-production.ps1`
- Create: `scripts/stop-production.ps1`
- Create: `web.config.example`
- Modify: `启动网站.cmd`
- Modify: `scripts/check-release.ps1`

**Interfaces:**
- Production startup runs Waitress against `config.wsgi:application`, refuses `DJANGO_DEBUG=1`, and uses an explicit host/port.
- The IIS example maps `/static/` to `staticfiles`, `/cable-assets/` to `frontend/dist/cable-assets`, `/media/` to `media`, and proxies application paths.
- The local launcher continues using `runserver` only for development.

- [ ] Add tests for the production script’s fail-closed environment behavior.
- [ ] Run the tests and confirm failure before implementation.
- [ ] Add the Waitress startup/stop scripts and IIS template.
- [ ] Run a local startup smoke test only if Waitress can be installed without touching production data.

### Task 4: Run migration, release, and deployment acceptance checks

**Files:**
- Modify: `core/tests_release_contract.py`
- Modify: `scripts/check-release.ps1`
- Create: `docs/deployment/mysql-windows-runbook.md`

- [ ] Run frontend tests and production build.
- [ ] Run Django tests, deployment check, migration drift check, and collectstatic dry run.
- [ ] Run SQLite backup/export verification.
- [ ] If MySQL is available, run connection check, migrate, import fixtures, and API smoke tests.
- [ ] Run `git diff --check` and report any remaining external prerequisites separately.
