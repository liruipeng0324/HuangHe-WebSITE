# Task 2: Group and compact the product detail drawer

Read this brief first. You are editing the shared working tree; preserve all unrelated existing changes and do not reset, clean, or commit.

## Goal

Make the right-side product detail drawer display the extracted DOCX information in clear grouped sections with compact long-list formatting.

## Allowed files

- `frontend/src/components/ProductDetailDrawer.vue`

The regression contract and mineral product categories are already present in:
- `frontend/src/components/product-detail-drawer.test.js`
- `frontend/src/data/siteContent.js`

Do not modify those files, `ProductSystem.vue`, `cmsContent.js`, backend files, or unrelated CSS/tests.

## Requirements

1. Add `productCategories` to the drawer's detail field definitions.
2. Add a `detailGroups` computed collection with these non-empty groups and exact field order:
   - 标准与基本参数: `standards`, `ratedVoltage`, `conductorRange`, `coreOptions`, `bendingRadius`
   - 型号与产品类别: `models`, `productCategories`
   - 运行与应用: `operatingTemperature`, `application`
   - 技术备注: `notes`
3. Render each non-empty group as a labelled `.product-detail-drawer-data-group` inside the existing 技术资料 section. Keep the existing empty-state and 产品信息 legacy section.
4. Render `standards`, `models`, `coreOptions`, and `productCategories` with a `product-detail-drawer-chip-list` class and compact wrapping chips. Keep temperatures and notes as readable bullet lists.
5. Reduce the hero media height from the current 16/7 area to a restrained fixed/clamped height so technical data starts earlier. Keep `object-fit: contain`.
6. Improve field-label contrast and tighten data-row spacing without changing the desktop width rules (`min(50vw, 760px)` and `min-width: 520px`) or mobile width (`calc(100vw - 16px)`).
7. Preserve the existing close button, overlay click, Escape, body scroll lock, focus restore, and reduced-motion behavior.

## Verification

Run from `E:/Codex-Space/Web-Building-D/frontend`:

```text
npm run test:focused -- src/components/product-detail-drawer.test.js
```

Expected: all 9 tests pass. Report exact files changed and test output. Do not run broad refactors.
