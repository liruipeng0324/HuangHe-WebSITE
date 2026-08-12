# 官网内容管理系统实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有 Django Admin 中建立结构化官网 CMS，并让 Vue 页面通过只读 API 使用已发布内容，同时保留静态数据作为故障回退。

**Architecture:** Django `core` 应用负责内容模型、权限、后台、迁移和公开只读 API；Vue 新增一个单例内容仓库，负责请求、校验、映射和回退。后端和前端按稳定 camelCase 契约解耦，现有新闻和询价接口保持兼容。

**Tech Stack:** Django 6、SQLite、Django Admin/SimpleUI、Pillow、Vue 3、Vite、Node test、GSAP。

## Global Constraints

- 保留当前未提交的 News CMS、新闻前端联动、商标、移动端和页面设计成果；不得回退他人改动。
- 不修改 `.codex/`、全局 Codex 配置或其他项目。
- 所有子代理显式使用 `gpt-5.6-luna`；不得静默替换为其他模型。
- 不改变现有公开路径、News API 字段集合、ContactInquiry CSRF 行为、Vue 视觉结构、GSAP 动画或响应式断点。
- 公开内容只能由 `GET` API 读取；所有公开写方法返回 HTTP 405。
- 草稿和已下线内容绝不能由公开 API 返回。
- 上传图片优先于 `legacy_image_path`；两者都不存在时返回空字符串。
- 前端仅在网络失败、非 2xx、非法 JSON 或契约无效时回退静态数据；CMS 明确返回的合法空集合不得被旧静态内容覆盖。
- 当前分支为 `codex/deepseek` 且工作区包含大量既有修改。子代理不得执行 reset、checkout、stash、clean、rebase，不得暂存或提交文件；主代理负责最终版本管理。
- 所有生产代码必须遵循 TDD：先写测试并确认按预期失败，再写最小实现并确认测试通过。

---

## 文件职责

- `core/models.py`：保留 `ContactInquiry`、`News`，新增 CMS 数据模型和稳定排序约束。
- `core/cms_images.py`：统一解析上传图片和旧静态图片地址。
- `core/cms_permissions.py`：发布权限常量、Admin 状态限制和用户组初始化辅助逻辑。
- `core/cms_api.py`：序列化 CMS 聚合响应，不承载写操作。
- `core/admin.py`：注册现有和新增模型，配置中文后台、内联、筛选及权限。
- `core/migrations/0004_*.py`：新增 CMS 表和自定义权限。
- `core/migrations/0005_*.py`：幂等创建用户组并导入冻结的首版网站内容。
- `core/migrations/0006_*.py`：仅为空的种子新闻补齐静态正文或图片，不覆盖后台编辑。
- `core/tests_cms_models.py`：模型、排序、关系和图片解析测试。
- `core/tests_cms_admin.py`：后台注册、表单、状态权限和用户组测试。
- `core/tests_cms_api.py`：聚合 API 契约、过滤、排序、异常和方法限制测试。
- `config/urls.py`：注册 `/api/site-content/`，保持现有路由。
- `frontend/src/data/siteContent.js`：保留静态基线并导出可供合并的默认结构。
- `frontend/src/data/cmsContent.js`：API 契约校验、映射、缓存和静态回退。
- `frontend/src/data/cmsContent.test.js`：CMS 数据加载和回退测试。
- `frontend/src/composables/useSiteContent.js`：向 Vue 组件提供单例响应式 CMS 内容。
- 明确列出的 Vue 消费组件：只改数据来源，不改布局和动画。

---

### Task 1: 后端 CMS 模型、图片解析和数据库迁移

**Files:**
- Modify: `core/models.py`
- Create: `core/cms_images.py`
- Create: `core/tests_cms_models.py`
- Create: `core/migrations/0004_content_cms_models.py`

**Interfaces:**
- Consumes: 现有 `News`、`ContactInquiry` 和 `MEDIA_URL` 配置。
- Produces: `CompanyProfile`, `CompanyHighlight`, `ApplicationScenario`, `Product`, `ProductTag`, `ProductFeature`, `ProductCategory`, `ScenarioProduct`, `CategoryProduct`, `Honor`, `PageSection`, `resolve_content_image(instance) -> str`。

