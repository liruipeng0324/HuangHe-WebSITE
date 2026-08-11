# Testing Equipment Images Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add all nine supplied testing-equipment photographs to the existing About page equipment carousel.

**Architecture:** Keep the shared `ProductionEquipment.vue` presentation unchanged. Extend only the testing-equipment data source and add optimized static WebP assets, with a focused contract test covering mapping, decoding, dimensions, compression, alt text, and lazy loading.

**Tech Stack:** Vue 3, Node test runner, Pillow, Vite.

## Global Constraints

- Do not modify source photographs.
- Do not redesign or duplicate the shared equipment component.
- Preserve all unrelated working-tree changes.
- Do not commit or push.

---

### Task 1: Add testing equipment image assets and data

**Files:**
- Modify: `frontend/src/data/testingEquipmentData.js`
- Create: `frontend/src/data/testing-equipment-images.test.js`
- Create: `frontend/public/cable-assets/testing-equipment/*.webp`

**Interfaces:**
- Consumes: the nine source files in `电缆素材照片/检测设备图片/` and the existing `items` prop of `ProductionEquipment.vue`.
- Produces: nine data entries whose `image` values are `/cable-assets/testing-equipment/<id>.webp`.

- [ ] **Step 1: Write the failing contract test**

Assert the exact nine IDs/titles, unique WebP paths, source and target existence, decodable WebP format, maximum dimension of 1600px, optimized total below 60% of source total, and the existing title-alt/lazy-loading contract.

- [ ] **Step 2: Verify RED**

Run `node --test src/data/testing-equipment-images.test.js`; expect failure because the ninth entry and WebP files do not yet exist.

- [ ] **Step 3: Generate optimized assets and update data**

Use Pillow with EXIF transpose, longest edge 1600px, WebP quality 84 and method 6. Map the eight existing equipment names to matching source files and add `aging-test-chamber` / `T-09` / `老化试验箱`.

- [ ] **Step 4: Verify GREEN and regressions**

Run `node --test src/data/testing-equipment-images.test.js`, `node --test "src/**/*.test.js"`, `npm.cmd run build`, and `git diff --check`; expect all to pass.
