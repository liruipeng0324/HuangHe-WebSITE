# 错误记录：关于我们锚点点击后出现遮罩空白

## 现象

在 `/about/` 页面点击“关于我们”下拉导航项后，地址锚点能够变化，但页面被蓝色退出遮罩覆盖，内容看起来像空白。

## 根因

导航点击被两个处理器同时处理：

1. `SiteHeader.vue` 负责导航和同页锚点刷新。
2. `frontend/src/main.js` 的全局 `document` 点击监听再次调用 `pageExit()`。

第二次调用会创建 `#tx-overlay`，导致锚点页面被退出动画遮住。

## 修复

- 全局点击过渡监听跳过 `.site-header` 内的链接。
- 顶部导航统一由 `SiteHeader.vue` 处理。
- 同页锚点刷新到 `/about/#...` 后，由 `AboutPage.vue` 恢复布局并显示目标区块动画。
- 增加测试，确保全局监听不会重复处理顶部导航。

## 防回归规则

- 页面导航只能有一个所有者；新增导航处理前先检查 `main.js` 的全局监听。
- 修改 `pageExit()` 或 `#tx-overlay` 时，必须验证同页锚点、跨页导航和浏览器后退三种场景。
- 相关测试：
  - `frontend/src/components/site-header-submenu.test.js`
  - `frontend/src/components/about-page-static.test.js`
  - `frontend/src/utils/navigation-anchor.test.js`