- [ ] **Step 1: 编写失败的模型契约测试**

在 `core/tests_cms_models.py` 中覆盖以下真实行为：

```python
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError
from django.test import TestCase, override_settings

from .cms_images import resolve_content_image
from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyProfile,
    PageSection,
    Product,
    ProductCategory,
    ScenarioProduct,
)


class CmsModelTests(TestCase):
    def test_stable_keys_and_page_sections_are_unique(self):
        CompanyProfile.objects.create(key='main', name='黄鹤电缆')
        with self.assertRaises(IntegrityError):
            CompanyProfile.objects.create(key='main', name='重复资料')
        PageSection.objects.create(page_key='about', section_key='profile', title='公司简介')
        with self.assertRaises(IntegrityError):
            PageSection.objects.create(page_key='about', section_key='profile', title='重复区块')

    def test_ordered_through_models_keep_explicit_order(self):
        scenario = ApplicationScenario.objects.create(key='power-grid', title='电网工程', status='published')
        category = ProductCategory.objects.create(key='power', title='电力电缆', status='published')
        later = Product.objects.create(key='later', title='后显示', status='published', sort_order=20)
        first = Product.objects.create(key='first', title='先显示', status='published', sort_order=10)
        ScenarioProduct.objects.create(scenario=scenario, product=later, sort_order=2)
        ScenarioProduct.objects.create(scenario=scenario, product=first, sort_order=1)
        CategoryProduct.objects.create(category=category, product=later, sort_order=2)
        CategoryProduct.objects.create(category=category, product=first, sort_order=1)
        self.assertEqual(list(scenario.scenario_products.values_list('product__key', flat=True)), ['first', 'later'])
        self.assertEqual(list(category.category_products.values_list('product__key', flat=True)), ['first', 'later'])

    @override_settings(MEDIA_URL='/media/')
    def test_uploaded_image_wins_then_legacy_then_empty(self):
        legacy = Product.objects.create(key='legacy', title='旧图', legacy_image_path='/cable-assets/legacy.png')
        empty = Product.objects.create(key='empty', title='无图')
        uploaded = Product.objects.create(
            key='uploaded',
            title='上传图',
            legacy_image_path='/cable-assets/old.png',
            image=SimpleUploadedFile('new.png', b'image', content_type='image/png'),
        )
        self.assertEqual(resolve_content_image(legacy), '/cable-assets/legacy.png')
        self.assertEqual(resolve_content_image(empty), '')
        self.assertTrue(resolve_content_image(uploaded).startswith('/media/products/'))
```

- [ ] **Step 2: 运行测试并确认按预期失败**

Run: `./.venv/Scripts/python.exe manage.py test core.tests_cms_models -v 2`

Expected: FAIL，原因是 CMS 模型或 `core.cms_images` 尚不存在，而不是导入语法错误。

- [ ] **Step 3: 实现最小模型和图片解析**

模型必须使用以下共同字段和约束：

```python
CONTENT_STATUS_CHOICES = [
    ('draft', '草稿'),
    ('published', '已发布'),
    ('offline', '已下线'),
]

class OrderedPublishedContent(models.Model):
    status = models.CharField('状态', max_length=20, choices=CONTENT_STATUS_CHOICES, default='draft')
    sort_order = models.PositiveIntegerField('排序值', default=0)
    created_at = models.DateTimeField('创建时间', auto_now_add=True)
    updated_at = models.DateTimeField('更新时间', auto_now=True)

    class Meta:
        abstract = True
```

关系模型必须定义唯一约束，并按 `sort_order, pk` 排序：

```python
class ScenarioProduct(models.Model):
    scenario = models.ForeignKey(ApplicationScenario, on_delete=models.CASCADE, related_name='scenario_products')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='scenario_links')
    sort_order = models.PositiveIntegerField('排序值', default=0)

    class Meta:
        ordering = ['sort_order', 'pk']
        constraints = [
            models.UniqueConstraint(fields=['scenario', 'product'], name='unique_scenario_product'),
        ]
```

图片解析函数必须精确遵守：

