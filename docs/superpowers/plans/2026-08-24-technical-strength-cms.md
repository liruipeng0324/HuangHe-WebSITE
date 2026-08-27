# 技术实力内容 CMS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把“技术实力”页面的 21 条静态技术成果接入 Django CMS，让后台人员可以维护并发布这些内容。

**Architecture:** Django `core` 新增独立 `TechnicalAchievement` 内容模型，沿用现有发布状态、图片解析、Admin 和只读站点内容 API；Vue 内容仓库增加 `technicalAchievements`，技术实力轮播仅替换数据来源并保留现有交互与静态回退。

**Tech Stack:** Django 6、SQLite、Django Admin/SimpleUI、Pillow、Vue 3、Vite、Node test。

## Global Constraints

- 保留工作区既有未提交修改；不得执行 reset、checkout、stash、clean、rebase。
- 后端子代理只修改 Django/Python、迁移和后端测试；前端子代理只修改 `frontend/src` 数据层、组件和前端测试。
- 不修改“资质及荣誉” `Honor` 数据、页面布局、GSAP 动画、响应式断点、新闻接口和询价接口。
- 技术实力 API 只返回 `published`；图片优先返回上传文件，其次返回 `legacy_image_path`。
- 迁移和运行时 seed 使用稳定 key 幂等，不覆盖已有后台人员修改。
- 生产代码遵循 TDD：先写失败测试，确认失败后再实现。

## 文件职责

- `core/models.py`：新增 `TechnicalAchievement`。
- `core/services/content_query.py`：查询已发布技术成果并放入聚合对象。
- `core/cms_api.py`：序列化 `technicalAchievements`。
- `core/admin.py`：注册中文技术成果 Admin。
- `core/content_seed.py`、`core/management/commands/seed_site_content.py`：支持运行时幂等种子。
- `core/migrations/0011_technical_achievements.py`：创建表并导入现有 21 条数据。
- `core/tests_technical_achievements.py`、`core/tests_content_services.py`、`core/tests_cms_api.py`：后端契约测试。
- `frontend/src/data/siteContent.js`、`frontend/src/data/cmsContent.js`：新增内容字段及旧 API/失败回退。
- `frontend/src/components/HonorsPage.vue`：技术实力轮播读取共享 CMS 内容。
- `frontend/src/data/cmsContent.test.js`、`frontend/src/components/HonorsPage.cms.test.js`：前端数据和接入测试。

---

### Task 1: 后端模型、迁移和初始数据

**Files:**
- Modify: `core/models.py`
- Modify: `core/content_seed.py`
- Create: `core/migrations/0011_technical_achievements.py`
- Create: `core/tests_technical_achievements.py`

**Interfaces:**
- Produces `TechnicalAchievement` with `key`, `title`, `category`, `description`, `ratio`, `image`, `legacy_image_path`, inherited status/order/audit fields.
- `image` uploads use `technology/`; default seed uses existing `/cable-assets/technology/tech-01.jpg` through `tech-21.jpg` paths.

- [ ] 写失败测试：验证模型字段、唯一 key、默认 ratio/category、上传图片优先、旧路径回退，以及 21 条 seed 数据可重复执行。
- [ ] 运行 `./.venv/Scripts/python.exe manage.py test core.tests_technical_achievements -v 2`，确认因模型/迁移未实现而失败。
- [ ] 实现模型及 `0007` 前向迁移。迁移使用 `apps.get_model` 和稳定 key 的 `get_or_create`，不得修改已有迁移。
- [ ] 在 `core/content_seed.py` 增加与前端 21 条数据一致的 `TECHNICAL_ACHIEVEMENTS`，并在迁移中冻结同一批字段。
- [ ] 运行 `makemigrations --check --dry-run`、聚焦测试和 `manage.py check`，确认通过。

### Task 2: 后端查询、API、Admin 和运行时 seed

