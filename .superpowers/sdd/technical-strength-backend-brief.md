# 技术实力 CMS 后端任务简报

先阅读本文件。你负责本项目技术实力 CMS 的全部 Django 后端实现；前端由后续子代理负责。

## 目标

把现有 `frontend/src/data/technologyGallery.js` 中的 21 条技术成果接入 Django CMS，支持后台维护、发布、排序、图片上传，并让 `GET /api/site-content/` 返回 `technicalAchievements`。

## 允许修改

- `core/models.py`
- `core/content_seed.py`
- `core/services/content_query.py`
- `core/cms_api.py`
- `core/admin.py`
- `core/management/commands/seed_site_content.py`
- 新增 `core/migrations/0011_technical_achievements.py`
- 新增/修改后端测试：`core/tests_technical_achievements.py`、`core/tests_content_services.py`、`core/tests_cms_api.py`、`core/tests_cms_admin.py`、`core/tests_seed_command.py`

禁止修改 Vue、CSS、前端静态资源、`.codex/` 配置和无关业务代码。不要 reset、checkout、stash、clean、rebase，不要覆盖其他已有工作区修改，不要提交文件。

## 既有约定

- 继续继承 `OrderedPublishedContent`，状态值为 `draft`、`published`、`offline`，排序按 `sort_order, pk`。
- 图片解析必须沿用 `core.services.image_url.resolve_image_url()`：上传文件优先，其次 `legacy_image_path`，否则空字符串。
- Admin 继续使用 `CmsAdminMixin`，它已经提供状态权限限制、审计和图片缩略图。
- 站点 API 已有 camelCase 聚合结构，必须保留现有字段和行为，只新增 `technicalAchievements`。
- 迁移必须是新增前向迁移，不修改既有迁移；初始数据使用稳定 key `get_or_create`，不覆盖已存在记录。
- 运行时 `seed_site_content` 的默认模式不能覆盖人工修改；`--fill-empty`、`--replace` 语义必须保持一致。

## 模型契约

新增模型 `TechnicalAchievement`，字段：

- `key`: `CharField(max_length=80, unique=True)`，中文名“标识”。
- `title`: `CharField(max_length=200)`，中文名“技术成果名称”。
- `category`: `CharField(max_length=50, blank=True, default='')`，中文名“成果分类”。
- `description`: `TextField(blank=True, default='')`，中文名“说明”。
- `ratio`: `DecimalField(max_digits=6, decimal_places=4, default=1)`，最小值为正数，中文名“图片比例”。API 输出普通 JSON number。
- `image`: `ImageField(upload_to='technology/', max_length=500, blank=True, default='')`。
- `legacy_image_path`: `CharField(max_length=500, blank=True, default='')`。
- 继承状态、排序、创建时间和更新时间。
- `Meta.verbose_name = '技术实力成果'`，`verbose_name_plural = '技术实力成果'`，声明 `publish_technicalachievement` 权限。

## 初始数据

以现有前端数组为准，导入 21 条：

- `digital-inspection-platform`、`digital-testing-system`、`process-traceability-platform`：分类“平台系统”，图片 tech-01.jpg 至 tech-03.jpg。
- `standard-fireproof-cable`、`standard-overhead-cable`、`standard-low-smoke-cable`、`standard-flame-retardant-cable`：分类“企业标准”，图片 tech-04.jpg 至 tech-07.jpg。
- `patent-pu-coating` 至 `patent-high-temperature-corrosion-resistant`：分类“专利成果”，图片 tech-08.jpg 至 tech-21.jpg。
- 标题、ratio 必须逐条保持 `frontend/src/data/technologyGallery.js` 当前值；`legacy_image_path` 为 `/cable-assets/technology/tech-NN.jpg`；默认 `published`，sort_order 从 0 连续递增。

## API 契约

`PublishedContent` 增加 `technical_achievements`。查询只取 `status='published'`，排序 `sort_order, pk`。

`/api/site-content/` 增加：

```json
"technicalAchievements": [
  {
    "key": "standard-low-smoke-cable",
    "title": "无卤低烟交联聚烯烃绝缘阻燃电缆企业标准",
    "category": "企业标准",
    "description": "",
    "image": "/cable-assets/technology/tech-06.jpg",
    "ratio": 0.707
  }
]
```

`updatedAt` 必须把技术成果的 `updated_at` 纳入最大值计算。缺数据库/异常处理沿用当前 API，不改变其他字段。

## TDD 验收

1. 先写测试并运行，确认因模型/API/Admin/seed 尚未实现而正确失败；不要先写生产代码。
2. 实现最小代码后运行聚焦测试并修复。
3. 至少运行：

```powershell
./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
./.venv/Scripts/python.exe manage.py check
./.venv/Scripts/python.exe manage.py test core.tests_technical_achievements core.tests_content_services core.tests_cms_api core.tests_cms_admin core.tests_seed_command -v 2
```

4. 在报告文件 `E:/Codex-Space/Web-Building-D/.superpowers/sdd/technical-strength-backend-report.md` 写明：修改文件、RED 命令及失败原因、GREEN 命令及结果、迁移编号、seed 数量、API 示例和遗留风险。

## 返回格式

完成后只需返回：`DONE` 或 `DONE_WITH_CONCERNS`，附一句测试摘要和报告文件路径。不要提交文件。
