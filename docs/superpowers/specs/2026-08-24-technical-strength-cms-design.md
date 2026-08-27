# 技术实力内容 CMS 设计规范

## 目标

将“荣誉资质”页面第二部分“技术实力”的 21 条平台、企业标准和专利成果从前端静态数组迁移到 Django CMS，使公司人员能够在 Django Admin 中上传图片、调整顺序、修改标题和发布状态，而不需要修改代码。

## 当前问题

- `Honor` 模型只覆盖“资质及荣誉”部分。
- `frontend/src/data/technologyGallery.js` 直接保存技术实力数据。
- `HonorsPage.vue` 的技术实力轮播直接遍历 `technologyGallery`。
- 现有 `/api/site-content/` 没有技术实力字段。

## 方案

新增 `TechnicalAchievement` 模型，独立于 `Honor`。它使用现有 `OrderedPublishedContent` 的草稿、已发布、已下线状态和稳定排序规则，字段如下：

- `key`：稳定英文标识，唯一；对象创建后在后台只读。
- `title`：成果名称。
- `category`：成果分类，默认允许平台系统、企业标准、专利成果及后续扩展值。
- `description`：后台说明，可为空。
- `ratio`：证书图片展示宽高比，保留现有轮播布局比例。
- `image`：Django Media 上传图片，目录为 `technology/`。
- `legacy_image_path`：迁移期间保留的 `/cable-assets/technology/...` 地址。
- `status`、`sort_order`、`created_at`、`updated_at`：沿用现有 CMS 约定。

上传图片优先于旧静态路径；两者都为空时 API 返回空字符串。公开 API 只返回已发布数据，按 `sort_order, pk` 排序。

## API 契约

`GET /api/site-content/` 顶层新增 `technicalAchievements` 数组，每项返回：

```json
{
  "key": "standard-low-smoke-cable",
  "title": "无卤低烟交联聚烯烃绝缘阻燃电缆企业标准",
  "category": "企业标准",
  "description": "",
  "image": "/cable-assets/technology/tech-06.jpg",
  "ratio": 0.707
}
```

旧后端没有该字段时，前端继续使用现有静态技术实力数据；新后端明确返回空数组时，前端尊重空数组，不重新显示已下线内容。

## 数据迁移和后台

- 新增前向迁移，不修改既有迁移。
- 将现有 21 条技术实力数据以稳定 `key` 幂等导入，默认 `published`，图片先使用 `legacy_image_path`，不复制或删除现有静态素材。
- 运行时 `seed_site_content` 命令同步支持这 21 条记录，默认模式不覆盖后台人员修改。
- Django Admin 注册“技术实力成果”，支持中文列表、分类和状态筛选、标题/标识/说明搜索、缩略图预览和排序编辑。

## 前端接入

扩展现有 CMS 数据加载器和默认内容，新增 `technicalAchievements` 映射。`HonorsPage.vue` 的技术实力轮播改为使用 CMS 数据，并将 API 的 `key` 映射为当前组件使用的 `id`；保留现有 `ratio`、键盘操作、自动播放、GSAP 和响应式结构。技术实力接口失败或旧接口缺字段时使用静态兜底。

## 测试验收

- 后端：模型字段与约束、排序、上传图片优先、旧路径回退、迁移幂等、运行时 seed、Admin 注册、发布过滤和 API 字段测试通过。
- 前端：有效 API 替换技术实力内容、旧响应兼容、合法空数组、失败回退、轮播仍使用共享数据源的 Node 测试通过。
- 集成：Django `check`、`makemigrations --check --dry-run`、后端测试、前端 Node 测试和 Vite 构建通过。
- 不修改“资质及荣誉”数据、现有页面布局、动画、路径和其他业务接口。
