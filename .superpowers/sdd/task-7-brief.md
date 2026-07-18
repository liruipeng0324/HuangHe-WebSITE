# Task 7 Brief: 动效、响应式与可访问性验收

## Scope

Modify only the frontend styling files needed for the cross-page interaction pass:

- `frontend/src/theme.css`
- `frontend/src/style.css`
- `frontend/src/contact.css`

## Requirements

- Keep the six approved blue tokens and existing light industrial visual direction.
- Standardize hover/focus transitions around 160–220ms; drawer/menu transitions around 300–420ms; page/card reveal motion around 480–680ms.
- Add clear keyboard `:focus-visible` states for buttons, links, inputs, navigation items, cards, and form controls.
- Keep product image hover scale at or below `1.03` and avoid layout shift.
- Ensure meaningful images have useful `alt` text and decorative images use empty alt where appropriate; do not invent unrelated content.
- Preserve and extend `prefers-reduced-motion: reduce` so animations and transitions are effectively disabled.
- Verify responsive behavior at 1440px, 1024px, 768px, and 390px. Prevent horizontal overflow in mobile layouts.
- Do not add new dependencies or change business/API behavior.

## Verification

- Add or update a static regression test for the styling requirements if practical.
- Run the full existing static test suite and `npm.cmd --prefix frontend run build`.
- Write `.superpowers/sdd/task-7-report.md` with changed files, verification results, and known non-blocking warnings.
