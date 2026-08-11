# iPhone 15 Pro Mobile Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use test-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the existing site feel purpose-built at 393×852 without changing desktop behavior.

**Architecture:** Keep the existing Vue components and content. Add mobile-only behavior through the existing `max-width: 900px` / `max-width: 560px` layers, with the smallest necessary Vue state change for menu scroll locking; preserve every desktop rule and route.

**Tech Stack:** Vue 3, CSS, GSAP, Node static tests, Vite.

## Global Constraints

- Only behavior below 901px may change; 901px and wider must remain unchanged.
- Primary viewport is 393×852; also cover 320×568, 375×812, 430×932, and 852×393 landscape.
- No horizontal overflow in the page, hero carousel controls, navigation drawer, or footer.
- All touch targets are at least 44×44px; navigation rows are at least 48px high.
- Preserve existing routes, copy, images, carousel behavior, GSAP behavior, and reduced-motion handling.
- Do not add dependencies, edit backend files, edit content data, commit, or push.

---

### Task 1: Implement and verify the mobile-only responsive composition

**Files:**
- Modify: `frontend/index.html`
- Modify: `frontend/src/App.vue` only if required for mobile semantics or carousel labels
- Modify: `frontend/src/components/SiteHeader.vue` only for menu state/body-scroll cleanup
- Modify: `frontend/src/style.css`
- Test: extend `frontend/src/components/task1-responsive-shell.test.js` and/or add one focused mobile responsive test beside it

**Interfaces:**
- Consumes: existing `.site-header`, `.menu-button`, `.hero-stage`, `.hero-copy`, `.hero-entries`, `.hero-entry`, `.about-section`, `.market-network`, `.news-highlights`, and `.site-footer` classes.
- Produces: a mobile-only responsive contract; no new public component API.

- [ ] **Step 1: Write failing static tests**

Assert the source contains `viewport-fit=cover`, mobile safe-area handling, compact hero typography, a non-scrolling four-column hero control at phone width, natural-height mobile content sections, touch-target minimums, and no mobile `transform: scale(...)` workaround. Assert the new rules are scoped below 901px.

- [ ] **Step 2: Run the focused test and record RED**

Run:

```powershell
node --test frontend/src/components/task1-responsive-shell.test.js
```

Expected: at least one new assertion fails because the mobile contract is absent.

- [ ] **Step 3: Implement the minimal mobile redesign**

Use mobile media queries and safe-area values. At 393×852: compact the header; keep the menu button at least 44px; use `100svh` for the hero; keep the title between 34px and 40px; make `.hero-entries` a four-column non-scrolling control; hide only its secondary text on phones; remove forced full-height behavior from downstream mobile sections; reduce mobile paddings and media heights; compact the footer without hiding contact or inquiry actions. If menu body locking requires Vue, add cleanup in `onBeforeUnmount`.

- [ ] **Step 4: Run focused and full tests**

Run:

```powershell
node --test frontend/src/components/task1-responsive-shell.test.js
node --test frontend/src/components/*.test.js frontend/src/data/*.test.js
```

Expected: all tests pass with zero failures.

- [ ] **Step 5: Build and inspect**

Run:

```powershell
npm.cmd run build
```

from `frontend/`. Then inspect 393×852 and verify `scrollWidth === clientWidth`, all four hero tabs fit, touch targets meet the minimum, and desktop media rules were not edited.

- [ ] **Step 6: Report without committing**

List changed files, RED/GREEN evidence, test totals, build result, remaining concerns, and status `DONE`, `DONE_WITH_CONCERNS`, `NEEDS_CONTEXT`, or `BLOCKED`.
