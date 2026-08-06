# 黄鹤电线电缆官网全站改版实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将现有 Vue 官网改造成完整的工业企业官网结构，覆盖公共壳层、首页、七个根页面、GSAP 动效、响应式和验收测试。

**Architecture:** 保留 Django 作为页面宿主和咨询 API，Vue 继续负责全部前端展示。以 `SiteHeader`、`SiteFooter`、`PageHero` 为公共壳层，以首页业务模块组件和 `InternalPage` 为页面组合层，以 `siteContent.js` 为展示数据源；GSAP 仅通过 scoped context 负责转场和进入动效。

**Tech Stack:** Vue 3、Vite、PrimeVue、GSAP、Django 6、原生 CSS、Node test runner。

## Global Constraints

- 保留黄鹤现有内容、产品数据、蓝色视觉体系和 Django 后台接口。
- 颜色风格冻结：主色 `rgb(236, 245, 255)`，辅色 `rgb(217, 236, 255)`、`rgb(198, 226, 255)`、`rgb(160, 207, 255)`、`rgb(121, 187, 255)`、`rgb(51, 126, 204)`，不得改为远东电缆式黑红配色。
- 保留七个根页面：`/`、`/about/`、`/products/`、`/market/`、`/news/`、`/honors/`、`/contact/`。
- 不复制远东电缆的 Logo、素材、文案或代码，只借鉴页面结构和交互方式。
- Hero 使用四张本地图片，自动切换间隔 5 秒，悬停暂停，并支持手动切换。
- 动效必须支持 `prefers-reduced-motion`，优先使用 transform 和 autoAlpha。
- 每个任务完成后运行对应测试或构建命令。

---

### Task 1: 建立全站数据和公共页面契约

**Files:**
- Modify: `frontend/src/data/siteContent.js`
- Create: `frontend/src/data/siteContent.test.js` additions
- Modify: `frontend/src/components/task3-static.test.js`

**Interfaces:**
- Produces `heroSlides`, `pageMeta`, `serviceSteps`, `newsItems`, `honorItems` and the existing `rootNavigation`, `productCatalog`, `applicationScenarios`, `companyProfile` contracts.

- [ ] **Step 1: Add data-shape tests** for four Hero slides, seven page metadata entries, five scenarios and news/honor collections.
- [ ] **Step 2: Run** `node --test frontend/src/data/siteContent.test.js` and confirm the new assertions fail before implementation.
- [ ] **Step 3: Add the explicit data objects** without changing existing product keys or root paths.
- [ ] **Step 4: Run** the same test and confirm it passes.
- [ ] **Step 5: Run** the existing static component tests to detect broken data imports.

### Task 2: Refactor shared header, page hero, footer and inquiry entry

**Files:**
- Create: `frontend/src/components/PageHero.vue`
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/components/SiteFooter.vue`
- Modify: `frontend/src/components/InquiryDrawer.vue`
- Modify: `frontend/src/style.css`
- Create or modify: `frontend/src/components/task-shared-static.test.js`

**Interfaces:**
- `PageHero` accepts `title`, `englishTitle`, `eyebrow`, `image`, and `description` props.
- `SiteHeader` emits `open-inquiry` and preserves exact root navigation hrefs.
- `SiteFooter` emits `open-inquiry` and renders all root navigation links.

- [ ] **Step 1: Write static tests** for `PageHero` props, seven header hrefs, footer links, and inquiry event wiring.
- [ ] **Step 2: Run** `node --test frontend/src/components/task-shared-static.test.js` and confirm failure for the new component contract.
- [ ] **Step 3: Implement** `PageHero` and refactor header/footer markup while preserving existing navigation behavior.
- [ ] **Step 4: Add responsive CSS** for desktop horizontal navigation, mobile menu, page hero and multi-column footer.
- [ ] **Step 5: Run** shared static tests and `npm.cmd --prefix frontend run build`.

### Task 3: Rebuild the homepage composition and four-image Hero

**Files:**
- Modify: `frontend/src/App.vue`
- Modify: `frontend/src/components/BrandStats.vue`
- Modify: `frontend/src/components/ApplicationScenarios.vue`
- Create: `frontend/src/components/NewsHighlights.vue`
- Create: `frontend/src/components/HomeContactCTA.vue`
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/animations/gsap.js`
- Create or modify: `frontend/src/components/task-home-static.test.js`

**Interfaces:**
- `NewsHighlights` consumes `newsItems` and renders two feature cards plus a list.
- `HomeContactCTA` consumes `companyProfile` and emits `open-inquiry`.
- Hero uses `heroSlides` and exposes one active index shared by image layer, text layer and bottom navigation.

