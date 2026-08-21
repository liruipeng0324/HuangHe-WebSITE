# Homepage Launch Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按方案 A 收紧首页桌面端屏幕吸附、统一生产静态资源映射，并降低首屏字体连接与字体不可用时的视觉抖动风险。

**Architecture:** 保留现有 Vue 3 + Vite、Django 和首页吸附逻辑，只在 CSS 媒体查询、IIS 示例配置、字体入口和对应契约测试中做最小修改。Hero 继续排除吸附；移动端由现有 JS 保护逻辑和新增 CSS 桌面媒体边界共同保证不吸附。

**Tech Stack:** Vue 3, Vite, CSS, Node `node:test`, PowerShell deployment contract tests, Django `collectstatic`.

## Global Constraints

- 保护当前工作区已有未提交改动，不 reset、checkout、清理或提交无关文件。
- 不改变后端 API 契约、业务数据、页面内容和 Hero 行为。
- 不重构无关 CSS detector 警告；只处理本方案明确的吸附、静态映射和字体加载边界。
- 所有实现先补契约测试并确认 RED，再写最小生产代码并确认 GREEN。
- 最终区分源码测试、构建、静态收集和本地 HTTP 检查；不把无法使用的浏览器截图验证冒充视觉验收。

## Task 1: Restrict homepage native snap to desktop screens

**Files:**
- Modify: `frontend/src/components/homepage-container-scroll-snap.test.js`
- Modify: `frontend/src/style.css`

- [x] Update the focused test so the `html.home-scroll-snap` rules must be inside `@media (min-width: 901px)` while retaining the Hero exclusion and no nested `.home-main` scroller assertion.
- [x] Run `node --test src/components/homepage-container-scroll-snap.test.js` from `frontend/` and verify it fails before the CSS change.
- [x] Wrap the two existing snap rules in `@media (min-width: 901px)` without changing selectors or scroll behavior.
- [x] Run the focused test again and verify it passes.

## Task 2: Align IIS cable assets with collected static output

**Files:**
- Modify: `scripts/deployment-config.test.ps1`
- Modify: `web.config.example`

- [x] Add a deployment contract assertion requiring `staticfiles/cable-assets/{R:1}` in the IIS example.
- [x] Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/deployment-config.test.ps1` and verify it fails against the current `frontend/dist/cable-assets` mapping.
- [x] Change only the Cable assets rewrite target to `staticfiles/cable-assets/{R:1}`.
- [x] Re-run the deployment contract test and verify it passes.

## Task 3: Improve font connection and fallback behavior

**Files:**
- Add: `frontend/src/components/launch-hardening.test.js`
- Modify: `frontend/index.html`
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/theme.css`

- [x] Add a focused source contract requiring preconnect hints for Google Fonts and a named font-stack token with Chinese, system, and sans-serif fallbacks.
- [x] Run the focused test and verify it fails before the implementation.
- [x] Add `preconnect` links for `fonts.googleapis.com` and `fonts.gstatic.com` and define/use the font-stack token while preserving the current visual font families.
- [x] Re-run the focused test and verify it passes.

## Task 4: Full verification

**Files:**
- No additional source changes unless a focused verification exposes a regression in the scoped files.

- [x] Run `cmd /c npm.cmd run check:release` from `frontend/`.
- [x] Run `git diff --check` and review only warnings attributable to the existing dirty baseline versus this change.
- [x] Run `collectstatic --dry-run --noinput` and the deployment configuration contract test.
- [x] Probe representative local HTTP routes and representative `/static/` and `/cable-assets/` URLs.
- [x] Record that fresh in-app browser screenshot validation remains unavailable if the trusted browser RPC path is still blocked.
