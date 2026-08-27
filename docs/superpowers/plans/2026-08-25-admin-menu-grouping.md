# Django Admin Menu Grouping Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the SimpleUI Django Admin sidebar into the website's confirmed top-navigation modules without changing models, URLs, APIs, or permissions.

**Architecture:** Keep menu data in a dedicated `config/admin_menu.py` module and expose it through `SIMPLEUI_CONFIG` in Django settings. Each leaf menu points to an existing admin URL and declares its `view_*` permission so SimpleUI can filter entries for the current user. Add focused configuration tests rather than changing business models.

**Tech Stack:** Django 6.0, SimpleUI, Python `unittest` via `manage.py test`.

## Global Constraints

- Use the confirmed modules: 首页、关于我们、产品中心、市场与服务、新闻资讯、荣誉资质、联系我们、系统管理、认证和授权。
- Keep existing admin URLs and model permissions unchanged.
- Do not change models, migrations, APIs, frontend files, or content data.
- Keep the existing SimpleUI dependency and configuration style.

---

### Task 1: Configure grouped admin navigation

**Files:**
- Create: `config/admin_menu.py`
- Modify: `config/settings.py`
- Create: `core/tests_admin_menu.py`

**Interfaces:**
- Produces `config.admin_menu.SIMPLEUI_CONFIG`, imported by `config.settings`.
- Each leaf menu has `name`, `icon`, `url`, and `permission`.

- [ ] **Step 1: Write the failing configuration tests**

Add tests that assert the exact top-level order, exact model-to-module mapping, existing admin URLs, and `view_*` permissions. The test must also assert `system_keep` is `False` so the old flat Core menu cannot reappear.

- [ ] **Step 2: Run the focused tests and verify they fail**

Run:

```powershell
.venv\Scripts\python.exe manage.py test core.tests_admin_menu -v 1
```

Expected: fail because `SIMPLEUI_CONFIG` and the grouped menu layout do not exist yet.

- [ ] **Step 3: Add the dedicated menu configuration**

Create `config/admin_menu.py` with the confirmed grouping. Use existing admin URLs:

```python
SIMPLEUI_CONFIG = {
    'system_keep': False,
    'menu_display': [
        '首页', '关于我们', '产品中心', '市场与服务', '新闻资讯',
        '荣誉资质', '联系我们', '系统管理', '认证和授权',
    ],
    'menus': [
        {'name': '首页', 'icon': 'fas fa-home', 'url': '/admin/'},
        {
            'name': '关于我们',
            'icon': 'fas fa-building',
            'models': [
                {'name': '公司资料', 'icon': 'fas fa-id-card', 'url': '/admin/core/companyprofile/', 'permission': 'core.view_companyprofile'},
                {'name': '页面区块', 'icon': 'fas fa-file-lines', 'url': '/admin/core/pagesection/', 'permission': 'core.view_pagesection'},
                {'name': '首页内容屏', 'icon': 'fas fa-house', 'url': '/admin/core/homepagescreen/', 'permission': 'core.view_homepagescreen'},
            ],
        },
        {
            'name': '产品中心',
            'icon': 'fas fa-boxes-stacked',
            'models': [
                {'name': '产品', 'icon': 'fas fa-cart-shopping', 'url': '/admin/core/product/', 'permission': 'core.view_product'},
                {'name': '产品分类', 'icon': 'fas fa-layer-group', 'url': '/admin/core/productcategory/', 'permission': 'core.view_productcategory'},
                {'name': '应用场景', 'icon': 'fas fa-image', 'url': '/admin/core/applicationscenario/', 'permission': 'core.view_applicationscenario'},
            ],
        },
        {
            'name': '市场与服务',
            'icon': 'fas fa-handshake',
            'models': [
                {'name': '合作伙伴', 'icon': 'fas fa-users', 'url': '/admin/core/partner/', 'permission': 'core.view_partner'},
            ],
        },
        {
            'name': '新闻资讯',
            'icon': 'fas fa-newspaper',
            'models': [
                {'name': '新闻', 'icon': 'fas fa-circle-info', 'url': '/admin/core/news/', 'permission': 'core.view_news'},
            ],
        },
        {
            'name': '荣誉资质',
            'icon': 'fas fa-award',
            'models': [
                {'name': '荣誉证书', 'icon': 'fas fa-certificate', 'url': '/admin/core/honor/', 'permission': 'core.view_honor'},
                {'name': '技术实力成果', 'icon': 'fas fa-microscope', 'url': '/admin/core/technicalachievement/', 'permission': 'core.view_technicalachievement'},
            ],
        },
        {
            'name': '联系我们',
            'icon': 'fas fa-phone',
            'models': [
                {'name': '项目咨询', 'icon': 'fas fa-message', 'url': '/admin/core/contactinquiry/', 'permission': 'core.view_contactinquiry'},
            ],
        },
        {
            'name': '系统管理',
            'icon': 'fas fa-sliders',
            'models': [
                {'name': 'CMS 变更记录', 'icon': 'fas fa-clock-rotate-left', 'url': '/admin/core/cmschangelog/', 'permission': 'core.view_cmschangelog'},
            ],
        },
        {
            'name': '认证和授权',
            'icon': 'fas fa-shield-halved',
            'models': [
                {'name': '用户', 'icon': 'far fa-user', 'url': '/admin/auth/user/', 'permission': 'auth.view_user'},
                {'name': '用户组', 'icon': 'fas fa-users-cog', 'url': '/admin/auth/group/', 'permission': 'auth.view_group'},
            ],
        },
    ],
}
```

Import it from `config/settings.py` as `SIMPLEUI_CONFIG` without changing any other setting.

- [ ] **Step 4: Run focused tests and project checks**

Run:

```powershell
.venv\Scripts\python.exe manage.py test core.tests_admin_menu -v 1
.venv\Scripts\python.exe manage.py check
.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
```

Expected: focused tests pass, Django reports no system-check issues, and migrations report `No changes detected`.

- [ ] **Step 5: Verify the rendered admin menu**

Open the local admin with a superuser and confirm the sidebar shows the nine configured top-level entries and no flat `Core` group. Confirm the leaf URLs open the existing changelist pages.

