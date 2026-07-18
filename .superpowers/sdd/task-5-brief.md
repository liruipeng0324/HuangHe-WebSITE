# Task 5: 实现产品中心和应用场景

**Files:** 创建 `frontend/src/components/ProductSystem.vue`、`frontend/src/components/ApplicationScenarios.vue`；修改 `frontend/src/App.vue`、`frontend/src/InternalPage.vue`。

- 使用 PrimeVue Card 或 DataView 组织产品卡片，使用 Naive UI Select/Tabs 或 Element Plus 标签实现分类筛选。
- 产品卡片展示本地图片、中文名称、电压/产品标签、适用场景、主要特性和技术咨询按钮。
- 产品分类从 `siteContent.js` 读取，不能在模板重复维护产品内容。
- 首页应用场景采用“全幅浅蓝工业背景 + 中央标题 + 底部五项入口”：输配电工程、建筑配电、工业控制、架空输电、消防与特种用电。
- 桌面端五等分，平板端两列，手机端单列或两列卡片；hover 只改变背景、边框和少量位移。
- 不使用外部产品图；本地素材路径由数据文件提供。
- 不修改后端、package 配置或联系 API；当前目录不是 Git 仓库，不 commit。

验证：运行 `npm.cmd --prefix frontend run build`，并运行新增静态测试；报告写入 `.superpowers/sdd/task-5-report.md`。
