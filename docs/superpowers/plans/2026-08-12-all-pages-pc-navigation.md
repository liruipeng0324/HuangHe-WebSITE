# 全站 PC 首屏透明导航适配实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让所有公开内页直接复用首页现有的 PC 端透明首屏导航、悬停/聚焦状态和滚动紧凑状态。

**Architecture:** 保持 `SiteHeader.vue` 为唯一导航逻辑入口。通过补齐 `site-header--page-hero` 的桌面 CSS，使内页复用首页的 `site-header--hero` 视觉参数；通过规范化当前路径，使新闻详情页仍使用新闻导航高亮。移动端规则继续由现有 `max-width: 900px` 样式控制。

**Tech Stack:** Vue 3、Vite、原生 CSS、Node.js `node:test`。

## Global Constraints

- 首页 `/` 的现有导航行为和视觉参数保持不变。
- 覆盖 `/about/`、`/products/`、`/market/`、`/news/`、`/news/:id/`、`/honors/`、`/contact/`。
- `900px` 及以下移动导航行为保持不变。
- 不修改 Django 路由、CMS 数据、API、Logo 素材或页面业务内容。
- 不直接编辑 `frontend/dist/`。
- 必须验证 1280px 和 1440px 桌面视口，以及相关静态测试和 Vite 生产构建。

---

### Task 1: 统一内页导航状态与当前项高亮

**Files:**
- Modify: `frontend/src/components/SiteHeader.vue:45-52`
- Test: `frontend/src/components/site-header-submenu.test.js`

**Interfaces:**
- Consumes: `activePath` from `App.vue` and `InternalPage.vue`.
- Produces: normalized `activeKey` behavior for root pages and `/news/:id/` detail pages.

- [ ] **Step 1: Write the failing static assertions**

在 `site-header-submenu.test.js` 中增加断言，要求当前路径匹配逻辑包含新闻详情页归一化规则，并要求内页头部继续输出 `site-header--page-hero` 状态类。

```js
assert.match(source, /const activeRootPath\s*=\s*props\.activePath\.startsWith\('\/news\/'\)\s*\?\s*'\/news\/'\s*:/)
assert.match(source, /'site-header--page-hero': activePath !== '\/'/)
```

- [ ] **Step 2: Run the focused test and confirm it fails**

Run:

```powershell
node --test frontend/src/components/site-header-submenu.test.js
```

Expected: FAIL because the normalized root-path expression does not yet exist.

- [ ] **Step 3: Implement the minimal path normalization**

在 `SiteHeader.vue` 的 `activeKey` 计算前增加：

```js
const activeRootPath = computed(() => (
  props.activePath.startsWith('/news/') ? '/news/' : props.activePath
))
```

并将 `activeKey` 内的匹配从 `item.href === props.activePath` 改为 `item.href === activeRootPath.value`。保留现有 `site-header--page-hero` 模板 class，不改变菜单事件和移动端逻辑。

- [ ] **Step 4: Run the focused test and confirm it passes**

Run:

```powershell
node --test frontend/src/components/site-header-submenu.test.js
```

Expected: PASS。

### Task 2: 让内页复用首页透明 Hero 导航样式

**Files:**
- Modify: `frontend/src/style.css:217-278`
- Test: `frontend/src/components/site-header-submenu.test.js`

**Interfaces:**
- Consumes: `.site-header--page-hero` class emitted by `SiteHeader.vue` and existing `.page-hero-screen` layout.
- Produces: desktop-only transparent page header, white initial navigation, white hover/focus surface, and 75px compact state.

- [ ] **Step 1: Write the failing style assertions**

在 `site-header-submenu.test.js` 中增加静态断言，要求内页状态拥有透明背景、固定定位、白色初始文字和紧凑状态覆盖。

```js
assert.match(source, /\.site-header--page-hero\s*\{[\s\S]*?position:\s*fixed\s*!important/)
assert.match(source, /\.site-header--page-hero\s*\{[\s\S]*?background:\s*transparent/)
assert.match(source, /\.site-header--page-hero\s+\.hh-shell-menu\s*>\s*a[\s\S]*?color:\s*#ffffff/)
assert.match(source, /\.site-header--page-hero\.site-header--compact\s*\{[\s\S]*?background:\s*rgba\(255, 255, 255, 0\.98\)/)
```

- [ ] **Step 2: Run the focused test and confirm it fails**