```python
def resolve_content_image(instance):
    image = getattr(instance, 'image', None)
    if image and getattr(image, 'name', ''):
        return image.url
    return str(getattr(instance, 'legacy_image_path', '') or '')
```

生成并检查 `0004_content_cms_models.py`，不得编辑已有 `0001`、`0002`、`0003`。

- [ ] **Step 4: 验证模型任务**

Run:

```powershell
./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
./.venv/Scripts/python.exe manage.py test core.tests_cms_models -v 2
./.venv/Scripts/python.exe manage.py check
```

Expected: 无待生成迁移；CMS 模型测试全部通过；系统检查无错误。

- [ ] **Step 5: 自审并写报告**

确认没有覆盖现有 `News` 字段、排序和图片兼容代码。把修改文件、测试命令、结果和遗留风险写入 `.superpowers/sdd/cms-task-1-report.md`，返回 `DONE` 或 `DONE_WITH_CONCERNS`。

---

### Task 2: 初始内容、权限分层和 Django Admin

**Files:**
- Modify: `core/admin.py`
- Create: `core/cms_permissions.py`
- Create: `core/tests_cms_admin.py`
- Create: `core/migrations/0005_seed_site_content_and_groups.py`
- Create: `core/migrations/0006_fill_empty_seed_news.py`
- Read only: `frontend/src/data/siteContent.js`, `frontend/src/data/newsData.js`

**Interfaces:**
- Consumes: Task 1 的全部 CMS 模型和稳定键。
- Produces: `can_publish(user, model) -> bool`, `allowed_status_choices(user, model) -> list[tuple[str, str]]`，以及三个幂等用户组。

- [ ] **Step 1: 编写失败的 Admin 和权限测试**

测试必须覆盖：

```python
from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import RequestFactory, TestCase

from .cms_permissions import allowed_status_choices
from .models import Product


class CmsAdminPermissionTests(TestCase):
    def test_cms_models_are_registered(self):
        self.assertIn(Product, admin.site._registry)

    def test_editor_can_only_choose_draft(self):
        user = get_user_model().objects.create_user('editor', password='test-password')
        user.groups.add(Group.objects.get(name='内容编辑员'))
        self.assertEqual(allowed_status_choices(user, Product), [('draft', '草稿')])

    def test_publisher_can_choose_every_status(self):
        user = get_user_model().objects.create_user('publisher', password='test-password')
        user.groups.add(Group.objects.get(name='内容发布员'))
        self.assertEqual(
            [value for value, _label in allowed_status_choices(user, Product)],
            ['draft', 'published', 'offline'],
        )
```

迁移测试还必须验证三组存在、重复初始化不重复、编辑组无删除权限、发布组拥有自定义发布权限、咨询组没有内容修改权限。

- [ ] **Step 2: 运行测试并确认失败**

Run: `./.venv/Scripts/python.exe manage.py test core.tests_cms_admin -v 2`

Expected: FAIL，原因是权限辅助模块、用户组或 Admin 注册尚不存在。

- [ ] **Step 3: 实现权限和后台**

内容模型在 `Meta.permissions` 中声明形如 `('publish_product', 'Can publish product')` 的发布权限。权限判断必须是：

```python
def can_publish(user, model):
    options = model._meta
    return user.is_superuser or user.has_perm(f'{options.app_label}.publish_{options.model_name}')


def allowed_status_choices(user, model):
    if can_publish(user, model):
        return list(model._meta.get_field('status').choices)
    return [('draft', '草稿')]
```

Admin 表单必须按请求用户限制 `status` 选项；非发布员编辑已发布内容时，保存不得把状态隐式改回草稿，而应禁止修改并显示明确表单错误。

用户组精确为：`内容编辑员`、`内容发布员`、`咨询处理员`。迁移只创建组和权限，不创建用户或密码。

冻结种子数据使用稳定 `key` 和 `get_or_create`；只创建缺失记录，不覆盖已有记录。`0006` 只填充种子新闻的空正文或空图片字段，已存在非空值时保持不变。

- [ ] **Step 4: 配置 Admin 可用性**

