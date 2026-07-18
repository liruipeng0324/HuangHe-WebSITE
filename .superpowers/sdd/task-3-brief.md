# Task 3: 重建公共导航、页脚和咨询抽屉

**Files:** 创建 `frontend/src/components/SiteHeader.vue`、`frontend/src/components/SiteFooter.vue`、`frontend/src/components/InquiryDrawer.vue`；修改 `frontend/src/App.vue`、`frontend/src/InternalPage.vue`。

- SiteHeader：白色吸顶导航、品牌名称、七个根页面入口、当前页状态、移动端菜单和咨询按钮。根页面必须使用 `/`、`/about/`、`/products/`、`/market/`、`/news/`、`/honors/`、`/contact/`。
- SiteFooter：企业信息、电话、地址、快速链接、产品咨询按钮和版权信息。
- InquiryDrawer：优先使用 Naive UI 表单/输入组件，字段为姓名、电话、公司和需求描述；提交 `POST /api/contact-inquiries/`，显示提交中、成功、服务端失败和网络异常状态；成功后清空表单。
- 组件库主题必须沿用已创建的 `frontend/src/theme.css`，不在组件内引入新的主色体系。
- App.vue 和 InternalPage.vue 使用公共组件，移除重复的 header/footer/inquiry drawer 实现；不能删除现有页面内容，只做接入和公共结构替换。
- 不修改 Django 后端、package.json 或数据文件。
- 当前目录不是 Git 仓库，不执行 commit。

验证：运行 `npm.cmd run build`；用静态检查确认七个导航路径、API URL 和移动端菜单/抽屉状态存在。把完整报告写入 `E:\Codex-Space\Web-Building\.superpowers\sdd\task-3-report.md`，最终只返回 DONE、修改文件、测试摘要、concerns。
