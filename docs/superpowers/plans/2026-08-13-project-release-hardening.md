# Project Release Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** 将黄鹤电缆网站从“构建可运行”提升到可复现、可安全部署、可通过完整回归和公开生产验收的状态。

**Architecture:** 先修复 Django 生产配置和静态资源发布链路，再加固公开 API/CMS 权限；随后以已确认的设计契约收敛 Vue 移动端、主题和动画；最后建立性能预算、发布命令和浏览器验收门禁。所有任务保持现有 Vue 3 + Vite + GSAP + PrimeVue、Django + SQLite 的业务结构，不进行无关重构。

**Tech Stack:** Vue 3, Vite, GSAP, PrimeVue, Django, SQLite, Node test runner, PowerShell.

## Global Constraints

- 保留当前工作区已有的 `M`/`??` 改动；禁止 `git reset --hard`、`git checkout --`、`git clean`、清理或覆盖不属于本计划的文件。
- 联系邮箱 canonical value 固定为 `1084697549@qq.com`；不得恢复 `447635421@qq.com`。
- 桌面端 `>900px` 行为保持不变；移动端验证宽度必须覆盖 360px、393px、430px。
- 所有生产代码行为变更必须先添加能失败的回归测试，并实际看到测试失败后再实现。
- 编辑员不能绕过草稿/发布边界直接改变公开内容；公开 API 的畸形输入不能触发 500。
- 生产模式必须 fail-closed：缺少关键安全配置时不能静默使用开发默认值。
- 不以删除测试、降低断言或屏蔽警告作为修复手段。
- 每个任务只修改其列出的文件；共享文件若已有用户改动，必须保留原有改动并只增加本任务所需差异。

---

### Task 1: Establish the release gate and baseline contract

**Files:**
- Create: `frontend/scripts/run-tests.mjs`
- Create: `frontend/scripts/run-tests.test.mjs`
- Modify: `frontend/package.json`
- Create: `core/tests_release_contract.py`
- Modify: `docs/superpowers/plans/2026-08-13-project-release-hardening.md`

**Interfaces:**
- `npm run test` invokes `node --test --test-reporter=tap` from `frontend/` and returns the native exit code.
- `core.tests_release_contract` checks the production contract without mutating `db.sqlite3`.

- [ ] **Step 1: Add failing release-script tests**

  Add Node tests in `frontend/scripts/run-tests.test.mjs` that invoke the runner with a temporary test directory and assert it forwards the child exit code. Add Django tests for canonical contact email and production static settings in `core/tests_release_contract.py`.

- [ ] **Step 2: Run the focused tests and record the expected failures**

  Run:

  ```powershell
  node --test frontend/scripts/run-tests.test.mjs
  .\.venv\Scripts\python.exe manage.py test core.tests_release_contract
  ```

  Expected: the runner module and production contract assertions fail because the files/settings do not yet exist.

- [ ] **Step 3: Implement the smallest release commands**

  Add the following scripts to `frontend/package.json` without changing the existing `dev`, `build`, or `preview` commands:

  ```json
  {
    "scripts": {
      "test": "node scripts/run-tests.mjs",
      "test:focused": "node --test",
      "build": "vite build",
      "check:release": "npm run test && npm run build"
    }
  }
  ```

  `run-tests.mjs` must call `spawn(process.execPath, ['--test', '--test-reporter=tap'], { stdio: 'inherit' })` and exit with the child status. The Django contract tests must assert only deterministic settings and content behavior.

- [ ] **Step 4: Verify the release runner and backend contract**

  Run:

  ```powershell
  node --test frontend/scripts/run-tests.test.mjs
  .\.venv\Scripts\python.exe manage.py test core.tests_release_contract
  npm.cmd --prefix frontend run test
  ```

  Expected: runner tests and contract tests pass; the full frontend suite remains red only for the pre-existing 10 failures until Tasks 2–4 resolve them.

### Task 2: Make Django production configuration and static delivery safe

**Files:**
- Modify: `config/settings.py:24-40, 133-140`
- Modify: `config/urls.py:11-32`
- Modify: `requirements.txt`
- Create: `core/tests_production_config.py`
- Create: `docs/deployment/static-assets.md`

**Interfaces:**
- Production settings expose `STATIC_ROOT` and use the existing `/static/` URL contract.
- `check --deploy` passes when production environment variables are supplied.
- Missing production secrets fail during startup instead of falling back to development values.

