"""SimpleUI menu layout for the content management backend."""


SIMPLEUI_CONFIG = {
    'system_keep': False,
    'menu_display': [
        '首页',
        '关于我们',
        '产品中心',
        '市场与服务',
        '新闻资讯',
        '荣誉资质',
        '联系我们',
        '系统管理',
        '认证和授权',
    ],
    'menus': [
        {
            'name': '首页',
            'icon': 'fas fa-home',
            'url': '/admin/',
        },
        {
            'name': '关于我们',
            'icon': 'fas fa-building',
            'models': [
                {
                    'name': '公司资料',
                    'icon': 'fas fa-id-card',
                    'url': '/admin/core/companyprofile/',
                    'permission': 'core.view_companyprofile',
                },
                {
                    'name': '页面区块',
                    'icon': 'fas fa-file-lines',
                    'url': '/admin/core/pagesection/',
                    'permission': 'core.view_pagesection',
                },
                {
                    'name': '首页内容屏',
                    'icon': 'fas fa-house',
                    'url': '/admin/core/homepagescreen/',
                    'permission': 'core.view_homepagescreen',
                },
            ],
        },
        {
            'name': '产品中心',
            'icon': 'fas fa-boxes-stacked',
            'models': [
                {
                    'name': '产品',
                    'icon': 'fas fa-cart-shopping',
                    'url': '/admin/core/product/',
                    'permission': 'core.view_product',
                },
                {
                    'name': '产品分类',
                    'icon': 'fas fa-layer-group',
                    'url': '/admin/core/productcategory/',
                    'permission': 'core.view_productcategory',
                },
                {
                    'name': '应用场景',
                    'icon': 'fas fa-image',
                    'url': '/admin/core/applicationscenario/',
                    'permission': 'core.view_applicationscenario',
                },
            ],
        },
        {
            'name': '市场与服务',
            'icon': 'fas fa-handshake',
            'models': [
                {
                    'name': '合作伙伴',
                    'icon': 'fas fa-users',
                    'url': '/admin/core/partner/',
                    'permission': 'core.view_partner',
                },
            ],
        },
        {
            'name': '新闻资讯',
            'icon': 'fas fa-newspaper',
            'models': [
                {
                    'name': '新闻',
                    'icon': 'fas fa-circle-info',
                    'url': '/admin/core/news/',
                    'permission': 'core.view_news',
                },
            ],
        },
        {
            'name': '荣誉资质',
            'icon': 'fas fa-award',
            'models': [
                {
                    'name': '荣誉证书',
                    'icon': 'fas fa-certificate',
                    'url': '/admin/core/honor/',
                    'permission': 'core.view_honor',
                },
                {
                    'name': '技术实力成果',
                    'icon': 'fas fa-microscope',
                    'url': '/admin/core/technicalachievement/',
                    'permission': 'core.view_technicalachievement',
                },
            ],
        },
        {
            'name': '联系我们',
            'icon': 'fas fa-phone',
            'models': [
                {
                    'name': '项目咨询',
                    'icon': 'fas fa-message',
                    'url': '/admin/core/contactinquiry/',
                    'permission': 'core.view_contactinquiry',
                },
            ],
        },
        {
            'name': '系统管理',
            'icon': 'fas fa-sliders',
            'models': [
                {
                    'name': 'CMS 变更记录',
                    'icon': 'fas fa-clock-rotate-left',
                    'url': '/admin/core/cmschangelog/',
                    'permission': 'core.view_cmschangelog',
                },
            ],
        },
        {
            'name': '认证和授权',
            'icon': 'fas fa-shield-halved',
            'models': [
                {
                    'name': '用户',
                    'icon': 'far fa-user',
                    'url': '/admin/auth/user/',
                    'permission': 'auth.view_user',
                },
                {
                    'name': '用户组',
                    'icon': 'fas fa-users-cog',
                    'url': '/admin/auth/group/',
                    'permission': 'auth.view_group',
                },
            ],
        },
    ],
}
