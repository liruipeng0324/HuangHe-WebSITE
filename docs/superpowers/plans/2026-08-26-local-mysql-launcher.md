# Local MySQL Launcher Implementation Plan

> **For agentic workers:** Execute the checked tasks in order and verify each gate before proceeding.

**Goal:** Make the existing `启动网站.cmd` launch Django with an explicitly verified MySQL connection while preserving its Vue/static frontend and separate server window behavior.

**Architecture:** Reuse the existing `scripts/start-production.ps1` as the PowerShell execution boundary by adding a local-development mode; the batch launcher will pass the already-selected Python path through the inherited `LOCAL_PYTHON_EXE` environment variable instead of a nested quoted PowerShell argument. The PowerShell child process will prompt for the password, set all `DJANGO_DB_*` variables, verify the MySQL service and Django connection, run `manage.py check --database default`, then invoke `runserver` in the same process environment.

**Tech Stack:** Windows PowerShell 5.1, `.cmd`, Django 6.0.7, MySQL 8.4, Python `.venv`, Vue 3/Vite static build.

## Global Constraints

- Modify existing startup files only; do not create a duplicate launcher.
- Preserve the existing Vue/static frontend and one-click server/browser window flow.
- Never hard-code, print, log, or persist the database password.
- Fail closed when MySQL settings or the connection are unavailable; never silently use SQLite for daily startup.
- Daily startup must not run `migrate`, `loaddata`, `flush`, or `makemigrations`.
- Explicit `DJANGO_DB_ENGINE=sqlite` remains available for tests and maintenance/rollback.
- Do not modify the project database or perform migrations during verification.

### Task 1: Add failing launcher and settings contracts

**Files:**
- Modify: `core/tests_local_server_startup.py`
- Modify: `core/tests_production_config.py`

- [x] Assert the existing batch launcher passes local MySQL mode and the selected Python path to the existing PowerShell startup boundary.
- [x] Assert the launcher preserves the current browser URL/window title and contains no daily migration commands.
- [x] Assert local startup requires `Read-Host -AsSecureString`, checks `MySQL84`, checks the MySQL identity, and runs `manage.py check --database default` before `runserver`.
- [x] Assert settings rejects an omitted database engine outside `manage.py test`, while explicit SQLite remains valid.
- [x] Run the focused tests and confirm the new contracts fail before implementation.

### Task 2: Implement existing local startup flow

**Files:**
- Modify: `启动网站.cmd`
- Modify: `scripts/start-production.ps1`

- [x] Add a local-development switch and optional Python path to the existing PowerShell script.
- [x] Prompt with `Read-Host -AsSecureString`, set fixed non-secret MySQL variables in the same PowerShell process, and clear the password in `finally`.
- [x] Verify service `MySQL84`, exact Django engine/name/host/port, and `manage.py check --database default` before `runserver`.
- [x] Keep production Waitress behavior unchanged.
- [x] Make a healthy pre-existing server fail closed because its database identity cannot be proven from the launcher environment.

### Task 3: Make settings fail closed outside explicit test/SQLite modes

**Files:**
- Modify: `config/settings.py`
- Modify: `core/tests_production_config.py`

- [x] Require `DJANGO_DB_ENGINE` for normal management commands and retain explicit `sqlite` and `mysql` branches.
- [x] Preserve automatic SQLite test-database behavior for `manage.py test`.
- [x] Run configuration tests and Django checks.

### Task 4: Verify without project database writes

**Files:**
- Verify only existing files; no migration/data files.

- [x] Run PowerShell syntax parsing and launcher contract tests.
- [x] Run settings and local-server tests.
- [x] Run `manage.py check` with explicit MySQL configuration but no real password/connection write.
- [x] Review `git diff` and confirm no frontend/package/migration/database changes.
