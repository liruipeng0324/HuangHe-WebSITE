# Mobile Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a phone-first layout for all seven public routes without changing the existing desktop presentation.

**Architecture:** Preserve the current Vue component tree and add one authoritative mobile layout layer at `max-width: 900px`. Gate the existing wheel-based screen navigation to desktop media only so phones use native document scrolling. Reuse all current content, assets, routes, lightboxes, and backend APIs.

**Tech Stack:** Vue 3, Vite, CSS, GSAP, Node test runner, Django-served Vite bundle

## Global Constraints

- Mobile breakpoint is `max-width: 900px`.
- Validate at 360px, 393px, and 430px.
- Do not alter desktop layout behavior above 900px.
- Do not add dependencies or modify backend/API code.
- Do not copy assets or copy from `fe-cable.com`.
- Mobile uses native vertical scroll and no mandatory scroll snap.

---

### Task 1: Mobile scroll behavior

**Files:**
- Modify: `frontend/src/App.vue`
- Test: `frontend/src/components/mobile-site-redesign.test.js`

**Interfaces:**
- Consumes: existing `handleHomeWheel`, `handleBranchWheel`, and lifecycle hooks.
- Produces: `desktopScrollMedia` and `usesDesktopScreenScroll()` used when registering wheel listeners and scroll-lock classes.

- [ ] **Step 1: Write the failing behavior test**

Assert that `App.vue` queries `(min-width: 901px)`, wraps both wheel listener registrations in that condition, and leaves anchor restoration available on every viewport.

- [ ] **Step 2: Verify RED**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: FAIL because wheel listeners are currently registered on phones.

- [ ] **Step 3: Implement the viewport gate**

Create `const desktopScrollMedia = window.matchMedia('(min-width: 901px)')` and `const usesDesktopScreenScroll = () => desktopScrollMedia.matches`. Register scroll-lock classes and wheel listeners only when it returns true. Keep home animation and auto-slide initialization independent from the gate.

- [ ] **Step 4: Verify GREEN**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: PASS.

### Task 2: Shared mobile shell and home

**Files:**
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/mobile-site-redesign.test.js`

**Interfaces:**
- Consumes: `.site-header`, `.hero-stage`, `.hero-entries`, `.brand-stats`, `.products-hero`, `.market-network`, `.news-highlights`, `.site-footer`.
- Produces: one final `@media (max-width: 900px)` mobile redesign layer.

- [ ] **Step 1: Add failing CSS assertions**

Assert safe-area header sizing, native scrolling, 20px page gutters, an 82svh home hero, a two-column hero selector, natural-height home sections, and no horizontal rail scrolling.

- [ ] **Step 2: Verify RED**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: FAIL on the missing redesign layer.

- [ ] **Step 3: Add the mobile shell and home rules**

Append the scoped mobile layer using existing classes. Set section heights to `auto`, normalize grids to one or two columns, preserve 44px controls, and retain short transform/opacity transitions.

- [ ] **Step 4: Verify GREEN**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: PASS.

### Task 3: About and remaining internal pages

**Files:**
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/mobile-site-redesign.test.js`

**Interfaces:**
- Consumes: current About, Products, Market, News, Honors, Contact component class names.
- Produces: vertical mobile timeline and organization layouts, two-column media galleries, stacked product/market/news/contact layouts, and natural-height internal sections.

- [ ] **Step 1: Add failing route-specific CSS assertions**

Assert rules for `.history-flow`, `.organization-chart`, `.equipment-grid`, `.product-system`, `.application-scenarios-grid`, `.market-network-layout`, `.news-archive-card`, `.honors-gallery-grid`, `.contact-methods-grid`, and `.contact-message-layout`.

- [ ] **Step 2: Verify RED**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: FAIL for missing route-specific mobile rules.

- [ ] **Step 3: Implement route-specific mobile composition**

Use natural block flow, one-column text layouts, two-column image grids where appropriate, viewport-contained maps, and full-width form actions. Disable horizontal snap/overflow on timeline, organization, product, and equipment containers.

- [ ] **Step 4: Verify GREEN**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: PASS.

### Task 4: Full verification

**Files:**
- Verify only; fix only files listed above if a regression is found.

**Interfaces:**
- Consumes: completed mobile redesign.
- Produces: test, build, and browser evidence for all routes.

- [ ] **Step 1: Run the full frontend tests**

Run: `node --test src/**/*.test.js`

Expected: all tests PASS.

- [ ] **Step 2: Build production assets**

Run: `npm run build`

Expected: exit code 0.

- [ ] **Step 3: Browser regression**

At 360x800, 393x852, and 430x932, verify `/`, `/about/`, `/products/`, `/market/`, `/news/`, `/honors/`, and `/contact/`: document width equals viewport width, navigation opens and closes, the page scrolls naturally, and all key sections remain readable.

- [ ] **Step 4: Desktop guard**

At 1440x900, compare the header and first screen on `/` and `/about/` to confirm the mobile layer does not apply.

