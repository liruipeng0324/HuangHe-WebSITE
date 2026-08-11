# Impeccable Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` and execute each task with test-first red/green evidence.

**Goal:** Fix every deterministic P1/P2 finding approved under Option A while preserving the current brand assets, page copy, Django/Vue architecture, routes, and animations.

**Architecture:** Repair the shared shell first because its CSS affects all seven public routes. Then harden page semantics and runtime behavior in a disjoint component set. Finish with theming and performance changes, followed by an independent full-site QA pass.

**Tech Stack:** Django, Python, Vue 3, Vite, PrimeVue, GSAP, Node test runner.

## Global Constraints

- Do not replace images, factual copy, routes, API contracts, or the existing visual identity.
- Do not modify backend business logic; the approved findings are frontend-only.
- Preserve purposeful GSAP motion and provide intentional reduced-motion behavior.
- Add a failing regression test before each production fix and record red/green commands.
- Do not touch `.codegraph/`, `.git.stale-pointer.bak`, `demo-static.html`, `.superpowers/sdd/progress.md`, or untracked asset files.
- Do not commit or push from subagents. The primary agent owns integration and repository operations.
- Every task must leave the full Node test suite and Vite build passing.

---

### Task 1: Shared responsive shell and touch targets

**Files:**

- Modify: `frontend/src/style.css`
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/components/SiteFooter.vue`
- Modify: `frontend/src/components/InquiryDrawer.vue`
- Test: `frontend/src/components/task3-static.test.js`
- Test: `frontend/src/components/task7-static.test.js`
- Test: `frontend/src/components/site-header-submenu.test.js`

**Required behavior:**

- Footer columns remain inside the viewport at 1440, 768, 390, and 320 CSS pixels.
- Mobile footer reflows instead of relying on global `overflow-x: hidden` to hide content.
- Navigation switches to the mobile pattern before desktop links or the CTA overflow; 768 px must not use the overflowing desktop layout.
- Desktop Chinese navigation labels stay readable and the CTA height remains bounded.
- Mobile menu background contains all menu items and the trigger has a minimum 44×44 CSS-pixel hit area.
- Inquiry drawer inputs have a minimum 44 px interactive height on mobile.
- Current top-level page link exposes `aria-current="page"`.

**Verification:**

- Run the targeted Node tests and show the expected red failure before implementation.
- Run all `frontend/src/**/*.test.js` tests after implementation.
- Run `npm run build`.
- Report changed files and the exact red/green commands.

### Task 2: Semantic structure and runtime state

**Files:**

- Modify: `frontend/src/App.vue`
- Modify: `frontend/src/InternalPage.vue`
- Modify: `frontend/src/components/PageHero.vue`
- Modify: `frontend/src/components/ProductsHero.vue`
- Modify: `frontend/src/components/HonorsPage.vue`
- Test: `frontend/src/components/task6-static.test.js`
- Test: `frontend/src/components/task7-static.test.js`
- Test: `frontend/src/components/honors-page-static.test.js`
- Create only if needed: one focused static test under `frontend/src/components/`

**Required behavior:**

- Each public page has one page-level `h1`; section headings use the next logical level.
- `/news/` does not initialize GSAP against missing `.internal-image` or `.internal-hero` targets.
- Contact form submission states are announced: progress/success politely, errors assertively.
- Hidden Honors carousel slides are removed from the keyboard focus order and accessibility tree; the carousel exposes an appropriate role and state.
- ProductsHero layout transitions avoid casual layout-property animation while preserving the interaction.

**Verification:**

- Run targeted tests red then green.
- Run all Node tests and `npm run build`.
- Confirm the News route produces no missing-target GSAP warning.

### Task 3: Theme contract and measured performance cleanup

**Files:**

- Modify: `frontend/src/theme.css`
- Modify: `frontend/src/main.js`
- Modify: `frontend/vite.config.js`
- Modify: `frontend/src/components/ProductSystem.vue`
- Modify: `frontend/src/components/ProductionEquipment.vue`
- Test: `frontend/src/components/task5-static.test.js`
- Test: `frontend/src/components/task7-static.test.js`
- Create only if needed: one focused config/static test under `frontend/src/`

**Required behavior:**

- Define every currently referenced `--hh-blue-*` and `--hh-ink-*` token in the theme contract.
- Keep the site intentionally light-only by disabling PrimeVue automatic system-dark switching; do not add a new dark visual world.
- Replace confirmed layout-property transitions in owned component styles with transform/opacity or a non-animated state change.
- Split the production bundle only when a local build proves a useful reduction; do not hide the warning by raising the threshold.
- Preserve all component behavior and reduced-motion handling.

**Verification:**

- Run targeted tests red then green.
- Run all Node tests and `npm run build`; report before/after JS chunk sizes.
- Run the Impeccable detector on changed targets and classify remaining findings.

### Task 4: Full-site QA gate

**Scope:** Read-only verification after Tasks 1–3.

**Required checks:**

- Node tests, Vite build, Django check, and Django tests.
- Seven routes at 1440×900, 768×1024, and 390×844.
- Measure document/body `scrollWidth` versus `clientWidth`.
- Measure header trigger, CTA, drawer fields, and footer geometry.
- Check `/news/` console, Honors keyboard focus, heading counts, current-page announcement, and form live regions.
- Run the Impeccable detector once across changed targets and verify findings in context.

**Pass condition:** No P1 regression remains; targeted P2 findings are fixed or explicitly documented with reproducible evidence.
