# 技术实力 CMS 前端任务简报

先阅读本文件。后端已完成 `TechnicalAchievement` 和 `GET /api/site-content/` 的 `technicalAchievements` 字段；你负责 Vue 数据层和技术实力轮播接入。

## 目标

让 `frontend/src/components/HonorsPage.vue` 的“技术实力”区域读取共享 CMS 内容；新后端数据可直接替换 21 条静态记录，旧后端缺少字段或请求失败时保持原静态展示。

## 允许修改

- `frontend/src/data/siteContent.js`
- `frontend/src/data/cmsContent.js`
- `frontend/src/components/HonorsPage.vue`
- `frontend/src/data/cmsContent.test.js`
- 新增 `frontend/src/components/HonorsPage.cms.test.js`

禁止修改 Django/Python/迁移、CSS、GSAP 动画参数、页面布局结构、路由和无关组件。不要 reset/checkout/stash/clean/rebase，不要提交文件，也不要覆盖其他工作区修改。

## 后端响应

`GET /api/site-content/` 新增：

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

## 数据语义

- `defaultSiteContent.technicalAchievements` 使用当前 `technologyGallery` 的全部 21 条数据，映射为 `{ key, title, category, description, image, ratio }`，不要改现有标题、图片或比例。
- 新 API 返回有效数组时使用该数组；返回明确空数组时保持空数组，不恢复静态数据，以尊重后台下线。
- 旧 API 在其他字段合法但没有 `technicalAchievements` 时，仅该字段回退静态技术成果，不能让整个 CMS 响应降级。
- 网络失败、非 2xx、非法 JSON 或版本不兼容时，整体继续使用现有静态内容。
- CMS 记录的 `key` 在 HonorsPage 中映射为当前轮播使用的 `id`；缺失/空标题或图片的记录过滤掉，避免渲染破坏。

## HonorsPage 约束

- 技术实力轮播的长度、位置计算、箭头、自动播放、键盘左右键、`aria-setsize` 和模板循环都基于共享的 `technicalAchievements` 数组。
- 保持当前模板 DOM、class、事件、GSAP、ResizeObserver、IntersectionObserver、减少动态效果和 CSS 不变；只替换数据来源和必要的计算属性。
- 不能继续让技术实力模板直接 `v-for="... in technologyGallery"` 或让长度函数固定读取 `technologyGallery.length`。

## TDD 验收

1. 先新增测试并运行 RED，确认新 CMS 内容测试会因缺少映射/组件接入而失败，再实现。
2. GREEN 后运行：

```powershell
node --test frontend/src/data/cmsContent.test.js frontend/src/components/HonorsPage.cms.test.js
cmd /c npm.cmd --prefix frontend run build
```

3. 报告写入 `E:/Codex-Space/Web-Building-D/.superpowers/sdd/technical-strength-frontend-report.md`，包含修改文件、RED/GREEN 命令、回退矩阵和构建结果。完成后返回 DONE 或 DONE_WITH_CONCERNS、测试摘要和报告路径。
