# Task 2 Brief: Capacity density and progressive equipment rendering

## Objective

Implement compact mobile capacity records and real progressive rendering for both production and testing equipment instances.

## Allowed files

- `frontend/src/components/ProductionCapacity.vue`
- `frontend/src/components/ProductionEquipment.vue`
- `frontend/src/style.css`
- `frontend/src/components/mobile-site-redesign.test.js`
- `frontend/src/components/equipment-lightbox.test.js`

Preserve the current working tree and Task 1 output. Do not modify any other file.

## Requirements

1. Changes apply at `<=900px`; existing `>=901px` table, equipment pager, wheel/touch behavior, and visual composition remain unchanged.
2. Capacity remains a semantic native table and keeps every row, field, value, and order. On mobile each row becomes a compact record: number and product name first, annual output and annual capacity in a second two-column group. Long product names wrap naturally; numeric values do not break; no horizontal scrolling.
3. Use one restrained boundary system for capacity records, corner radius no greater than 6px, and no decorative card shadow.
4. Each `ProductionEquipment` instance independently tracks mobile visible count. At `<=900px`, render six items initially and six more per activation. Non-visible mobile items must not exist in the DOM. At `>=901px`, retain existing `equipmentPages`, `currentPage`, toolbar, dots, and track.
5. Mobile equipment uses a two-column 4:3 grid with 10px to 12px gaps. The disclosure control is at least 48px tall and announces remaining count; after all items are shown it becomes a `收起设备` control that restores the initial six and returns focus/position sensibly.
6. Lightbox indices always map to the complete `props.items` array, not the visible slice. Keep Escape, swipe, arrows, body scroll lock, and trigger focus return. Add focus containment and ensure lightbox close/navigation controls are at least 44px.
7. Mobile-hidden desktop controls and pages are absent from the focus order. Do not leave visually displayed equipment under `aria-hidden="true"`.
8. `prefers-reduced-motion: reduce` removes new nonessential transitions.
9. Follow TDD: add assertions, observe expected failure, implement, rerun focused tests and build.
10. Do not commit, reset, checkout, or revert. Do not modify data, backend, API, or unrelated pages.

## Verification

```powershell
node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/equipment-lightbox.test.js
npm.cmd --prefix frontend run build
```

## Report

Write `.superpowers/sdd/about-mobile-b-task-2-report.md` with Changes made, Files changed, RED/GREEN evidence, self-review, and risks.

