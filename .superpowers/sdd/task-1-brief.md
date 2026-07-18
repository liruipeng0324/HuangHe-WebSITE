# Task 1: 安装组件库并建立主题令牌

**Files:** 修改 `frontend/package.json`、`frontend/src/main.js`；创建 `frontend/src/theme.css`。

- 安装 `element-plus`、`naive-ui`、`primevue`、`@primevue/themes`。
- 在 `main.js` 注册 Element Plus、Naive UI provider 和 PrimeVue 配置。
- 在 `theme.css` 写入六级蓝色变量、文字色、边框、阴影、圆角和 `--hh-ease-standard`。
- 为三个组件库覆盖主色、按钮、输入框、卡片、分页和通知样式。
- 写入 `@media (prefers-reduced-motion: reduce)`，将过渡和动画时长归零。
- 运行 `npm install` 和 `npm run build`，确认依赖解析和基础构建通过。

全局约束：

- 六种品牌色按由多到少使用：`rgb(236, 245, 255)`、`rgb(217, 236, 255)`、`rgb(198, 226, 255)`、`rgb(160, 207, 255)`、`rgb(121, 187, 255)`、`rgb(51, 126, 204)`。
- 组件库只允许使用 Element Plus、Naive UI、PrimeVue。
- 不修改业务组件，不虚构数据，不改 Django 后端。
- 当前目录没有 Git 仓库，不执行 commit。

报告要求：将完成情况、修改文件、测试命令/输出和潜在问题写入 `E:\Codex-Space\Web-Building\.superpowers\sdd\task-1-report.md`，最终只返回 DONE、测试摘要和 concerns。
