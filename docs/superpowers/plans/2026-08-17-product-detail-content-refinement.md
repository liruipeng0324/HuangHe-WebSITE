# Product Detail Content Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Present the extracted DOCX product information in a more complete, grouped, and readable right-side product detail drawer without inventing technical data.

**Architecture:** Keep `siteContent.js` as the source-faithful data layer and add only the missing mineral-cable product-category field. Keep `ProductDetailDrawer.vue` responsible for grouping, compacting, and styling the existing detail fields. Preserve CMS precedence and local fallback behavior in `cmsContent.js`.

**Tech Stack:** Vue 3 `<script setup>`, scoped CSS, existing Node test runner, Vite. No new dependency.

## Global Constraints

- Modify only the product detail presentation/data contract and its focused test.
- Preserve the existing right-side drawer, overlay, close behavior, body scroll lock, focus restoration, and mobile breakpoint.
- Render only values present in the extracted DOCX content or existing verified product data; do not invent technical parameters.
- Keep the original DOCX and all previous rollback snapshots untouched.
- Do not modify backend/API contracts or unrelated product-card/mobile layout rules.
- Use compact chips only for standards, models, core options, and product categories; keep temperatures, applications, and technical notes as readable text lists.
- Keep the drawer desktop-first, reduce the image height, strengthen label contrast, and preserve near-full-width mobile behavior.

---

### Task 1: Regression contract for source-faithful grouped details

**Files:**
- Modify: `frontend/src/components/product-detail-drawer.test.js`
- Modify: `frontend/src/data/siteContent.js`
- Review: `docs/extractions/网站修改--2025-8-8-产品内容.md`

- [ ] **Step 1: Add failing assertions** for the mineral-cable `productCategories` field and the drawer's grouped/chip presentation hooks.
- [ ] **Step 2: Run the focused drawer test** and confirm it fails because the new data and presentation hooks do not exist.
- [ ] **Step 3: Add only the extracted mineral-cable categories** to the matching `mineral-insulated-cable.detail` object.
- [ ] **Step 4: Re-run the focused test** and confirm the data assertions pass while presentation assertions remain red until Task 2.

### Task 2: Group and compact the drawer content

**Files:**
- Modify: `frontend/src/components/ProductDetailDrawer.vue`

- [ ] **Step 1: Add a `productCategories` detail field and a `detailGroups` computed collection** with these groups and field order:
  - `标准与基本参数`: `standards`, `ratedVoltage`, `conductorRange`, `coreOptions`, `bendingRadius`
  - `型号与产品类别`: `models`, `productCategories`
  - `运行与应用`: `operatingTemperature`, `application`
  - `技术备注`: `notes`
- [ ] **Step 2: Render each non-empty group as its own labelled data block** while preserving the existing empty-state and legacy product-information section.
- [ ] **Step 3: Mark only standards, models, core options, and product categories as compact chip lists**; keep temperature and note lists in the existing readable bullet format.
- [ ] **Step 4: Reduce the media height, increase field-label contrast, tighten row spacing, and preserve the existing desktop/mobile width rules.
- [ ] **Step 5: Re-run the focused drawer test** and confirm all assertions pass.

### Task 3: Verification and visual review

**Files:**
- Review: `frontend/src/components/ProductDetailDrawer.vue`
- Review: `frontend/src/data/siteContent.js`
- Review: `frontend/src/components/product-detail-drawer.test.js`
- Review: `docs/superpowers/rollbacks/2026-08-17-product-detail-content-prechange/ROLLBACK.md`

- [ ] Run `npm run test:focused -- src/components/product-detail-drawer.test.js`.
- [ ] Run `npm run test:focused -- src/data/cmsContent.test.js`.
- [ ] Run `npm run build`.
- [ ] Inspect `/products/` at desktop and mobile sizes, including the low-voltage long model list and mineral-cable product categories.
- [ ] Verify no horizontal overflow, no browser console errors, and unchanged close/escape/overlay behavior.
- [ ] Run `git diff --check` and report focused green evidence separately from pre-existing full-suite failures.
