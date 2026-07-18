# Task 5 Review

Reviewed on July 17, 2026.

## Overall conclusion

Task 5 is only partially acceptable.

The required product/scenario modules are present, read from `siteContent.js`, use real library components, the five-scenario responsive layout is implemented, local product assets exist, and both requested verification commands pass. However, the touched content introduces widespread Chinese mojibake in the new product/scenario data and several touched UI strings, which directly violates “不要破坏 Task 2 中文内容”.

## Verification performed

- `node --test frontend/src/components/task5-static.test.js`
  - Passed: 4/4
- `npm.cmd --prefix frontend run build`
  - Passed on July 17, 2026
  - Warning: main JS chunk `dist/assets/index-Pk5srN_-.js` is 1,681.69 kB after build

## Spec compliance

### Pass

- Uses real components from at least two libraries in `ProductSystem.vue`:
  - PrimeVue `Button`, `Card`, `DataView` at [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:3)
  - Naive UI `NSelect` at [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:6)
  - Element Plus tabs in template at [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:71)
- Product and scenario data are read from `siteContent.js` rather than duplicated in the component templates:
  - `ProductSystem.vue` imports `applicationScenarios` and `productCatalog` from [frontend/src/data/siteContent.js](E:/Codex-Space/Web-Building/frontend/src/data/siteContent.js:3)
  - `ApplicationScenarios.vue` imports `applicationScenarios` from [frontend/src/data/siteContent.js](E:/Codex-Space/Web-Building/frontend/src/data/siteContent.js:87)
- Five-scenario layout and responsive rules are implemented:
  - Desktop 5-column grid at [frontend/src/style.css](E:/Codex-Space/Web-Building/frontend/src/style.css:603)
  - Tablet 2-column grid at [frontend/src/style.css](E:/Codex-Space/Web-Building/frontend/src/style.css:1414)
  - Mobile 1-column grid at [frontend/src/style.css](E:/Codex-Space/Web-Building/frontend/src/style.css:1541)
  - Hover behavior only changes background, border, and slight translate at [frontend/src/style.css](E:/Codex-Space/Web-Building/frontend/src/style.css:634)
- Product images use local assets from data paths under `/cable-assets/` in [frontend/src/data/siteContent.js](E:/Codex-Space/Web-Building/frontend/src/data/siteContent.js:1), and the referenced files exist in `frontend/public/cable-assets/`.
- Stable navigation keys appear preserved in [frontend/src/data/siteContent.js](E:/Codex-Space/Web-Building/frontend/src/data/siteContent.js:140).

### Findings

#### Critical

1. Task 2 Chinese content is corrupted in touched files.

   Evidence:

   - Product/scenario labels and descriptions in [frontend/src/data/siteContent.js](E:/Codex-Space/Web-Building/frontend/src/data/siteContent.js:6) through [frontend/src/data/siteContent.js](E:/Codex-Space/Web-Building/frontend/src/data/siteContent.js:172) contain mojibake such as `鐢靛姏鐢电紗`, `杈撻厤鐢靛伐绋?`, `棣栭〉`.
   - New product-system UI copy is also corrupted in [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:36) and [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:59).
   - New scenario-section UI copy is corrupted in [frontend/src/components/ApplicationScenarios.vue](E:/Codex-Space/Web-Building/frontend/src/components/ApplicationScenarios.vue:15).
   - Homepage statistics and hero/support copy added in the touched `App.vue` are partly corrupted in [frontend/src/App.vue](E:/Codex-Space/Web-Building/frontend/src/App.vue:19) through [frontend/src/App.vue](E:/Codex-Space/Web-Building/frontend/src/App.vue:127).

   Impact:

   - This is user-visible copy damage, not a cosmetic code-style issue.
   - It directly fails the “不要破坏 Task 2 中文内容” requirement.

#### Important

1. `ProductSystem.vue` mixes three UI ecosystems in one feature (`PrimeVue` + `Naive UI` + `Element Plus`), which increases coupling and likely contributes to the large production bundle warning.

   Evidence:

   - Imports and usage are split across [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:3), [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:6), and [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:71).
   - Production build warning reports a 1.68 MB JS chunk.

   Impact:

   - This does not break the spec, but it weakens maintainability, theming consistency, and performance headroom.

#### Minor

1. The new static test checks the main structural requirements, but it does not guard against Chinese text corruption, so the most serious regression still passes automated verification.

   Evidence:

   - Current assertions in [frontend/src/components/task5-static.test.js](E:/Codex-Space/Web-Building/frontend/src/components/task5-static.test.js:15) through [frontend/src/components/task5-static.test.js](E:/Codex-Space/Web-Building/frontend/src/components/task5-static.test.js:48) verify imports, data shape, local asset paths, and breakpoints only.

## Code quality

### Good

- Data-driven filtering is implemented cleanly with computed state in [frontend/src/components/ProductSystem.vue](E:/Codex-Space/Web-Building/frontend/src/components/ProductSystem.vue:43).
- Scenario navigation behavior is consistent between homepage links and products-page selection in [frontend/src/components/ApplicationScenarios.vue](E:/Codex-Space/Web-Building/frontend/src/components/ApplicationScenarios.vue:42).
- CSS layout rules are explicit and easy to audit for desktop/tablet/mobile behavior in [frontend/src/style.css](E:/Codex-Space/Web-Building/frontend/src/style.css:603) and later media queries.

### Weaknesses

- The copy corruption issue dominates code quality because it makes otherwise-structured components unusable in production.
- UI-library sprawl inside one component is avoidable and raises the maintenance cost of a relatively small feature.

## Final judgment

- Critical: 1
- Important: 1
- Minor: 1

Result: request changes before accepting Task 5.
