# Homepage Screen Containers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the homepage present the About Us, Application Scenarios, Market Network, and News & Events modules as distinct viewport-scale screens with visible containers, while keeping the approved order and responsive content readable.

**Architecture:** Keep the existing component order in `App.vue` (About Us before `ProductsHero`/ApplicationScenarios) and implement the screen contract in the shared homepage stylesheet. Use visible framed layers on the existing section roots and the existing ApplicationScenarios/MarketNetwork shells so no backend or CMS contract changes are required.

**Tech Stack:** Vue 3, Vite, CSS, Node.js built-in test runner, Django static asset pipeline.

## Global Constraints

- Scope is homepage presentation only; do not alter `/about/`, `/products/`, `/market/`, or backend APIs.
- Preserve the existing component order: hero, `BrandStats`, `ProductsHero`/ApplicationScenarios, `MarketNetwork`, `NewsHighlights`.
- Desktop homepage content screens must use `100dvh`; narrower layouts must use viewport-aware minimum heights without clipping text or causing horizontal overflow.
- Containers must be visually observable through border, radius, spacing, and surface contrast; a background image alone is not sufficient.
- Preserve existing local image paths and Django static serving.
- Run the focused test RED before production CSS edits, then GREEN, full tests, build, and static checks.

---

### Task 1: Lock the homepage order and screen/container contract

**Files:**
- Modify: `frontend/src/components/homepage-visual-refinement-static.test.js`
- Inspect: `frontend/src/App.vue`
- Inspect: `frontend/src/components/ApplicationScenarios.vue`

**Interfaces:**
- Consumes the existing homepage DOM order and section classes.
- Produces static regression coverage for the approved sequence and the viewport/container CSS selectors used by later tasks.

- [ ] **Step 1: Write the failing tests**

Add tests that read `App.vue` and assert `BrandStats` occurs before `ProductsHero`, `ProductsHero` before `MarketNetwork`, and `MarketNetwork` before `NewsHighlights`. Add a separate test that requires the four homepage section selectors to declare `100dvh`/`100svh` screen sizing and requires visible container-frame selectors for the light sections plus the Application Scenarios shell.

- [ ] **Step 2: Run the focused tests to verify RED**

Run from `E:\Codex-Space\Web-Building-D\frontend`:

```powershell
node --test src/components/homepage-visual-refinement-static.test.js
```

Expected: the new screen/container contract fails because the current final homepage overrides restore `min-height: auto` for the homepage sections and do not provide the new common frame contract.

- [ ] **Step 3: Keep the existing approved order unchanged**

Do not reorder `App.vue` if the source inspection confirms the requested About Us → Application Scenarios sequence already exists. The test should lock the existing correct order instead of introducing a redundant template change.

- [ ] **Step 4: Re-run the focused tests after the test-only change**

Confirm the failure is limited to the missing screen/container CSS contract, not a selector typo or an incorrect order assertion.

### Task 2: Implement one-screen sections and visible containers

**Files:**
- Modify: `frontend/src/style.css` in the final homepage visual refinement area.

**Interfaces:**
- Consumes the existing `.about-section`, `.application-scenarios--home`, `.market-network`, and `.news-highlights` roots.
- Produces a shared homepage screen contract: desktop viewport height, responsive minimum height, visible inset frames, and no API/data changes.

- [ ] **Step 1: Add the desktop screen contract**

Add a final desktop rule equivalent to:

```css
@media (min-width: 901px) {
  .home-main > .about-section,
  .home-main > .application-scenarios--home,
  .home-main > .market-network,
  .home-main > .news-highlights {
    min-height: 100dvh;
    height: 100dvh;
    box-sizing: border-box;
  }
}
```

This final rule must come after older natural-height overrides so the approved one-screen requirement wins deterministically.

- [ ] **Step 2: Add visible frames to the light homepage sections**

Make the About Us, Market Network, and News & Events roots positioned and isolated, then add a shared inset pseudo-element with a visible border, radius, translucent surface, and shadow. Keep the content above the frame and keep pointer events disabled on the decorative layer.

- [ ] **Step 3: Make the Application Scenarios shell visibly framed**

Keep the existing full-bleed image layers, but add an inset margin, border, radius, and clipped surface to `.home-main > .application-scenarios--home .application-scenarios-shell`. Override its existing `min-height: 100dvh` inside the homepage so the shell fits inside the root screen rather than increasing the document by another viewport.

- [ ] **Step 4: Add the responsive screen contract**

At `max-width: 900px`, use `100svh`/`100dvh` minimum sizing, smaller frame insets, and compact internal media heights. Keep the sections allowed to grow if their real content cannot fit, rather than hiding copy or creating horizontal overflow.

- [ ] **Step 5: Run the focused tests to verify GREEN**

Run:

```powershell
node --test src/components/homepage-visual-refinement-static.test.js
```

Expected: all homepage visual refinement tests pass, including order and one-screen/container coverage.

### Task 3: Validate responsive content fit and preserve existing integrations

**Files:**
- Modify: `frontend/src/components/homepage-visual-refinement-static.test.js` only if a concrete responsive regression assertion is missing.
- Inspect: `frontend/src/App.vue`, `frontend/src/components/BrandStats.vue`, `frontend/src/components/ApplicationScenarios.vue`, `frontend/src/components/MarketNetwork.vue`, `frontend/src/components/NewsHighlights.vue`.

**Interfaces:**
- Consumes the unchanged Vue component contracts and local assets.
- Produces regression evidence that the visual change does not reorder components, remove CMS-backed news loading, or alter backend/static asset paths.

- [ ] **Step 1: Run the focused about/application/news tests**

```powershell
node --test src/components/about-page-static.test.js src/components/application-scenarios-immersive.test.js src/components/screen5-news-static.test.js
```

Expected: all focused suites pass.

- [ ] **Step 2: Run the full frontend test suite**

```powershell
npm run test
```

Expected: zero failed tests.

- [ ] **Step 3: Build the production bundle**

```powershell
cmd /c npm.cmd run build
```

Expected: Vite exits with code 0 and emits the production bundle under `frontend/dist`.

- [ ] **Step 4: Verify the existing generated assets remain in the static pipeline**

Check that `frontend/public/cable-assets/about-background-v1.png`, `market-network-background-v2.png`, and `news-events-background-v1.png` still exist and that the homepage background URL returns HTTP 200 through the local Django static route.

### Task 4: Final quality checks

**Files:**
- Inspect: `frontend/src/style.css`
- Inspect: `frontend/src/components/homepage-visual-refinement-static.test.js`

- [ ] **Step 1: Run the stylesheet diff check**

```powershell
git diff --check
```

Expected: no whitespace errors. Existing line-ending warnings from the dirty worktree may remain and should be reported separately.

- [ ] **Step 2: Run the Impeccable detector once on the touched UI files**

```powershell
node C:\Users\Administrator\.codex\skills\impeccable\scripts\detect.mjs frontend/src/style.css frontend/src/components/homepage-visual-refinement-static.test.js
```

Record any findings and distinguish pre-existing findings from new ones.

- [ ] **Step 3: Report acceptance evidence**

Report the exact test count, build result, static HTTP result, touched files, and whether live browser screenshots were available. Do not claim visual browser acceptance without a fresh browser run at desktop and narrow viewport widths.