Run:

```powershell
node --test frontend/src/components/site-header-submenu.test.js
```

Expected: FAIL because the page-hero style block does not yet contain the homepage-equivalent rules.

- [ ] **Step 3: Add the shared desktop page-hero rules**

在现有首页 `.site-header--hero` 规则旁新增 `.site-header--page-hero` 规则，复用首页参数：

```css
.site-header--page-hero {
  position: fixed !important;
  left: 0;
  right: 0;
  top: 0;
  background: transparent;
  backdrop-filter: none;
  border-bottom-color: transparent;
  box-shadow: none;
  color: #ffffff;
}

.site-header--page-hero:hover,
.site-header--page-hero:focus-within,
.site-header--page-hero.site-header--compact {
  background: rgba(255, 255, 255, 0.98);
  border-bottom-color: rgba(51, 126, 204, 0.14);
  box-shadow: 0 6px 20px rgba(16, 50, 79, 0.12);
  color: var(--hh-text-primary);
}

.site-header--page-hero .hh-shell-menu > a,
.site-header--page-hero .hh-shell-menu .nav-item > a,
.site-header--page-hero .menu-button {
  color: #ffffff;
}

.site-header--page-hero:not(:hover):not(:focus-within):not(.site-header--compact) .header-brand-mark img {
  filter: brightness(0) invert(1);
}

.site-header--page-hero:hover .hh-shell-menu > a,
.site-header--page-hero:hover .hh-shell-menu .nav-item > a,
.site-header--page-hero:hover .menu-button,
.site-header--page-hero:focus-within .hh-shell-menu > a,
.site-header--page-hero:focus-within .hh-shell-menu .nav-item > a,
.site-header--page-hero:focus-within .menu-button,
.site-header--page-hero.site-header--compact .hh-shell-menu > a,
.site-header--page-hero.site-header--compact .hh-shell-menu .nav-item > a,
.site-header--page-hero.site-header--compact .menu-button {
  color: var(--hh-text-primary);
}

.site-header--page-hero:hover .header-brand-mark img,
.site-header--page-hero:focus-within .header-brand-mark img,
.site-header--page-hero.site-header--compact .header-brand-mark img {
  filter: none;
}
```

将这些规则包在 `@media (min-width: 901px)` 中，确保移动菜单不受影响。继续使用现有 `.site-header--compact` 和 `.site-header--compact .nav-submenu { top: 75px; }` 规则。

- [ ] **Step 4: Run focused tests and build**

Run:

```powershell
node --test frontend/src/components/site-header-submenu.test.js
npm.cmd --prefix frontend run build
```

Expected: focused test PASS and Vite production build completes successfully.

### Task 3: 桌面浏览器验收与最终回归

**Files:**
- Inspect: `frontend/src/components/SiteHeader.vue`
- Inspect: `frontend/src/style.css`
- Verify: `/`, `/about/`, `/products/`, `/market/`, `/news/`, `/news/1/`, `/honors/`, `/contact/`

**Interfaces:**
- Consumes: Tasks 1–2 output.
- Produces: acceptance evidence for shared PC header behavior and mobile protection.

- [ ] **Step 1: Run the full frontend static regression**

Run:

```powershell
node --test frontend/src/**/*.test.js
```

Expected: all applicable frontend tests pass; record any pre-existing unrelated failures separately rather than changing unrelated components.

- [ ] **Step 2: Run Django system validation**

Run:

```powershell
.\.venv\Scripts\python.exe manage.py check
```

Expected: `System check identified no issues`。

- [ ] **Step 3: Verify the desktop routes at 1280px and 1440px**

With Django serving port 8000, inspect each route at both widths:

1. Initial header overlays the page Hero with transparent background and white Logo/text.
2. Hover/focus changes the header to the homepage-equivalent white surface.
3. Scrolling beyond 24px on inner pages changes the header to 75px compact mode.
4. Submenus begin at the current 110px or 75px header edge.
5. News detail keeps the “新闻资讯” item active.

- [ ] **Step 4: Verify mobile protection**

At 360px, 393px, and 430px, open one representative inner page and verify the hamburger menu, focus behavior, scroll lock, and no horizontal overflow remain unchanged.

- [ ] **Step 5: Record the result**

Append the implementation and verification result to `.superpowers/sdd/progress.md`, including the focused test count, build result, Django check result, and browser route/viewport evidence.
