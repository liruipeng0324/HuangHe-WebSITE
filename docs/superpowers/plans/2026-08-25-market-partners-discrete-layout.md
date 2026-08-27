# 合作伙伴离散模块化布局实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将市场页合作伙伴拼图改造成可由 Django CMS 管理、可自动扩展和重排的离散合作伙伴模块墙。

**Architecture:** 新增独立的 `Partner` 发布内容模型，复用现有 CMS 图片资产、发布状态、排序和 `/api/site-content/` 契约。前端把合作伙伴作为独立数据集合渲染，使用不依赖固定坐标的可换行离散布局；新增内容由浏览器自动重排并撑开容器。

**Tech Stack:** Django ORM/migrations/admin, Django `JsonResponse`, Vue 3 `<script setup>`, existing `useSiteContent`, CSS flex/grid, Node test runner, Django TestCase, Vite.

## Global Constraints

- 不修改现有产品、新闻、荣誉、页面区块和首页屏幕的数据契约。
- 继续使用 `schemaVersion: 1` 和 `/api/site-content/`，只增加 `partners` 顶层集合。
- 合法的 CMS 空数组必须保持为空；接口失败、非 2xx 或结构无效时才使用静态回退。
- 合作伙伴布局不得使用 `position: absolute`、固定坐标、固定行数或固定高度。
- 新增合作伙伴必须通过自然换行/重排获得可见位置，不能覆盖已有模块。
- 首批 14 张图片来自 `电缆素材照片/合作企业`，现有 JPG 兼容资源保留，不在本任务删除。
- 保留当前工作区已有改动，不 reset、checkout、clean 或提交无关内容。

---

### Task 1: 建立 Partner 数据模型和首批素材

**Files:**
- Create: `core/migrations/0014_partner.py`
- Create: `core/migrations/0015_partner_asset_refresh.py`
- Modify: `core/models.py`
- Modify: `core/content_seed.py`
- Modify: `core/management/commands/seed_site_content.py`
- Create: `frontend/public/cable-assets/partners/*.png`（14 张企业 logo）
- Test: `core/tests_partners.py`

**Interfaces:**
- `Partner` extends `CmsImageAssetMixin` and `OrderedPublishedContent`.
- Fields are `key`, `name`, `description`, `image`, and `legacy_image_path`, plus inherited publication/order/audit fields.
- `PARTNERS` exposes fourteen seed records with stable keys for the seven existing and seven newly identified enterprise logos.
- Uploaded `image` takes precedence over `legacy_image_path` through the existing `resolve_image_url` behavior.

- [ ] **Step 1: Write failing model and seed tests**

Add tests that assert the model fields, unique key behavior, the fourteen runtime seed entries, and that legacy paths point to `/cable-assets/partners/`.

```python
class PartnerModelTests(TestCase):
    def test_partner_has_publishable_ordered_image_fields(self):
        partner = Partner.objects.create(
            key='state-grid',
            name='国家电网',
            legacy_image_path='/cable-assets/partners/国家电网.jpg',
            status='published',
            sort_order=1,
        )
        self.assertEqual(partner.name, '国家电网')
        self.assertEqual(resolve_image_url(partner), '/cable-assets/partners/国家电网.jpg')

    def test_seed_data_contains_the_fourteen_partner_assets(self):
        self.assertEqual(
            [item['key'] for item in content_seed.PARTNERS],
            ['baowu', 'state-grid', 'national-energy', 'powerchina', 'china-unicom', 'energy-china', 'petrochina'],
        )
        self.assertTrue(all(item['image'].startswith('/cable-assets/partners/') for item in content_seed.PARTNERS))
```

- [ ] **Step 2: Run the focused backend tests and verify the expected failure**

Run:

```powershell
.venv/Scripts/python.exe manage.py test core.tests_partners -v 2
```

Expected: FAIL because `Partner` and `PARTNERS` do not exist yet.

- [ ] **Step 3: Implement the model, migration, runtime seed data, and copy binary assets**

Add the model:

```python
class Partner(CmsImageAssetMixin, OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    name = models.CharField('企业名称', max_length=200)
    description = models.TextField('说明', blank=True, default='')
    image = models.ImageField('图片', upload_to='partners/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')

    class Meta:
        ordering = ['sort_order', 'pk']
        verbose_name = '合作伙伴'
        verbose_name_plural = '合作伙伴'
        permissions = [('publish_partner', 'Can publish partner')]
```