每个内容后台提供 `list_display`、`list_filter`、`search_fields`、`ordering` 和只读审计字段。产品标签、特点、场景关系和分类关系使用有序内联；图片使用只读缩略图方法；稳定 `key` 在对象创建后只读。

- [ ] **Step 5: 验证迁移和 Admin**

Run:

```powershell
./.venv/Scripts/python.exe manage.py migrate
./.venv/Scripts/python.exe manage.py test core.tests_cms_admin core.tests.NewsAdminTests -v 2
./.venv/Scripts/python.exe manage.py check
```

Expected: 迁移成功；CMS 与既有 News Admin 测试通过；系统检查无错误。

- [ ] **Step 6: 自审并写报告**

将种子记录数、用户组权限矩阵、修改文件和测试输出写入 `.superpowers/sdd/cms-task-2-report.md`。

---

### Task 3: CMS 聚合只读 API

**Files:**
- Create: `core/cms_api.py`
- Create: `core/tests_cms_api.py`
- Modify: `config/urls.py`
- Verify only: `core/views.py`, `core/tests.py`

**Interfaces:**
- Consumes: Task 1 模型、`resolve_content_image()` 和 Task 2 发布状态。
- Produces: `site_content(request) -> JsonResponse`，路由 `GET /api/site-content/`。

- [ ] **Step 1: 编写失败的 API 契约测试**

测试至少断言：

```python
class SiteContentApiTests(TestCase):
    def test_endpoint_returns_versioned_camel_case_contract(self):
        response = self.client.get('/api/site-content/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            set(response.json()),
            {
                'schemaVersion', 'updatedAt', 'companyProfile', 'productCatalog',
                'applicationScenarios', 'productCategories', 'honors', 'pageSections',
            },
        )

    def test_endpoint_excludes_draft_and_offline_records(self):
        Product.objects.create(key='visible', title='已发布', status='published')
        Product.objects.create(key='draft', title='草稿', status='draft')
        Product.objects.create(key='offline', title='下线', status='offline')
        keys = [item['key'] for item in self.client.get('/api/site-content/').json()['productCatalog']]
        self.assertEqual(keys, ['visible'])

    def test_endpoint_rejects_write_methods(self):
        for method in ('post', 'put', 'patch', 'delete'):
            with self.subTest(method=method):
                self.assertEqual(getattr(self.client, method)('/api/site-content/').status_code, 405)
```

同时覆盖上传图片优先、旧图回退、稳定排序、场景和分类关系只引用已发布产品、页面字典结构、缺少必需公司资料时 503、数据库异常不泄露内部消息。

- [ ] **Step 2: 运行测试并确认失败**

Run: `./.venv/Scripts/python.exe manage.py test core.tests_cms_api -v 2`

Expected: FAIL，原因是路由或 `site_content` 尚不存在。

- [ ] **Step 3: 实现只读聚合 API**

视图入口必须使用：

```python
@require_GET
def site_content(request):
    try:
        payload = build_site_content_payload()
    except RequiredContentMissing:
        return JsonResponse({'message': '网站内容尚未初始化'}, status=503)
    except DatabaseError:
        return JsonResponse({'message': '网站内容暂时不可用'}, status=503)
    return JsonResponse(payload)
```

顶层字段必须严格为：

```python
{
    'schemaVersion': 1,
    'updatedAt': updated_at,
    'companyProfile': company_profile,
    'productCatalog': products,
    'applicationScenarios': scenarios,
    'productCategories': categories,
    'honors': honors,
    'pageSections': {'about': {}, 'market': {}, 'contact': {}},
}
```

不得修改现有 `news_list`、`news_detail` 和 `contact_inquiry` 响应。

- [ ] **Step 4: 验证 API 和既有后端回归**

Run:

```powershell
./.venv/Scripts/python.exe manage.py test core.tests_cms_api core.tests -v 2
./.venv/Scripts/python.exe manage.py check
```

Expected: 新 API 测试和全部既有后端测试通过。

- [ ] **Step 5: 自审并写报告**

将最终 JSON 示例、路由、测试结果和风险写入 `.superpowers/sdd/cms-task-3-report.md`。

---

### Task 4: Vue CMS 数据仓库、契约校验和回退语义

