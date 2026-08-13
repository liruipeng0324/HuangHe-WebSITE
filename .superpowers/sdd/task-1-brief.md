# Task 1: Establish the release gate and baseline contract

Read this first. This is the exact Task 1 scope from the approved plan.

## Goal

Create a stable frontend test command and deterministic Django release-contract tests without changing business behavior.

## Allowed files

- Create `frontend/scripts/run-tests.mjs`.
- Create `frontend/scripts/run-tests.test.mjs`.
- Modify `frontend/package.json` only for test/check scripts.
- Create `core/tests_release_contract.py`.

## Prohibited files and behavior

- Do not modify existing Vue components, CSS, Django views, models, migrations, database, or user-owned modified files.
- Do not reset, clean, stash, or commit the existing dirty workspace.
- Canonical contact email is `1084697549@qq.com`.

## Required behavior

1. `npm run test` in `frontend/` invokes Node's test runner with TAP output and forwards the child exit status.
2. `npm run test:focused` invokes `node --test`.
3. `npm run check:release` invokes frontend test then build.
4. Django release-contract tests cover the canonical contact email and deterministic production setting checks without mutating `db.sqlite3`.

## TDD sequence

1. Add the smallest runner test and release-contract tests.
2. Run them and report the expected RED failures.
3. Add the minimal runner, package scripts, and Django test implementation.
4. Run focused tests and then the existing backend test suite.

## Verification

```powershell
node --test frontend/scripts/run-tests.test.mjs
.\.venv\Scripts\python.exe manage.py test core.tests_release_contract
npm.cmd --prefix frontend run test
```

The full frontend suite may still fail in existing responsive/theme suites; report exact counts. Do not edit those unrelated failures in this task.

## Report

Write a concise report to `.superpowers/sdd/task-1-report.md` containing status, changed files, RED command/output, GREEN command/output, full-test result, and concerns. Do not commit because the current checkout contains user-owned uncommitted changes.
