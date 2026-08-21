# 应用场景全屏交互模块实施计划

## Task 1：建立回归契约（RED）

- 新增聚焦静态测试，约束共享组件、双层背景、六列数据、GSAP 清理、响应式断点、首页跳转和产品页筛选联动。
- 先运行测试并记录失败，再进入实现。

## Task 2：共享数据与素材

- 新增 `frontend/src/data/applicationScenarios.js`，集中场景展示数据、稳定 key、图标路径与背景定位。
- 保持 `siteContent.js`/CMS 合并能力和 `ProductSystem.vue` 现有 key 映射不变。
- 将用户提供的六张 PNG 同步到公开素材目录的稳定文件名。

## Task 3：实现共享沉浸式组件

- 重构 `frontend/src/components/ApplicationScenarios.vue` 为全屏双背景组件。
- 使用 Vue 生命周期作用域管理 GSAP，添加快速 Hover 覆盖、reduced-motion、键盘和移动端 scroll-snap。
- 移除页面对旧 `ProductsHero.vue` 的依赖；旧文件可保留为无引用兼容壳，但不得形成第二套实现。

## Task 4：双页与共享导航联动

- `App.vue` 与 `InternalPage.vue` 统一使用 `ApplicationScenarios.vue`。
- 产品页保持 query 场景、点击选择、滚动 `#product-system` 行为。
- `SiteHeader.vue` 增加由页面显式控制的沉浸式透明状态，离开场景模块后恢复现有导航行为。

## Task 5：GREEN、审查与验收

- 运行聚焦测试、全量前端测试、Vite production build、Django system check、`git diff --check`。
- QA 子代理按需求清单进行只读审查。
- 主 Agent 在 1366×768、1920×1080、90%/110% 等效宽度及移动端验证 Hover、背景切换、选中联动、标题层级、横向滚动和控制台。

## 边界

- 禁止修改 Django/API、`frontend/dist`、全局 Codex 配置和无关页面。
- 不安装大型依赖，不重置或覆盖现有未提交基线，不提交或暂存 Git。
