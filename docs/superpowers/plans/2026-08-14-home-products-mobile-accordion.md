# Home Products Mobile Accordion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adapt the homepage application scenarios and product center, plus the `/products/` catalog, for 360-430px mobile screens.

**Architecture:** Keep the existing CMS-backed application and product collections as the only content source. Add mobile-only interaction state to `ApplicationScenarios.vue`, restore a CMS-backed `HomeProductGrid.vue` on the homepage, and constrain all responsive changes to `max-width: 900px`.

**Tech Stack:** Vue 3 Composition API, scoped CSS, existing GSAP utilities, Node test runner, Vite.

## Global Constraints

- Preserve all desktop behavior at `min-width: 901px`.
- Preserve current Django/CMS API contracts.
- Validate 360px, 393px, and 430px layouts.
- Use transform/opacity for motion and support reduced motion.
- Preserve unrelated dirty-worktree changes.

---

### Task 1: Mobile application-scenario accordion

**Files:**
- Modify: `frontend/src/components/ApplicationScenarios.vue`
- Test: `frontend/src/components/application-scenarios-immersive.test.js`

**Interfaces:**
- Consumes: `siteContent.content.applicationScenarios` through `adaptApplicationScenario()`.
- Produces: one expanded mobile scenario, explicit product link, and desktop-compatible hover behavior.

- [ ] Add failing assertions for mobile accordion classes, `aria-expanded`, explicit CTA, and `max-width: 900px` sizing.
- [ ] Run `node --test src/components/application-scenarios-immersive.test.js` and confirm the new assertions fail.
- [ ] Add mobile selection behavior without changing desktop pointer/focus behavior.
- [ ] Implement the horizontally scrollable expanded/collapsed panel CSS and reduced-motion fallback.
- [ ] Re-run the focused test and confirm it passes.

### Task 2: CMS-backed homepage product center

**Files:**
- Modify: `frontend/src/components/HomeProductGrid.vue`
- Modify: `frontend/src/App.vue`
- Test: `frontend/src/components/home-product-entry-static.test.js`

**Interfaces:**
- Consumes: `useSiteContent().content.productCatalog`.
- Produces: `HomeProductGrid` mounted after `ProductsHero`, two-column mobile cards, empty state, and `/products/#product-system` CTA.

- [ ] Add failing assertions for CMS data, homepage mounting, product links, empty state, and mobile two-column CSS.
- [ ] Run the focused test and confirm failure.
- [ ] Replace the hardcoded product tuples with a computed CMS-backed collection and safe field adapters.
- [ ] Mount `HomeProductGrid` in `App.vue` after the application scenarios section.
- [ ] Add responsive card styles and re-run the focused test.

### Task 3: `/products/` mobile product catalog

**Files:**
- Modify: `frontend/src/components/ProductSystem.vue`
- Test: `frontend/src/components/cms-product-content.test.js`

**Interfaces:**
- Consumes: existing scenario, category, and product computed collections.
- Produces: horizontal mobile navigation, single-column product cards, and 44px pagination/inquiry controls.

- [ ] Add failing assertions for mobile scroll navigation, single-column cards, and touch target sizes.
- [ ] Run the focused test and confirm failure.
- [ ] Add scoped mobile CSS without changing the desktop rules.
- [ ] Re-run the focused test and confirm it passes.

### Task 4: Integrated verification

**Files:**
- Verify: all modified frontend source and tests.

- [ ] Run the three focused Node test files.
- [ ] Run `npm.cmd run build` from `frontend`.
- [ ] Run the Impeccable detector on the three changed Vue components.
- [ ] Run `git diff --check` and review the scoped diff.
- [ ] Inspect 360px, 393px, and 430px in the local browser when the browser control surface is available.