Create migrations `0014_partner.py` and `0015_partner_asset_refresh.py`. They must create `Partner`, refresh the seven existing default paths only when they still point to the old JPG defaults, and insert the seven newly identified published records with stable sort order. Extend `core/content_seed.py` and the runtime seed command so fresh/repair runs also create or fill all fourteen records without overwriting manual values in default mode. Copy the fourteen source images from `电缆素材照片/合作企业` to `frontend/public/cable-assets/partners` without deleting the source directory.

- [ ] **Step 4: Run the focused backend tests and verify green**

Run:

```powershell
.venv/Scripts/python.exe manage.py test core.tests_partners -v 2
```

Expected: model, image fallback, and seed data tests pass.

---

### Task 2: Wire Partner through query, API, admin, and seed coverage

**Files:**
- Modify: `core/services/content_query.py`
- Modify: `core/cms_api.py`
- Modify: `core/admin.py`
- Modify: `core/tests_cms_api.py`
- Modify: `core/tests_content_services.py`
- Modify: `core/tests_cms_admin.py`
- Modify: `core/tests_seed_command.py`
- Modify: `core/tests_api_security.py` only if its exact CMS model allowlist requires the new model

**Interfaces:**
- `PublishedContent.partners` is an ordered list of published `Partner` instances.
- `get_published_partners()` returns `Partner.objects.filter(status='published').order_by('sort_order', 'pk')`.
- `_serialize_partner(partner)` returns exactly `key`, `name`, `description`, `image`, and `imageMeta`.
- API payload adds `'partners': [...]`; `updatedAt` includes partner timestamps.
- `PartnerAdmin` supports thumbnail, status, sorting, search by key/name, and the existing CMS publish permission mixin.

- [ ] **Step 1: Write failing API, query, admin, and seed regression tests**

Add assertions for published-only filtering and stable order, uploaded-image precedence, exact serialized keys, API envelope inclusion, admin registration, and seed idempotency. Extend existing exact envelope expectations with `partners` and existing seed count dictionaries with `partners: 14`.

```python
def test_partner_returns_published_records_in_stable_order(self):
    first = Partner.objects.create(key='first', name='第一家', status='published', sort_order=1)
    Partner.objects.create(key='draft', name='草稿', status='draft', sort_order=0)
    second = Partner.objects.create(key='second', name='第二家', status='published', sort_order=1)

    content = query_published_content()

    self.assertEqual([item.key for item in content.partners], [first.key, second.key])
```

- [ ] **Step 2: Run backend focused tests and verify the expected failure**

Run:

```powershell
.venv/Scripts/python.exe manage.py test core.tests_cms_api core.tests_content_services core.tests_cms_admin core.tests_seed_command -v 2
```

Expected: FAIL because the API envelope, query dataclass, admin registry, and seed counts do not yet include partners.

- [ ] **Step 3: Implement the CMS wiring**

Import `Partner`, add `partners` to `PublishedContent`, query the published ordered records, serialize the five-field partner contract, add partner timestamps to `updatedAt`, append the `partners` collection to the payload, register `PartnerAdmin`, and extend runtime seed handling.

- [ ] **Step 4: Run focused backend tests and verify green**

Run the same focused command. Expected: all partner API, query, admin, and seed tests pass with no regressions.

---

### Task 3: Add the frontend CMS contract and fallback data

**Files:**
- Modify: `frontend/src/data/siteContent.js`
- Modify: `frontend/src/data/cmsContent.js`
- Modify: `frontend/src/data/cmsContent.test.js`
- Modify: `frontend/src/data/siteContent.test.js`

**Interfaces:**
- `defaultSiteContent.partners` contains the fourteen local partner records.
- `partners` is an array in `contentTypes` and in `mapCmsContent`.
- Fallback cloning preserves the array without sharing mutable references.
- A valid CMS `partners: []` remains empty; malformed/missing partners causes the existing fallback behavior.

- [ ] **Step 1: Write failing frontend contract tests**

Add tests for the exact seven local paths, CMS mapping, valid empty-array preservation, and fallback cloning.

```javascript
assert.deepEqual(result.content.partners, payload.partners)
assert.deepEqual(fallback.content.partners.map((item) => item.key), [
  'baowu', 'state-grid', 'national-energy', 'powerchina', 'china-unicom', 'energy-china', 'petrochina',
])
```

- [ ] **Step 2: Run the focused frontend tests and verify the expected failure**

Run from `frontend`:

```powershell
node --test src/data/cmsContent.test.js src/data/siteContent.test.js
```

Expected: FAIL because `partners` is not part of the current static or CMS content shape.