**Files:**
- Create: `frontend/src/data/cmsContent.js`
- Create: `frontend/src/data/cmsContent.test.js`
- Create: `frontend/src/composables/useSiteContent.js`
- Modify: `frontend/src/data/siteContent.js`
- Verify only: `frontend/src/data/newsData.js`

**Interfaces:**
- Consumes: Task 3 的 `GET /api/site-content/` 契约。
- Produces: `loadSiteContent(fetchImpl = fetch) -> Promise<SiteContentState>`，`useSiteContent()` 单例响应式状态。

- [ ] **Step 1: 编写失败的数据加载测试**

```javascript
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadSiteContent, resetSiteContentCache } from './cmsContent.js'

test('valid CMS collections replace matching defaults', async () => {
  resetSiteContentCache()
  const result = await loadSiteContent(async () => ({
    ok: true,
    json: async () => ({
      schemaVersion: 1,
      updatedAt: '2026-08-11T06:00:00+00:00',
      companyProfile: { name: '后台公司', highlights: [] },
      productCatalog: [{ key: 'cms-product', title: '后台产品', scenarioKeys: [], categoryKeys: [] }],
      applicationScenarios: [],
      productCategories: [],
      honors: [],
      pageSections: { about: {}, market: {}, contact: {} },
    }),
  }))
  assert.equal(result.source, 'cms')
  assert.equal(result.content.productCatalog[0].key, 'cms-product')
  assert.deepEqual(result.content.applicationScenarios, [])
})

test('request failure preserves static defaults', async () => {
  resetSiteContentCache()
  const result = await loadSiteContent(async () => { throw new Error('offline') })
  assert.equal(result.source, 'fallback')
  assert.ok(result.content.productCatalog.length > 0)
})
```

还必须覆盖 HTTP 503、非法 JSON、错误版本、缺少顶层字段、重复调用只请求一次，以及“合法空数组不恢复旧静态内容”。

- [ ] **Step 2: 运行测试并确认失败**

Run: `node --test frontend/src/data/cmsContent.test.js`

Expected: FAIL，原因是加载模块尚不存在。

- [ ] **Step 3: 实现加载、校验、缓存和 Vue 封装**

加载结果统一为：

```javascript
{
  source: 'cms' | 'fallback',
  content: {
    companyProfile,
    productCatalog,
    applicationScenarios,
    productCategories,
    honors,
    pageSections,
  },
  error: null | Error,
}
```

缓存必须保存请求 Promise，确保并发组件只发出一次请求。`resetSiteContentCache()` 只为测试导出。校验失败时返回完整静态默认对象；校验成功时保留服务端合法空数组。

- [ ] **Step 4: 验证数据层**

Run:

```powershell
node --test frontend/src/data/cmsContent.test.js frontend/src/data/siteContent.test.js frontend/src/data/newsData.test.js
```

Expected: CMS、静态内容和新闻数据测试全部通过。

- [ ] **Step 5: 自审并写报告**

将缓存语义、回退矩阵、测试结果和修改文件写入 `.superpowers/sdd/cms-task-4-report.md`。

---

### Task 5: Vue 组件接入 CMS 内容

**Files:**
- Modify only as required: `frontend/src/App.vue`
- Modify only as required: `frontend/src/InternalPage.vue`
- Modify only as required: `frontend/src/components/SiteHeader.vue`
- Modify only as required: `frontend/src/components/SiteFooter.vue`
- Modify only as required: `frontend/src/components/ProductsHero.vue`
- Modify only as required: `frontend/src/components/ProductSystem.vue`
- Modify only as required: `frontend/src/components/ApplicationScenarios.vue`
- Modify only as required: `frontend/src/components/HonorsPage.vue`
- Modify/create focused static tests under `frontend/src/components/`

**Interfaces:**
- Consumes: Task 4 的 `useSiteContent()` 和现有静态对象形状。
- Produces: 组件使用 CMS 内容但保持原 DOM、类名、交互和静态回退。

- [ ] **Step 1: 为每个接入点编写失败测试**

