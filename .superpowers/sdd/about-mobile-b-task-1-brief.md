# Task 1 Brief: About page navigation, profile disclosure, timeline, and organization

## Objective

Implement the first half of the approved `/about/` mobile option B information architecture.

## Allowed files

- `frontend/src/components/AboutPage.vue`
- `frontend/src/components/CompanyTimeline.vue`
- `frontend/src/components/OrganizationChart.vue`
- `frontend/src/style.css`
- `frontend/src/components/mobile-site-redesign.test.js`
- `frontend/src/components/about-diagram-fit.test.js`

Do not modify any other file. Existing user changes in these files are the baseline and must be preserved.

## Requirements

1. Changes apply at `<=900px`; existing `>=901px` desktop behavior and composition remain unchanged.
2. Preserve all supplied factual copy, data, logo treatment, industrial-blue palette, and anchors: `intro`, `history`, `organization`, `capacity`, `equipment`, `testing`.
3. Add a 48px sticky mobile section index below the 68px header. It contains six text links, scrolls horizontally, marks the current item with `aria-current="location"`, supports direct hash visits, and uses scroll offsets that include the fixed surfaces and safe area.
4. Profile disclosure: paragraph one is visible by default; paragraphs two through four are controlled by a minimum-44px button labelled `阅读完整企业简介` / `收起企业简介` with `aria-expanded` and `aria-controls`. Desktop still shows all paragraphs.
5. Timeline mobile view: all nine year/title rows remain visible, the first row is open initially, only one details panel is open at a time, each button owns a unique panel ID, details are untruncated, and hidden panels are not focusable. Preserve the desktop timeline.
6. Organization mobile view: render a separate nested semantic hierarchy from existing `organizationData`: chairman, general manager, chief engineer, direct reports, major branches, and nested departments. Passive nodes are not focusable. Preserve the desktop diagram and data.
7. Mobile padding is 16px at the narrowest width and 20px from 390px; section spacing is 48px to 56px; mobile timeline and organization use simple hierarchy lines, not scaled desktop diagrams or clipped polygons.
8. `prefers-reduced-motion: reduce` removes smooth scrolling, disclosure movement, and mobile entrance transforms.
9. Follow TDD. Add assertions first, run them and record expected failures, then implement and rerun the focused tests.
10. Do not commit, reset, checkout, or revert. Do not modify backend/API/data/unrelated pages.

## Verification

Run:

```powershell
node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/about-diagram-fit.test.js
npm.cmd --prefix frontend run build
```

## Report

Write `.superpowers/sdd/about-mobile-b-task-1-report.md` containing:

- Changes made
- Files changed
- RED command and relevant failure
- GREEN commands and results
- Self-review findings
- Risks or unresolved concerns

