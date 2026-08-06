# 关于我们页面蓝色工业编辑型 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 `/about/` 重构为正式的蓝色工业编辑型企业介绍页。

**Architecture:** 新建独立 `AboutPage.vue` 负责关于我们页面的结构和内容。`InternalPage.vue` 保持其他内部页逻辑不变，仅在 about 路由使用新组件。样式集中追加到现有 `style.css`，并以静态结构测试锁定锚点、正式文案和禁用内容。

**Tech Stack:** Vue 3、原生 CSS、现有 GSAP 动画工具、Node Test、Vite。

## Global Constraints

- 保留 `/about/` 路由和现有 SiteHeader、SiteFooter。
- 关于我们页面包含 `intro`、`history`、`organization`、`capacity`、`equipment`、`testing` 六个锚点。
- 页面不得出现“荣誉证书”“重建内部页表达”“LOCAL / CABLE-ASSETS”“RIGHT VISUAL”。
- 不增加新依赖。
- 使用已经存在于 `frontend/public/cable-assets/` 的本地图片。

---

### Task 1: 关于我们页面结构测试

**Files:**
- Create: `frontend/src/components/about-page-static.test.js`

**Interfaces:**
- Consumes: `frontend/src/components/AboutPage.vue`
- Produces: 关于我们页面必须满足的锚点与文案契约。

- [ ] **Step 1: Write the failing test**

测试六个锚点、正式标题、本地图片引用和禁用文案。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/src/components/about-page-static.test.js`
Expected: FAIL because `AboutPage.vue` does not exist.

- [ ] **Step 3: Write minimal implementation**

创建 `AboutPage.vue`，实现开场区、企业简介、发展历程、组织机构、生产能力、生产设备、检测设备和联系引导。

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test frontend/src/components/about-page-static.test.js`
Expected: PASS.

### Task 2: 路由接入与视觉样式

**Files:**
- Modify: `frontend/src/InternalPage.vue`
- Modify: `frontend/src/style.css`

**Interfaces:**
- Consumes: `AboutPage.vue`
- Produces: `/about/` 专属布局，其他内部页面保持现状。

- [ ] **Step 1: Add failing integration assertions**

断言 `InternalPage.vue` 导入并在 about 路由渲染 `AboutPage`。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/src/components/about-page-static.test.js`
Expected: FAIL because the component is not wired.

- [ ] **Step 3: Implement route wiring and styles**

在 `InternalPage.vue` 接入组件，添加桌面、平板、手机布局以及 reduced-motion 样式。

- [ ] **Step 4: Run tests and build**

Run: `node --test frontend/src/components/about-page-static.test.js frontend/src/components/site-header-submenu.test.js`
Expected: PASS.

Run: `npm run build`
Expected: Vite build exits with code 0.

### Task 3: 浏览器视觉验收

**Files:**
- Verify only.

**Interfaces:**
- Consumes: 本地 `/about/`
- Produces: 桌面端无溢出、锚点可用、无控制台错误的验收证据。

- [ ] **Step 1: Open the current page**

访问 `http://localhost:8001/about/` 并刷新。

- [ ] **Step 2: Verify visible content**

确认开场标题、六个锚点、七个内容区域和底部导航可见。

- [ ] **Step 3: Verify anchors**

点击生产能力锚点并确认 URL 变为 `/about/#capacity`。

- [ ] **Step 4: Check console**

确认没有新增 error 级别日志。