测试必须验证组件不再直接把 CMS 管理内容绑定为不可替换的模块常量，而是从 `useSiteContent()` 获取；现有类名、菜单目标、产品筛选事件、荣誉轮播键盘行为和 GSAP 清理逻辑仍存在。

示例静态断言：

```javascript
test('ApplicationScenarios consumes shared CMS content without changing interaction contract', () => {
  const source = readFileSync(componentPath, 'utf8')
  assert.match(source, /useSiteContent/)
  assert.match(source, /emit\('select-scenario'/)
  assert.match(source, /application-scenarios-grid/)
})
```

- [ ] **Step 2: 运行聚焦测试并确认失败**

Run: `node --test frontend/src/components/*cms*.test.js`

Expected: FAIL，原因是组件尚未接入 `useSiteContent()`。

- [ ] **Step 3: 最小化接入组件**

只替换数据来源：

```javascript
const { content, ready } = useSiteContent()
const products = computed(() => content.productCatalog)
const applicationScenarios = computed(() => content.applicationScenarios)
```

模板中对计算属性保持 Vue 自动解包。不得重写组件 DOM、CSS 类名、动画时间线或现有导航路径。对于当前 CMS 契约未覆盖的复杂静态数据，继续使用原静态值。

- [ ] **Step 4: 运行前端完整验证**

Run:

```powershell
node --test frontend/src/data/*.test.js frontend/src/components/*.test.js
cmd /c npm.cmd --prefix frontend run build
```

Expected: 所有前端测试通过；Vite 构建成功；允许保留已知 chunk 大小警告，但不得出现新错误。

- [ ] **Step 5: 自审并写报告**

列出实际接入组件、保留静态的内容、测试数量、构建结果和视觉风险，写入 `.superpowers/sdd/cms-task-5-report.md`。

---

### Task 6: 集成验收和部署说明

**Files:**
- Modify: `PROJECT_HANDOFF.md`
- Modify: `.superpowers/sdd/progress.md`
- Create: `.superpowers/sdd/cms-final-qa-report.md`
- Modify only if verification proves necessary: `requirements.txt`

**Interfaces:**
- Consumes: Tasks 1–5 的完整实现。
- Produces: 可复现的部署、权限、媒体备份和验收记录。

- [ ] **Step 1: 验证依赖和迁移完整性**

Run:

```powershell
./.venv/Scripts/python.exe -m pip check
./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
./.venv/Scripts/python.exe manage.py migrate
./.venv/Scripts/python.exe manage.py check
./.venv/Scripts/python.exe manage.py test -v 2
```

Expected: 依赖一致、无待生成迁移、迁移成功、系统检查和后端测试通过。

- [ ] **Step 2: 验证前端完整回归**

Run:

```powershell
node --test frontend/src/data/*.test.js frontend/src/components/*.test.js
cmd /c npm.cmd --prefix frontend run build
```

Expected: 测试和生产构建通过。

- [ ] **Step 3: 本地接口和后台烟雾测试**

启动 Django 后检查：

- `/admin/` 登录页和 CMS 模型菜单可访问。
- `/api/site-content/` 返回 HTTP 200 和 `schemaVersion: 1`。
- `/api/news/` 保持现有结构。
- 上传媒体返回 `/media/...` 地址。
- 编辑员无法发布，发布员可以发布和下线。
- 草稿、下线内容不出现在公开 API。

- [ ] **Step 4: 浏览器响应式验收**

验证 `/`、`/about/`、`/products/`、`/market/`、`/honors/`、`/news/`、`/contact/`；桌面基线保持不变，并在 360px、390px、430px 检查横向溢出、菜单、触摸、焦点和减少动态效果。

- [ ] **Step 5: 更新交接和进度文档**

`PROJECT_HANDOFF.md` 必须记录：后台入口、三个用户组、迁移命令、生产 `/media/` 服务要求、数据库和媒体备份要求、静态回退边界。进度账本新增 CMS 各任务完成记录和精确测试结果。

- [ ] **Step 6: 输出最终 QA 报告**

`.superpowers/sdd/cms-final-qa-report.md` 必须包含所有命令、退出码、测试数量、浏览器视口、发现的问题、修复状态和未纳入第一版的内容。