- [ ] **Step 1: Write failing production configuration tests**

  Add tests that load settings with `DJANGO_DEBUG=0` and assert:

  ```python
  self.assertFalse(settings.DEBUG)
  self.assertTrue(settings.STATIC_ROOT)
  self.assertIn('django.middleware.clickjacking.XFrameOptionsMiddleware', settings.MIDDLEWARE)
  ```

  Add a test that calls `collectstatic --dry-run --noinput` in a temporary settings context and asserts it does not raise `ImproperlyConfigured`.

- [ ] **Step 2: Run the tests to verify the failure**

  Run:

  ```powershell
  .\.venv\Scripts\python.exe manage.py test core.tests_production_config
  .\.venv\Scripts\python.exe manage.py collectstatic --dry-run --noinput
  ```

  Expected: the static collection command fails because `STATIC_ROOT` is absent, and the production contract exposes the current fallback behavior.

- [ ] **Step 3: Implement fail-closed settings and static collection**

  Add an explicit production branch in `config/settings.py` that requires `DJANGO_SECRET_KEY` and `DJANGO_ALLOWED_HOSTS` when `DJANGO_DEBUG=0`, sets `STATIC_ROOT = BASE_DIR / 'staticfiles'`, and retains `STATIC_URL = '/static/'`. Add the actual `django-simpleui` version used by the project to `requirements.txt`.

  Keep `django.views.static.serve` only for local development. Production static delivery must be documented through `STATIC_ROOT` and the selected server/storage boundary; do not make Django `runserver` the production server.

  If the installed SimpleUI app removes `XFrameOptionsMiddleware` at runtime, either remove that mutation by replacing the app configuration or add an explicit response middleware after SimpleUI initialization. The final runtime middleware list must contain the protection.

- [ ] **Step 4: Verify production settings and static delivery**

  Run:

  ```powershell
  $env:DJANGO_DEBUG='0'
  $env:DJANGO_SECRET_KEY='a-very-long-test-secret-key-for-deploy-check-only-1234567890'
  $env:DJANGO_ALLOWED_HOSTS='example.com'
  .\.venv\Scripts\python.exe manage.py check --deploy
  .\.venv\Scripts\python.exe manage.py collectstatic --dry-run --noinput
  .\.venv\Scripts\python.exe manage.py test core.tests_production_config
  ```

  Expected: no deployment warnings, static collection succeeds, and production configuration tests pass.

### Task 3: Harden contact API and CMS publication permissions

**Files:**
- Modify: `core/views.py:30-43`
- Modify: `core/models.py:5-23, 33-44`
- Modify: `core/admin.py:23-79`
- Modify: `core/cms_api.py:27-55, 121-170`
- Modify: `core/migrations/0005_create_cms_groups.py` only if a new permission migration is required
- Create or modify: `core/tests_api_security.py`

**Interfaces:**
- `POST /api/contact-inquiries/` accepts a JSON object containing string `name`, `phone`, and `message`.
- Invalid JSON, wrong field types, missing required fields, overlong values, and invalid phone values return JSON `400`.
- Unauthorized publication edits return `403`; public GET endpoints retain existing success and filtering behavior.

- [ ] **Step 1: Add failing API and permission tests**

  Add tests for:

  ```python
  self.assertEqual(self.client.post(url, data='[]', content_type='application/json').status_code, 400)
  self.assertEqual(self.client.post(url, data=json.dumps({'name': ['x'], 'phone': None, 'message': 'm'}), content_type='application/json').status_code, 400)
  self.assertEqual(self.client.post(url, data=json.dumps({'name': 'x' * 1001, 'phone': '02785858233', 'message': 'm'}), content_type='application/json').status_code, 400)
  self.assertEqual(self.client.post(url, data=json.dumps({'name': 'x', 'phone': '02785858233', 'message': 'm'}), content_type='application/json').status_code, 200)
  ```

  Add an admin permission test proving an editor cannot change an unversioned public relation model directly.

- [ ] **Step 2: Run focused tests and confirm the red state**

  Run:

  ```powershell
  .\.venv\Scripts\python.exe manage.py test core.tests_api_security
  ```

  Expected: malformed payload tests fail or return the current incorrect 200/500 behavior.