- [ ] **Step 1: Add failing static assertions** for the full homepage order, four slides, four bottom entries, stats, products, scenarios, news and contact CTA.
- [ ] **Step 2: Run** `node --test frontend/src/components/task-home-static.test.js` and confirm missing-module/order failures.
- [ ] **Step 3: Implement** the full-screen Hero DOM: stacked images, overlay, left copy, CTA actions, and bottom four-entry navigation.
- [ ] **Step 4: Implement** `NewsHighlights` and `HomeContactCTA`, then mount `BrandStats`, `ProductSystem`, `ApplicationScenarios`, news and contact sections in order.
- [ ] **Step 5: Implement** a scoped GSAP Hero timeline using `autoAlpha`, `scale`, `y`, labels and cleanup; pause/resume autoplay on pointer enter/leave and disable automatic motion for reduced-motion users.
- [ ] **Step 6: Add desktop/tablet/mobile CSS** with no horizontal overflow and a mobile horizontal rail for the four Hero entries.
- [ ] **Step 7: Run** homepage static tests and `npm.cmd --prefix frontend run build`.

### Task 4: Expand products and market pages

**Files:**
- Modify: `frontend/src/InternalPage.vue`
- Modify: `frontend/src/components/ProductSystem.vue`
- Modify: `frontend/src/components/ApplicationScenarios.vue`
- Modify: `frontend/src/data/siteContent.js`
- Modify: `frontend/src/style.css`
- Create or modify: `frontend/src/components/task-products-market-static.test.js`

**Interfaces:**
- Products page keeps `selectedScenario` query behavior and renders the same nine product entries.
- Market page consumes `serviceSteps` and application scenarios while linking to `/contact/`.

- [ ] **Step 1: Add tests** for nine product cards, scenario filtering, service steps and market contact links.
- [ ] **Step 2: Run** the focused tests and confirm failures for missing market structure.
- [ ] **Step 3: Implement** product page header, scenario strip, toolbar/card grid and consultation entry.
- [ ] **Step 4: Implement** market page application modules, service flow and CTA.
- [ ] **Step 5: Run** focused tests and build.

### Task 5: Expand about, news, honors and contact pages

**Files:**
- Modify: `frontend/src/InternalPage.vue`
- Modify: `frontend/src/contact.css`
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/data/siteContent.js`
- Create or modify: `frontend/src/components/task-internal-pages-static.test.js`

**Interfaces:**
- `InternalPage` selects content by exact pathname and always renders `PageHero`, page-specific sections, `SiteFooter` and `InquiryDrawer`.
- Contact form continues POSTing to `/api/contact-inquiries/`.

- [ ] **Step 1: Add tests** for all four page types, contact fields, form action and honors grid.
- [ ] **Step 2: Run** focused tests and confirm missing sections are detected.
- [ ] **Step 3: Implement** about timeline/content, news feature/list structure, honors grid and contact information/form layout.
- [ ] **Step 4: Add validation and visible success/error states** for the contact form without changing the API contract.
- [ ] **Step 5: Run** focused tests and Django client checks for all seven root routes and contact API responses.

### Task 6: Apply global GSAP motion, accessibility and responsive polish

**Files:**
- Modify: `frontend/src/animations/gsap.js`
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/contact.css`
- Modify: `frontend/src/components/*.vue` as needed for labels and landmarks
- Create or modify: `frontend/src/components/task-motion-static.test.js`

**Interfaces:**
- All animation helpers return or retain cleanup-capable GSAP contexts.
- Main landmarks, headings, image alt text, focus states and reduced-motion behavior are present across root pages.

- [ ] **Step 1: Add tests** for reduced-motion guard, main landmark, non-empty meaningful image alt text, keyboard-visible focus and responsive class contracts.
- [ ] **Step 2: Run** focused tests and confirm any missing accessibility contracts.
- [ ] **Step 3: Implement** scroll reveals, card stagger, Hero transition, progress-line animation and page-enter/exit cleanup.
- [ ] **Step 4: Implement** responsive breakpoints for 1440px desktop, 1024px tablet and 390px mobile layouts.
- [ ] **Step 5: Run** all static tests and build.

### Task 7: Full verification and browser acceptance

**Files:**
- Modify: `.superpowers/sdd/progress.md`
- Create: `.superpowers/sdd/task-full-site-redesign-report.md`

- [ ] **Step 1: Run** the complete Node test command covering all frontend static tests; expected result is zero failures.
- [ ] **Step 2: Run** `npm.cmd --prefix frontend run build`; expected result is a generated `frontend/dist/index.html`.
- [ ] **Step 3: Run** Django `manage.py check` and client requests for all seven roots plus valid/invalid contact API payloads.
- [ ] **Step 4: Start the server and inspect** `/`, `/about/`, `/products/`, `/market/`, `/news/`, `/honors/`, `/contact/` in the browser.
- [ ] **Step 5: Verify** Hero auto/manual switching, navigation hrefs, product filtering, contact form states, no console errors and no horizontal overflow.
- [ ] **Step 6: Record** commands, results, known non-blocking warnings and any remaining limitations in the report.
