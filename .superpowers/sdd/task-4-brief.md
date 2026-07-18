# Task 4: 重建首页首屏和企业数据模块

**Files:** 创建 `frontend/src/components/BrandStats.vue`；修改 `frontend/src/App.vue`、`frontend/src/style.css`。

- 首屏改为白底浅蓝背景的左右分栏：左侧企业名称、定位文案、两个 CTA；右侧使用本地电缆或车间素材。
- 使用六级蓝色 token，首屏大背景为 `rgb(236, 245, 255)`，结构分区使用 `rgb(217, 236, 255)` / `rgb(198, 226, 255)`，主要操作使用 `rgb(51, 126, 204)`。
- 添加低对比度蓝色线缆轨迹/工业网格装饰，不遮挡产品主体。
- BrandStats 只展示已确认或描述性指标；不生成未经确认的面积、人数、金额、产值和年份数字。
- 使用 IntersectionObserver 让计数/进入动效只执行一次，时长 900–1400ms；支持减少动态效果。
- 移动端改为上下结构，图片在文案下方，按钮保持可点击尺寸。
- 不修改后端、数据文件、组件库依赖和 InternalPage；当前目录不是 Git 仓库，不 commit。

验证：运行 `npm.cmd --prefix frontend run build`，写报告到 `E:\Codex-Space\Web-Building\.superpowers\sdd\task-4-report.md`，最终返回 DONE、修改文件、测试摘要、concerns。