**Files:**
- Modify: `core/services/content_query.py`
- Modify: `core/cms_api.py`
- Modify: `core/admin.py`
- Modify: `core/management/commands/seed_site_content.py`
- Modify: `core/tests_content_services.py`
- Modify: `core/tests_cms_api.py`
- Modify: `core/tests_seed_command.py`
- Modify: `core/tests_cms_admin.py`

**Interfaces:**
- `PublishedContent.technical_achievements` is an ordered list of published `TechnicalAchievement` objects.
- API field `technicalAchievements` is always present in the new backend response.

- [ ] 写失败测试：已发布过滤、`sort_order, pk` 稳定排序、API camelCase 字段/ratio/image、Admin 注册和运行时 seed 幂等。
- [ ] 运行聚焦 Django 测试确认失败。
- [ ] 实现查询和 API 序列化；更新 `updatedAt` 聚合时间；保留既有顶层字段和接口行为。
- [ ] 实现技术成果 Admin：列表显示 key/title/category/缩略图/status/sort_order/更新时间，分类和状态筛选，key/title/category/description 搜索，沿用 `CmsAdminMixin` 权限和图片预览。
- [ ] 将 runtime seed 增加 `TechnicalAchievement`，默认模式不覆盖现有记录；更新 seed 统计测试预期。
- [ ] 运行 `manage.py test core.tests_technical_achievements core.tests_content_services core.tests_cms_api core.tests_cms_admin core.tests_seed_command -v 2`、`manage.py check` 和迁移检查。

### Task 3: 前端 CMS 映射和技术实力轮播接入

**Files:**
- Modify: `frontend/src/data/siteContent.js`
- Modify: `frontend/src/data/cmsContent.js`
- Modify: `frontend/src/components/HonorsPage.vue`
- Modify: `frontend/src/data/cmsContent.test.js`
- Create: `frontend/src/components/HonorsPage.cms.test.js`

**Interfaces:**
- `siteContent.content.technicalAchievements` is an array of records shaped as `{ key, title, category, description, image, ratio }`.
- Missing `technicalAchievements` in an otherwise valid old API payload maps to the static `technologyGallery`; an explicitly returned empty array remains empty.

- [ ] 写失败测试：新 API record 替换技术实力、旧 API 缺字段继续静态回退、合法空数组不恢复静态内容、`HonorsPage.vue` 不再直接遍历 `technologyGallery`。
- [ ] 运行 `node --test frontend/src/data/cmsContent.test.js frontend/src/components/HonorsPage.cms.test.js`，确认失败。
- [ ] 将静态技术数据加入默认内容，更新校验/映射/回退；把 CMS `key` 映射为组件 `id`，清理无效空标题或图片记录时保持现有组件安全。
- [ ] 在 `HonorsPage.vue` 使用计算属性 `technicalAchievements`，技术轮播的长度、位置、按钮、自动播放和 `aria-setsize` 全部基于该数组；不改 CSS/DOM 结构和动画参数。
- [ ] 运行前端聚焦测试和 `cmd /c npm.cmd --prefix frontend run build`。

### Task 4: 主 Agent 集成验收

**Files:**
- Verify all files from Tasks 1–3.
- Create: `docs/superpowers/qa/2026-08-24-technical-strength-cms-qa.md`

- [ ] 检查 `git diff`，确认没有越过子代理边界的无关改动。
- [ ] 运行 `./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run`、`manage.py check`、`manage.py test -v 2`。
- [ ] 运行 `node --test frontend/src/data/*.test.js frontend/src/components/*.test.js` 和 `cmd /c npm.cmd --prefix frontend run build`。
- [ ] 用 Django shell/API 记录技术成果数量、排序、发布过滤和图片地址；确认 `/api/site-content/` 返回 `technicalAchievements`。
- [ ] 检查 `/admin/` 的“技术实力成果”注册信息；不宣称未进行的浏览器视觉验收。
- [ ] 写 QA 报告，列出命令、退出码、测试数量、遗留风险和后台使用方式。