- [ ] **Step 3: Implement validation at the request boundary**

  Parse JSON only after confirming the body is an object. Validate all three fields as strings, trim them, enforce explicit limits (`name <= 120`, `phone <= 40`, `message <= 4000`), and return a consistent payload such as `{'detail': '...'}` with HTTP 400. Catch JSON decode and Unicode errors. Call `full_clean()` before saving and add a simple per-IP rate limit or request-size guard at the application boundary.

  Restrict editor permissions for `CompanyProfile`, `CompanyHighlight`, `ProductTag`, `ProductFeature`, `ScenarioProduct`, and `CategoryProduct`, or route their edits through the parent draft/publish transaction. Add `prefetch_related` for CMS product relationships without changing the API schema.

- [ ] **Step 4: Verify API, permissions, and existing behavior**

  Run:

  ```powershell
  .\.venv\Scripts\python.exe manage.py test core.tests_api_security core.tests
  .\.venv\Scripts\python.exe manage.py check
  ```

  Expected: all API security tests and the existing 63-test backend suite pass; no public unpublished content leaks.

### Task 4: Establish the canonical content and resolve frontend test contracts

**Files:**
- Modify: `frontend/src/InternalPage.vue:160-176, 256-285`
- Modify: `frontend/src/data/siteContent.js` only if the canonical fallback is missing
- Modify: `frontend/src/components/task6-static.test.js`
- Modify: `frontend/src/components/theme-palette.test.js`
- Modify: `frontend/src/components/task3-static.test.js`
- Modify: `frontend/src/theme.css`

**Interfaces:**
- Contact email is always `1084697549@qq.com` when CMS content is absent.
- Contact page, footer, `/api/site-content/`, and static tests use the same canonical value.
- Theme tests assert the approved current palette, not obsolete legacy colors.

- [ ] **Step 1: Add failing canonical-content tests**

  Add assertions that `buildPageData('contact')` produces a contact method with `value === '1084697549@qq.com'` when the CMS email section and profile email are empty. Add a test that the contact static contract contains `1084697549@qq.com` and does not require `447635421@qq.com`.

- [ ] **Step 2: Run the focused tests to confirm the current failure**

  Run:

  ```powershell
  node --test frontend/src/components/task6-static.test.js frontend/src/components/theme-palette.test.js frontend/src/components/task3-static.test.js
  ```

  Expected: the old email assertion and current theme contract assertions fail.

- [ ] **Step 3: Implement canonical fallback and synchronize contracts**

  Set the contact base method fallback to `1084697549@qq.com`; preserve CMS precedence when the API supplies a non-empty email. Update the static and theme assertions to the approved current palette. Replace legacy hard-coded values only where they are part of the active theme contract; do not mechanically rewrite image data or unrelated gradients.

- [ ] **Step 4: Verify focused and full frontend tests**

  Run:

  ```powershell
  node --test frontend/src/components/task6-static.test.js frontend/src/components/theme-palette.test.js frontend/src/components/task3-static.test.js
  npm.cmd --prefix frontend run test
  ```

  Expected: the focused suites pass; the full suite retains only failures belonging to the responsive/animation task until Task 5 is complete.

### Task 5: Consolidate responsive accessibility and GSAP behavior

