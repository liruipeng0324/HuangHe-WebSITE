# CMS Task 3 报告：只读聚合 API

## 结果

DONE。新增 `GET /api/site-content/`，只返回已发布内容和启用的公司亮点；保留现有新闻、询价 views 及测试不变。未执行任何 Git 操作。

## TDD 证据

### RED

先新增 `core/tests_cms_api.py`，未新增生产实现时运行：

```text
.\.venv\Scripts\python.exe manage.py test core.tests_cms_api -v 2
```

结果：失败；11 个测试均因 `/api/site-content/` 尚未注册而得到 404（四个写方法子测试合计 14 个断言失败），没有测试导入或解析错误。

### GREEN

新增 `core/cms_api.py` 和 URL 路由后运行同一命令：

```text
Ran 11 tests ... OK
```

实现要点：顶层字段严格为 `schemaVersion`、`updatedAt`、`companyProfile`、`productCatalog`、`applicationScenarios`、`productCategories`、`honors`、`pageSections`；集合按 `sort_order, pk` 排序；关系只保留已发布产品及已发布的场景/分类；图片统一经过 `resolve_content_image()`；缺少 `main` 公司资料和 `DatabaseError` 分别返回固定 503；POST/PUT/PATCH/DELETE 返回 405。

## JSON 示例

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-08-11T06:00:00+00:00",
  "companyProfile": {
    "name": "武汉市黄鹤电线电缆一厂有限公司",
    "englishName": "Wuhan Huanghe Cable Factory Co., Ltd.",
    "intro": "专注电线电缆制造。",
    "address": "武汉市东西湖区",
    "hotline": "027-85858233",
    "email": "info@example.com",
    "highlights": ["电力电缆制造"]
  },
  "productCatalog": [
    {
      "key": "10kv-power-cable",
      "title": "10KV电力电缆",
      "voltage": "6/10kV",
      "summary": "输配电主干产品",
      "specification": "",
      "image": "/cable-assets/products/10kv.png",
      "isFeatured": true,
      "tags": ["输配电主干"],
      "featureList": ["稳定载流"],
      "scenarioKeys": ["power-transmission-projects"],
      "categoryKeys": ["power"]
    }
  ],
  "applicationScenarios": [
    {
      "key": "power-transmission-projects",
      "title": "输配电工程",
      "englishTitle": "Power Transmission Projects",
      "description": "输配电场景",
      "icon": "⚡",
      "image": "/cable-assets/application-scenarios/power.png",
      "relatedProductKeys": ["10kv-power-cable"]
    }
  ],
  "productCategories": [
    {
      "key": "power",
      "title": "电力电缆",
      "label": "主干供电",
      "note": "电力产品分类",
      "productKeys": ["10kv-power-cable"]
    }
  ],
  "honors": [
    {
      "key": "quality",
      "title": "质量管理",
      "year": 2025,
      "category": "管理体系",
      "description": "质量管理能力",
      "image": "/cable-assets/honors/quality.png"
    }
  ],
  "pageSections": {
    "about": {
      "profile": {
        "sectionKey": "profile",
        "title": "公司简介",
        "subtitle": "关于我们",
        "body": "正文",
        "image": "/cable-assets/pages/profile.png"
      }
    },
    "market": {},
    "contact": {}
  }
}
```

## 验证结果

```text
.\.venv\Scripts\python.exe manage.py test core.tests_cms_api core.tests -v 2
Ran 26 tests ... OK

.\.venv\Scripts\python.exe manage.py check
System check identified no issues (0 silenced).

.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
No changes detected
```

## 修改文件

- `core/cms_api.py`
- `core/tests_cms_api.py`
- `config/urls.py`
- `.superpowers/sdd/cms-task-3-report.md`

CONCERNS: 无。
