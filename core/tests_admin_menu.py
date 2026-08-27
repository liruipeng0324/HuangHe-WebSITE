from django.conf import settings
from django.test import SimpleTestCase


class AdminMenuConfigurationTests(SimpleTestCase):
    TOP_LEVEL_NAMES = (
        '首页',
        '关于我们',
        '产品中心',
        '市场与服务',
        '新闻资讯',
        '荣誉资质',
        '联系我们',
        '系统管理',
        '认证和授权',
    )

    EXPECTED_GROUPS = {
        '关于我们': {
            '公司资料': ('/admin/core/companyprofile/', 'core.view_companyprofile'),
            '页面区块': ('/admin/core/pagesection/', 'core.view_pagesection'),
            '首页内容屏': ('/admin/core/homepagescreen/', 'core.view_homepagescreen'),
        },
        '产品中心': {
            '产品': ('/admin/core/product/', 'core.view_product'),
            '产品分类': ('/admin/core/productcategory/', 'core.view_productcategory'),
            '应用场景': ('/admin/core/applicationscenario/', 'core.view_applicationscenario'),
        },
        '市场与服务': {
            '合作伙伴': ('/admin/core/partner/', 'core.view_partner'),
        },
        '新闻资讯': {
            '新闻': ('/admin/core/news/', 'core.view_news'),
        },
        '荣誉资质': {
            '荣誉证书': ('/admin/core/honor/', 'core.view_honor'),
            '技术实力成果': (
                '/admin/core/technicalachievement/',
                'core.view_technicalachievement',
            ),
        },
        '联系我们': {
            '项目咨询': ('/admin/core/contactinquiry/', 'core.view_contactinquiry'),
        },
        '系统管理': {
            'CMS 变更记录': ('/admin/core/cmschangelog/', 'core.view_cmschangelog'),
        },
        '认证和授权': {
            '用户': ('/admin/auth/user/', 'auth.view_user'),
            '用户组': ('/admin/auth/group/', 'auth.view_group'),
        },
    }

    def setUp(self):
        self.config = settings.SIMPLEUI_CONFIG
        self.menus = self.config['menus']
        self.menu_by_name = {menu['name']: menu for menu in self.menus}

    def test_replaces_flat_core_menu_with_confirmed_top_level_order(self):
        self.assertFalse(self.config['system_keep'])
        self.assertEqual(tuple(self.config['menu_display']), self.TOP_LEVEL_NAMES)
        self.assertEqual(tuple(menu['name'] for menu in self.menus), self.TOP_LEVEL_NAMES)
        self.assertNotIn('Core', self.menu_by_name)

    def test_leaf_models_are_grouped_with_existing_admin_urls_and_view_permissions(self):
        for group_name, expected_models in self.EXPECTED_GROUPS.items():
            with self.subTest(group=group_name):
                group = self.menu_by_name[group_name]
                actual_models = {
                    model['name']: (model['url'], model['permission'])
                    for model in group['models']
                }
                self.assertEqual(actual_models, expected_models)

    def test_home_entry_is_the_only_standalone_content_entry(self):
        self.assertEqual(self.menu_by_name['首页']['url'], '/admin/')
        for menu in self.menus:
            if menu['name'] == '首页':
                continue
            self.assertIn('models', menu)
            self.assertTrue(menu['models'])
