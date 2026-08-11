# Mobile Site Redesign Design

## Goal

Redesign every public route below 900px as a phone-first experience while preserving the existing desktop layout, Vue/Django architecture, content, routes, and API contracts.

## Direction

Use the reference site's strongest mobile ideas: a compact branded header, image-led page introductions, decisive typography, and vertically sequenced content. Keep Huanghe blue, the existing local industrial photography, and the current information architecture. Do not copy the reference site's red/black identity, assets, text, or custom full-screen scroll container.

Design dials: variance 5, motion 3, density 5. The visual character is a compact industrial editorial layout for procurement and engineering visitors.

## Shared mobile shell

- Breakpoint: `max-width: 900px`; desktop declarations remain unchanged.
- Primary validation widths: 360px, 393px, and 430px.
- Header: safe-area-aware 68px bar, restrained logo width, 44px menu control, full-width vertical drawer, and 48px minimum navigation rows.
- Scrolling: native vertical document scroll. Mobile must not register home or branch wheel hijacking and must not use mandatory scroll snap.
- Sections: natural height with 56px to 72px vertical spacing and 20px side gutters.
- Motion: short opacity/transform reveals only; honor `prefers-reduced-motion`.
- Accessibility: no horizontal page overflow, readable text at 200% zoom, touch targets at least 44px, visible focus states, meaningful image alt text.

## Page layouts

### Home

Use an image-led hero of approximately 82svh below the mobile header. Keep the four hero topics as a compact two-by-two selector instead of a horizontal rail. Follow with enterprise facts, product scenarios, market/service, lead news plus rows, then the footer in natural document flow.

### About

Use a compact page hero, readable company profile, a vertical development timeline, a vertically stacked organization hierarchy, one-column capacity facts, and a two-column equipment gallery. Equipment images retain the existing lightbox. No equipment or diagram section may require horizontal scrolling.

### Products

Use the image-led page hero, a two-column scenario selector, vertically stacked product groups, and expandable or naturally wrapping details. Remove fixed-height presentation behavior on mobile.

### Market and service

Place the heading and service facts before the map. Fit the map to the viewport, then show service workflow and project records as stacked rows.

### News

Use a compact category switch, one lead story with full-width image, and subsequent stories as readable vertical rows.

### Honors

Use one featured honor followed by a two-column certificate gallery. Modal viewing remains available and image labels wrap.

### Contact

Stack telephone, email, and address controls, then the map and inquiry form. Inputs and submit action are full-width on phones.

## Non-goals

- No backend, database, API, route, dependency, or content rewrite.
- No desktop visual changes above 900px.
- No new animation framework.
- No copied reference-site assets or branding.

