# Frontend 子代理任务简报：应用场景沉浸式模块

## 具体目标

按已批准规格实现首页和 `/products/` 共用的全屏应用场景模块：双背景淡入淡出、六列全高网格、Hover/Focus 深蓝整列展开、背景联动、产品筛选联动和移动端横向 scroll-snap。

## 允许修改范围

- `frontend/src/components/ApplicationScenarios.vue`
- `frontend/src/components/ProductsHero.vue`（仅兼容壳或移除旧实现）
- `frontend/src/components/SiteHeader.vue`
- `frontend/src/App.vue`
- `frontend/src/InternalPage.vue`
- `frontend/src/data/applicationScenarios.js`（可新建）
- `frontend/src/data/siteContent.js`（仅场景数据接线）
- 与本功能直接相关的新测试文件
- `frontend/public/cable-assets/application-scenarios/` 六张目标图片
- 如确有必要，`frontend/src/style.css` 中仅共享 header/页面状态相关规则

## 禁止修改范围

- Django、API、数据库、`frontend/dist`、全局配置、其他页面与无关测试
- 不得 reset/checkout/clean，不得覆盖他人未提交改动，不得 git add/commit
- 不新增大型依赖，不改变六个场景 key 和 `ProductSystem` 映射

## 相关入口

- 首页：`frontend/src/App.vue`
- 产品页：`frontend/src/InternalPage.vue`
- 现有筛选：`frontend/src/components/ProductSystem.vue`
- 新素材：`电缆素材照片/应用场景/01-输配电工程.png` 至 `06-新能源应用.png`

## 预期结果

- 两页共享同一组件和数据源。
- 桌面 6 列贯穿全高；默认首图不高亮；Hover/Focus 0.5–0.8 秒平滑切换并展开内容。
- 首页点击跳产品页；产品页点击持久选择并滚动产品系统，离开恢复选择。
- `<=900px` 横向滚动，不出现六列过窄。
- 保持共享 header，场景模块可驱动其透明叠加状态。

## 验证要求

- 严格 TDD：先写聚焦测试并证明 RED，再实现至 GREEN。
- 至少运行聚焦测试、`npm.cmd run build`，报告命令与精确结果。
- 检查 reduced-motion、快速 Hover 清理、Vue 卸载清理和键盘可用性。
- 最终列出所有改动文件与未解决问题。
