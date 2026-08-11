# About Mobile Information Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved option B mobile information architecture for `/about/` without changing desktop behavior or source data.

**Architecture:** Keep existing Vue components as the data and desktop-rendering authority. Add explicit mobile semantic branches and disclosure state inside the owning components, then consolidate the authoritative `<=900px` rules instead of stacking another conflicting override. Shared header accordion behavior is a separate task because it affects every route.

**Tech Stack:** Vue 3, Vite, scoped CSS plus `frontend/src/style.css`, GSAP utilities already in the project, Node built-in test runner.

## Global Constraints

- Changes apply at `<=900px`; `>=901px` behavior and composition remain unchanged.
- Preserve route slugs, anchor IDs, logo, industrial-blue palette, all supplied factual copy, data order, images, and API contracts.
- Do not modify backend, API, data files, unrelated pages, global Codex configuration, or generated `frontend/dist` sources.
- Interactive targets are at least 44 by 44px; hidden mobile content and controls are absent from the focus order.
- Support direct hash navigation, keyboard use, Escape, focus return, safe areas, and `prefers-reduced-motion: reduce`.
- Follow TDD: add an assertion, run it and record the expected failure, then implement and rerun the focused suite.
- The checkout already contains user changes. Do not revert, reset, commit, or rewrite unrelated work.

---

### Task 1: About page navigation, profile disclosure, timeline, and organization

**Files:**
- Modify: `frontend/src/components/AboutPage.vue`
- Modify: `frontend/src/components/CompanyTimeline.vue`
- Modify: `frontend/src/components/OrganizationChart.vue`
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/mobile-site-redesign.test.js`
- Test: `frontend/src/components/about-diagram-fit.test.js`

**Interfaces:**
- Produces: `aboutSections`, `activeSectionId`, `profileExpanded`, `openTimelineIndex`, and a mobile semantic organization branch while preserving the existing desktop diagram.
- Consumes: existing anchors and `organizationData` without changing their values.

- [ ] Add failing static assertions for the six-link sticky section index, `aria-current`, profile disclosure labels, single-open timeline state, unique timeline panel IDs, and a semantic mobile organization list.
- [ ] Run `node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/about-diagram-fit.test.js` and record failures caused by the missing option B controls.
- [ ] Implement the mobile section index with IntersectionObserver, same-page hash updates, fixed-header offset, and cleanup on unmount.
- [ ] Implement profile disclosure so paragraph one is always present and paragraphs two through four are controlled by `aria-expanded` and `aria-controls`; keep all paragraphs visible on desktop.
- [ ] Implement the timeline accordion API `openTimelineIndex` and `toggleTimeline(index)`; keep year/title visible and one details panel open at a time on mobile while retaining the desktop timeline.
- [ ] Render a nested mobile organization hierarchy from the existing organization data and disable desktop measurement work on mobile where it is not needed.
- [ ] Consolidate the authoritative mobile styles for these surfaces; remove contradictory mobile rules only where they target the same components.
- [ ] Rerun the focused tests and confirm all pass.

### Task 2: Capacity density and progressive equipment rendering

**Files:**
- Modify: `frontend/src/components/ProductionCapacity.vue`
- Modify: `frontend/src/components/ProductionEquipment.vue`
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/mobile-site-redesign.test.js`
- Test: `frontend/src/components/equipment-lightbox.test.js`

**Interfaces:**
- Produces: `isMobile`, `mobileVisibleCount`, `visibleMobileItems`, and `showMoreMobileItems()` scoped independently to each `ProductionEquipment` instance.
- Preserves: desktop `equipmentPages`, `currentPage`, lightbox item navigation, and semantic capacity table data.

- [ ] Add failing assertions that capacity rows have the compact two-level mobile layout, the mobile equipment DOM is driven by a six-item slice, the remaining count is announced, and hidden pages do not remain `aria-hidden` while visibly laid out.
- [ ] Run `node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/equipment-lightbox.test.js` and record the expected failures.
- [ ] Recompose capacity rows at `<=900px` without changing the table markup, data order, or desktop presentation.
- [ ] Add a reactive mobile media-query state and render only `visibleMobileItems` on mobile, six initially and six more per activation; render the unchanged paginated track on desktop.
- [ ] Keep the lightbox index mapped to the complete item array and add focus containment without breaking Escape, swipe, arrows, or trigger focus return.
- [ ] Size mobile disclosure and lightbox controls to at least 44px and remove hidden mobile pager controls from focus.
- [ ] Rerun focused tests and confirm all pass.

### Task 3: Shared mobile navigation accordion

**Files:**
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/site-header-submenu.test.js`
- Test: `frontend/src/components/mobile-site-redesign.test.js`

**Interfaces:**
- Produces: `openMobileMenuKey`, `toggleMobileSubmenu(key)`, `closeMobileMenu({ restoreFocus })`, and dynamic trigger labels.
- Consumes: the existing shared navigation data and active-path information without changing labels or destinations.

- [ ] Add failing assertions for one-open-at-a-time submenu state, separate parent links and submenu toggles, dynamic `打开主菜单/关闭主菜单` labels, Escape closing, and focus restoration.
- [ ] Run `node --test frontend/src/components/site-header-submenu.test.js frontend/src/components/mobile-site-redesign.test.js` and record the expected failures.
- [ ] Implement About-as-default accordion state on `/about/`, independent `aria-expanded` values, and one-open-at-a-time behavior on mobile.
- [ ] Implement Escape close, trigger focus return, scroll-lock restoration, and a focus-contained drawer while leaving desktop hover/focus mega menus unchanged.
- [ ] Consolidate mobile header CSS so collapsed submenus are not displayed or focusable and all rows meet the touch-target minimum.
- [ ] Rerun focused tests and confirm all pass.

### Task 4: Integrated verification

**Files:**
- Verify only: all files changed by Tasks 1 through 3.

**Interfaces:**
- Consumes: completed component behaviors from Tasks 1 through 3.
- Produces: fresh automated and browser evidence for the final handoff.

- [ ] Run `node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/about-diagram-fit.test.js frontend/src/components/equipment-lightbox.test.js frontend/src/components/site-header-submenu.test.js`.
- [ ] Run `npm.cmd --prefix frontend run build`.
- [ ] Run `node C:\Users\Administrator\.codex\skills\impeccable\scripts\detect.mjs --json frontend/src/components/AboutPage.vue frontend/src/components/CompanyTimeline.vue frontend/src/components/OrganizationChart.vue frontend/src/components/ProductionCapacity.vue frontend/src/components/ProductionEquipment.vue frontend/src/components/SiteHeader.vue frontend/src/style.css`.
- [ ] Browser-check `/about/` at 360x800, 390x844, 430x932, and 1280x720 for overflow, anchor offsets, disclosure behavior, menu behavior, lightbox focus, and desktop preservation.
- [ ] Check browser console errors and record any residual risk that cannot be verified without physical iOS and Android devices.