- [ ] **Step 3: Implement the frontend data contract**

Add a `partners` array to `defaultSiteContent`, add `partners: 'array'` to `contentTypes`, clone it in `createFallbackContent`, and map `payload.partners` in `mapCmsContent` without changing the valid-empty semantics of the existing loader.

- [ ] **Step 4: Run focused frontend tests and verify green**

Run the same focused command. Expected: all content-loader and static-content tests pass.

---

### Task 4: Replace the partner sheet with a discrete responsive module wall

**Files:**
- Modify: `frontend/src/components/MarketPartners.vue`
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/InternalPage.vue` only if reveal selectors need to target the new collection
- Create: `frontend/src/components/market-partners.test.js`
- Modify: `frontend/src/components/task6-static.test.js`
- Modify: `frontend/src/components/internal-page-reveal-motion.test.js` only if selector assertions change

**Interfaces:**
- `MarketPartners.vue` consumes `useSiteContent().content.partners`.
- Every partner renders one semantic `figure.market-partner-card` with one `img` and `alt` from `name`; the logo image supplies the visible enterprise name, so no duplicate card caption is rendered.
- The empty collection renders an accessible empty state instead of silently restoring the legacy sheet.
- No `market-partners.png` reference remains in the component.
- CSS keeps the heading and wall relationship but changes the right side to a content-driven, wrapping discrete layout.

- [ ] **Step 1: Write failing component and CSS contract tests**

Assert that the component imports/uses `useSiteContent`, loops over partners, renders `market-partner-card`, does not reference the legacy sheet, and has no absolute positioning. Assert CSS includes wrapping/content-driven rules and responsive breakpoints, and does not force a fixed partner sheet aspect ratio.

```javascript
assert.match(source, /useSiteContent/)
assert.match(source, /v-for=.*partner/)
assert.match(source, /market-partner-card/)
assert.doesNotMatch(source, /market-partners\.png/)
assert.doesNotMatch(style, /\.market-partner-logo-sheet\s*\{[^}]*aspect-ratio/s)
assert.match(style, /market-partner-grid[\s\S]*flex-wrap:\s*wrap/)
```

- [ ] **Step 2: Run the focused frontend component tests and verify the expected failure**

Run:

```powershell
node --test src/components/market-partners.test.js src/components/task6-static.test.js
```

Expected: FAIL because the component still renders one legacy image and the old CSS contract remains.

- [ ] **Step 3: Implement the discrete layout**

Use `<script setup>` with `const siteContent = useSiteContent()` and a computed `partners` array. Render the heading beside a compact `market-partner-grid` whose cards use natural wrapping, a minimum readable width, a content-driven height, and `object-fit: contain`; do not render duplicate visible text captions under logos. Use `flex-wrap` or an equivalent auto-placement layout; do not use absolute coordinates. Keep the current section background and heading visual language. Add desktop, narrow-desktop, and mobile rules so adding another item increases the wall height instead of overlaying an existing card.

- [ ] **Step 4: Run focused component tests and verify green**

Run the same focused command. Expected: all component/static contracts pass.

---

### Task 5: Full verification and multi-resolution acceptance

**Files:**
- Verify only; no additional source changes expected unless a failing test identifies a scoped regression.

- [ ] **Step 1: Run backend checks**

```powershell
.venv/Scripts/python.exe manage.py makemigrations --check
.venv/Scripts/python.exe manage.py test core -v 2
```

Expected: no pending model changes and all Django tests pass.

- [ ] **Step 2: Run frontend release checks**

From `frontend`:

```powershell
cmd /c npm.cmd run check:release
```

Expected: all frontend tests pass and Vite build succeeds.

- [ ] **Step 3: Verify API, routes, and partner assets over HTTP**

Check `/market/`, `/api/site-content/`, the fourteen `/static/cable-assets/partners/*.png` files, and all existing internal routes. Every current asset and route must return HTTP 200; the API must contain `partners` with the fourteen seeded entries.

- [ ] **Step 4: Verify responsive geometry in the browser**

At 1440px, 1280px, 1100px, 901px, 430px, 393px, and 360px verify that all current cards remain visible, no horizontal overflow occurs, and adding a temporary eighth published record creates a new visible position while increasing the container height. Remove only the temporary test record after verification; do not delete user data.

- [ ] **Step 5: Review the final diff**

Run `git diff --check` and `git status --short`. Confirm only the scoped model/API/admin/seed/frontend/spec/plan/assets files changed; do not commit or clean unrelated worktree changes.
