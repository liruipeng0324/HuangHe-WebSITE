# About Mobile Information Architecture Design

## Scope

Redesign `/about/` for viewports at or below 900px using the approved option B: a lightweight section index, progressive disclosure, and a semantic vertical information flow. Desktop behavior at 901px and above remains unchanged.

The implementation must preserve the existing route, logo, industrial-blue palette, factual copy, data, images, and anchors: `#intro`, `#history`, `#organization`, `#capacity`, `#equipment`, and `#testing`. Backend, API, and unrelated pages are out of scope.

## Mobile structure

1. Add a 48px sticky text-link section index below the 68px mobile header. It horizontally scrolls, marks the visible section with `aria-current="location"`, and leaves enough `scroll-margin-top` for the fixed surfaces and safe area.
2. The profile shows the first paragraph by default and reveals paragraphs two through four with an accessible 44px disclosure control. The full source text stays in the DOM only while expanded on mobile; desktop continues to show all paragraphs.
3. The timeline becomes a single-column accordion on mobile. Every year and title remains visible, the first item is open initially, only one item is open at a time, and descriptions are never truncated when open.
4. The organization chart keeps its current desktop diagram and adds a separate mobile semantic hierarchy: chairman, general manager, chief engineer, direct reports, major branches, and nested departments. Passive nodes are not focusable.
5. Capacity remains a semantic table. Each mobile row is a compact record: number and product name first, annual output and annual capacity second. Product names wrap naturally and numeric values do not break.
6. Each equipment instance initially renders six items on mobile and adds six per activation of a 48px disclosure control. Non-visible items do not exist in the mobile DOM. Desktop pagination and the existing lightbox remain. The lightbox keeps Escape, swipe, arrow navigation, focus return, and adds focus containment.
7. The shared mobile navigation becomes an accordion. A top-level link and its 44px toggle are separate controls; at most one submenu is open. On `/about/`, About is initially open. The menu trigger label changes between `打开主菜单` and `关闭主菜单`, Escape closes the drawer, and focus returns to the trigger.

## Visual rules

- Mobile horizontal padding is 16px at the narrowest width and 20px from 390px.
- Section spacing is 48px to 56px.
- All interactive targets are at least 44 by 44px.
- Section index links use text and a 2px blue underline, not pills.
- Capacity rows use one quiet boundary system and no decorative shadow.
- Equipment stays a two-column 4:3 image grid with 10px to 12px gaps.
- Mobile timeline and organization use simple hierarchy lines rather than clipped polygons or scaled desktop diagrams.
- Reduced-motion mode removes smooth scrolling, disclosure movement, and entrance transforms.

## Accessibility and behavior

- Disclosure controls use `aria-expanded` and `aria-controls`.
- Timeline panels have unique IDs and hidden panels are not focusable.
- Sticky navigation uses `aria-label="关于我们章节"` and current-location semantics.
- Direct hash visits land below fixed UI and reveal target content immediately.
- No mobile-only hidden control remains in the tab sequence.
- Mobile menu and lightbox restore focus to their opening controls.

## Acceptance criteria

- At 360px, 390px, and 430px there is no page-level horizontal scrolling, clipped copy, or overlapping controls.
- The six section anchors work directly and from the sticky index.
- Collapsed profile content, timeline details, and equipment items are available through explicit accessible controls.
- Before equipment expansion, only the first six equipment records for each instance exist in the mobile DOM.
- Touch, keyboard, Escape, and focus return behavior work.
- `prefers-reduced-motion: reduce` removes nonessential motion.
- At 901px and above the current desktop composition, data, pagination, and interactions remain unchanged.

