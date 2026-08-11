# About mobile B — Task 2 report

## Changes made

- Kept `ProductionCapacity` as a native semantic table. At `<=900px`, each row now renders as a compact two-line record: number and naturally wrapping product name first, followed by a balanced two-column annual-output/annual-capacity group. Mobile removes the desktop rail, card shadow, and horizontal overflow while retaining every source row and field.
- Added per-instance mobile viewport state and progressive equipment rendering to `ProductionEquipment`. Phone DOM starts with the first six items, adds six per activation, exposes the remaining count in the disclosure control, and collapses back to six with focus restoration and a reduced-motion-aware position reset.
- Kept the desktop toolbar, page track, dots, wheel, touch, and page-index behavior behind desktop-only rendering. They are absent from the phone DOM and focus order.
- Kept the lightbox bound to the complete `props.items` list. Mobile triggers pass their original slice index, and the dialog now contains Tab / Shift+Tab focus while retaining Escape, arrow navigation, swipe, body-lock, and trigger-focus restoration.
- Added focused static-contract coverage for the capacity record layout, progressive mobile rendering, full-list lightbox indices, touch-target sizing, and dialog focus containment.

## Files changed

- `frontend/src/components/ProductionCapacity.vue`
- `frontend/src/components/ProductionEquipment.vue`
- `frontend/src/components/mobile-site-redesign.test.js`
- `frontend/src/components/equipment-lightbox.test.js`
- `.superpowers/sdd/about-mobile-b-task-2-report.md`

`frontend/src/style.css` was left untouched by this task; its existing Task 1 mobile overrides remain preserved.

## RED/GREEN evidence

- RED: `node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/equipment-lightbox.test.js` exited 1 before implementation. New assertions failed for the missing focus trap, compact capacity record, and progressive mobile equipment rendering (26 passed, 3 failed).
- GREEN: the same focused command exited 0 after implementation: 29 tests passed, 0 failed.
- Build: `npm.cmd --prefix frontend run build` exited 0. Vite transformed 288 modules and completed in 547 ms.
- Scope hygiene: `git diff --check -- frontend/src/components/ProductionCapacity.vue frontend/src/components/ProductionEquipment.vue frontend/src/style.css` exited 0 (only existing CRLF normalization warnings).

## Self-review

- `<=900px` uses a two-column 4:3 equipment grid with 12px gaps and a 48px disclosure control; no non-visible mobile equipment is rendered.
- `>=901px` retains the existing page-derived desktop composition and controls.
- Capacity uses native `table`, `thead`, `tbody`, `tr`, `th`, and `td` markup; numeric values are non-wrapping, product names can wrap, and mobile has no horizontal table scroll.
- Mobile desktop controls are conditionally unmounted rather than merely visually hidden. The visible mobile grid is never marked `aria-hidden`.
- Lightbox controls retain their existing 44px minimum sizes, and the new collapse motion switches to `auto` under `prefers-reduced-motion: reduce`.

## Risks

- The focused tests are source-contract tests. A manual device/browser pass for visual balance and physical Tab traversal was not run in this task window.
- The shared worktree was already dirty, including the allowed component/test files and `style.css`; unrelated Task 1 edits were intentionally preserved.
