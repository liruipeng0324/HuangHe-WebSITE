# Task 1: Source-faithful grouped-detail regression contract

Read this brief first. You are editing the shared working tree; preserve all unrelated existing changes and do not reset, clean, or commit.

## Goal

Prepare the regression contract and data needed for the product detail drawer content refinement.

## Allowed files

- `frontend/src/components/product-detail-drawer.test.js`
- `frontend/src/data/siteContent.js`

Do not modify `ProductDetailDrawer.vue`, `ProductSystem.vue`, `cmsContent.js`, CSS outside the test file, backend files, or unrelated tests.

## Requirements

1. Add failing static assertions to `product-detail-drawer.test.js` for:
   - the drawer source exposing grouped detail rendering (`detailGroups` and `product-detail-drawer-data-group`);
   - compact list rendering (`product-detail-drawer-chip-list`);
   - the extracted product-category field (`productCategories`) in the data contract.
2. Run `npm run test:focused -- src/components/product-detail-drawer.test.js` and record the expected RED result before changing production code.
3. Add only the source-faithful mineral-cable categories from the extracted DOCX to `mineral-insulated-cable.detail.productCategories` in `siteContent.js`:
   - 铜芯矿物绝缘铜护套防火电缆
   - 铜芯矿物绝缘铝护套防火电缆
   - 铜芯矿物绝缘超柔性防火电缆
4. Re-run the focused test and report the result. It is expected that data assertions pass while the new drawer presentation assertions remain RED until the next task.

## TDD evidence

Your final report must include the RED command/result and the post-data-change command/result, plus the exact files changed. Do not change production presentation code in this task.