**Files:**
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/components/ProductSystem.vue`
- Modify: `frontend/src/components/ProductionEquipment.vue`
- Modify: `frontend/src/components/news/NewsCenter.vue`
- Modify: `frontend/src/components/MarketNetwork.vue`
- Modify: `frontend/src/components/mobile-site-redesign.test.js`
- Modify: `frontend/src/components/task1-responsive-shell.test.js`
- Create or modify: `frontend/src/components/responsive-accessibility.test.js`

**Interfaces:**
- Mobile controls have a 44px minimum hit area, including pagination buttons whose visual dot remains smaller.
- `aria-expanded` reflects the actual mobile submenu key.
- GSAP animations do not warn when a page variant lacks an optional target.
- Desktop layout above 900px remains unchanged.

- [ ] **Step 1: Add focused failing tests**

  Add source/static assertions for the 44px control rule, submenu `aria-expanded` binding, and guarded GSAP target selection. Add one browser-level or DOM-level regression for opening the mobile menu and checking `body.style.overflow === 'hidden'`.

- [ ] **Step 2: Run the focused tests and record the red state**

  Run:

  ```powershell
  node --test frontend/src/components/task1-responsive-shell.test.js frontend/src/components/mobile-site-redesign.test.js frontend/src/components/responsive-accessibility.test.js
  ```

  Expected: the current duplicate media-query, control-size, or accessibility assertions fail.

- [ ] **Step 3: Implement one final responsive layer per concern**

  Consolidate mobile header/nav/footer rules around one `max-width: 900px` contract and one safe-area/header token. Set interactive elements to `min-width: 44px; min-height: 44px`. Bind submenu state to the corresponding `openMobileMenuKey`, while keeping the hamburger state separate. In `MarketNetwork.vue` and other GSAP consumers, build target arrays from elements that exist or use `gsap.utils.toArray()` before animating.

- [ ] **Step 4: Verify responsive source contracts and browser behavior**

  Run:

  ```powershell
  node --test frontend/src/components/task1-responsive-shell.test.js frontend/src/components/mobile-site-redesign.test.js frontend/src/components/responsive-accessibility.test.js
  npm.cmd --prefix frontend run build
  ```

  Then inspect every route at 360px, 393px, 430px, 1280px, and 1440px. Expected: no document overflow, no console warnings, correct menu locking, and no desktop regression.

### Task 6: Reduce critical image cost and establish performance budgets

**Files:**
- Modify: `frontend/src/App.vue:157-166`
- Modify: `frontend/src/components/MarketNetwork.vue`
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/InternalPage.vue`
- Create or modify: `frontend/src/components/performance-contract.test.js`
- Add optimized assets under: `frontend/public/cable-assets/optimized/`

**Interfaces:**
- Only the active hero image is eager/high priority; non-active hero images are lazy or deferred.
- Images below the fold use lazy loading and explicit dimensions.
- The 15MB-class original map is not shipped to the browser when the optimized map is used.

- [ ] **Step 1: Add failing asset contract tests**

  Add tests that count hero image loading attributes, require dimensions or responsive sources for large content images, and assert the optimized map path is used without referencing the original 15MB asset.

- [ ] **Step 2: Run the asset tests to verify the failure**

  Run:

  ```powershell
  node --test frontend/src/components/performance-contract.test.js
  ```

  Expected: current hero and map source contracts fail.

- [ ] **Step 3: Implement minimal loading and asset changes**

  Keep the first visible hero image eager with `fetchpriority="high"`; set the other hero images to `loading="lazy"` or render only the active slide. Add `width` and `height` to stable image consumers. Convert the map and other large assets to WebP/AVIF where browser support and fallback are available, preserving the original source outside the published path.

- [ ] **Step 4: Verify bundle and browser performance contracts**

  Run:

  ```powershell
  node --test frontend/src/components/performance-contract.test.js
  npm.cmd --prefix frontend run build
  ```

  Record build artifact sizes and confirm the initial route does not request all hero assets.

### Task 7: Final release verification and handoff update

**Files:**
- Modify: `PROJECT_HANDOFF.md`
- Modify: `.superpowers/sdd/progress.md`
- Create: `scripts/check-release.ps1`
- Modify: `frontend/package.json` only if the final command needs a script alias

**Interfaces:**
- `scripts/check-release.ps1` stops on the first failing command and runs the complete release gate.
- Handoff documents current test counts, production prerequisites, canonical email, and browser matrix.

- [ ] **Step 1: Add a failing release smoke test**

  Add a PowerShell test fixture or documented command check proving the release script fails when any child command returns non-zero.

- [ ] **Step 2: Implement the release gate**

  `scripts/check-release.ps1` must run, in order:

  ```powershell
  npm.cmd --prefix frontend run test
  npm.cmd --prefix frontend run build
  .\.venv\Scripts\python.exe manage.py check
  .\.venv\Scripts\python.exe manage.py check --deploy
  .\.venv\Scripts\python.exe manage.py test
  .\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
  .\.venv\Scripts\python.exe manage.py collectstatic --noinput --dry-run
  ```

  Use `$ErrorActionPreference = 'Stop'` and propagate native process exit codes.

- [ ] **Step 3: Run the full gate and update documentation**

  Run:

  ```powershell
  .\scripts\check-release.ps1
  git diff --check
  git status --short
  ```

  Update the handoff only with current evidence. Do not claim a clean worktree while the user's pre-existing changes remain uncommitted.

- [ ] **Step 4: Perform final whole-branch review**

  Review the complete diff for scope leaks, security regressions, stale email values, missing tests, and desktop regressions. The final release decision is GO only when every gate above passes and the browser matrix has no overflow, console errors, or undersized interactive controls.
