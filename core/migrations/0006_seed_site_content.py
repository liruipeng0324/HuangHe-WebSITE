from django.db import migrations


COMPANY_PROFILE = {
    'key': 'main',
    'name': '武汉市黄鹤电线电缆一厂有限公司',
    'english_name': 'Wuhan Huanghe Cable Factory Co., Ltd.',
    'intro': '专注电线电缆制造，服务输配电、建筑配电、工业控制与特种用电场景。',
    'address': '武汉市东西湖区将军四路 22 号',
    'hotline': '027-85858233',
    'email': '1084697549@qq.com',
}

COMPANY_HIGHLIGHTS = (
    '电力电缆制造',
    '工程项目支持',
    '产品选型咨询',
)

APPLICATION_SCENARIOS = (
    {
        'key': 'power-transmission-projects',
        'title': '输配电工程',
        'english_title': 'Power Transmission Projects',
        'description': '面向输电线路、变配电工程与区域电网建设，强调主干供电的稳定连接。',
        'icon': '⚡',
        'image': '/cable-assets/application-scenarios/输配电工程.png',
        'related_product_keys': (
            '10kv-power-cable',
            '35kv-power-cable',
            'low-voltage-power-cable',
        ),
    },
    {
        'key': 'building-distribution',
        'title': '建筑配电',
        'english_title': 'Building Distribution',
        'description': '覆盖建筑内部配电、末端布线与竖向供电，兼顾安全、效率与可维护性。',
        'icon': '🏢',
        'image': '/cable-assets/application-scenarios/建筑配电.png',
        'related_product_keys': (
            'low-voltage-power-cable',
            'building-wire',
            'branch-cable',
        ),
    },
    {
        'key': 'industrial-control',
        'title': '工业控制',
        'english_title': 'Industrial Control',
        'description': '服务自动化设备、控制柜与产线系统，确保信号与动力传输连续可靠。',
        'icon': '🛠',
        'image': '/cable-assets/application-scenarios/工业控制.png',
        'related_product_keys': (
            'low-voltage-power-cable',
            'control-cable',
        ),
    },
    {
        'key': 'overhead-transmission',
        'title': '架空输电',
        'english_title': 'Overhead Transmission',
        'description': '面向架空线路与远距离输送场景，兼顾机械强度、耐候性与持续运行能力。',
        'icon': '🗼',
        'image': '/cable-assets/application-scenarios/架空输电.png',
        'related_product_keys': (
            'overhead-insulated-conductor',
            'aluminum-stranded-conductor',
        ),
    },
    {
        'key': 'fire-special-use',
        'title': '消防与特种用电',
        'english_title': 'Fire & Special Use',
        'description': '满足耐火、应急供电与特种工况下的稳定运行要求，突出关键回路安全保障。',
        'icon': '🛡',
        'image': '/cable-assets/application-scenarios/消防与特种用电.png',
        'related_product_keys': (
            'mineral-insulated-cable',
            'building-wire',
        ),
    },
    {
        'key': 'new-energy-application',
        'title': '新能源应用',
        'english_title': 'New Energy Application',
        'description': '面向光伏发电与新能源系统连接，兼顾户外耐候、直流传输与长期运行稳定性。',
        'icon': '☀',
        'image': '/cable-assets/application-scenarios/新能源应用.png',
        'related_product_keys': ('photovoltaic-cable',),
    },
)

PRODUCT_CATALOG = (
    {
        'key': '10kv-power-cable',
        'title': '10KV电力电缆',
        'voltage': '8.7/15kV',
        'image': '/cable-assets/products/10KV三芯电力电缆.jpg?v=20260811-5',
        'tags': ('交联聚乙烯绝缘', '输配电主干', '工程常备'),
        'scenario_keys': ('power-transmission-projects',),
        'features': (
            '适配区域配电、变配电工程主回路',
            '兼顾稳定载流与现场敷设效率',
            '适用于常规城市电网与厂区项目',
        ),
    },
    {
        'key': '35kv-power-cable',
        'title': '35KV电力电缆',
        'voltage': '26/35kV',
        'image': '/cable-assets/products/35KV电力电缆.jpg?v=20260810-3',
        'tags': ('中压输电', '主干线路', '稳定供电'),
        'scenario_keys': ('power-transmission-projects',),
        'features': (
            '面向中压输电与变电配套场景',
            '强化长期运行稳定性与绝缘可靠性',
            '适合高要求主干电力工程项目',
        ),
    },
    {
        'key': 'low-voltage-power-cable',
        'title': '低压电力电缆',
        'voltage': '0.6/1kV',
        'image': '/cable-assets/products/低压电力电缆.jpg?v=20260810-3',
        'tags': ('低压配电', '建筑机电', '工业动力'),
        'scenario_keys': (
            'power-transmission-projects',
            'building-distribution',
            'industrial-control',
        ),
        'features': (
            '覆盖建筑配电与工业动力支路',
            '便于末端供电系统标准化选型',
            '适用于多类室内外敷设条件',
        ),
    },
    {
        'key': 'control-cable',
        'title': '控制电缆',
        'voltage': '450/750V',
        'image': '/cable-assets/products/控制电缆.png?v=20260810-3',
        'tags': ('控制回路', '信号传输', '自动化配套'),
        'scenario_keys': ('industrial-control',),
        'features': (
            '面向生产线与控制柜内部连接',
            '兼顾信号稳定与安装组织效率',
            '适配自动化设备与工业控制系统',
        ),
    },
    {
        'key': 'overhead-insulated-conductor',
        'title': '架空绝缘导线',
        'voltage': '10kV 及以下',
        'image': '/cable-assets/products/架空绝缘导线.jpg?v=20260810-3',
        'tags': ('架空线路', '户外耐候', '配网延伸'),
        'scenario_keys': ('overhead-transmission',),
        'features': (
            '适合城乡配网与架空线路改造',
            '兼顾机械强度与户外运行可靠性',
            '便于线路延展与维护管理',
        ),
    },
    {
        'key': 'aluminum-stranded-conductor',
        'title': '钢芯铝绞线',
        'voltage': '线路导体',
        'image': '/cable-assets/products/钢芯铝绞线.jpg?v=20260810-3',
        'tags': ('长距离输电', '高强度', '架空导体'),
        'scenario_keys': ('overhead-transmission',),
        'features': (
            '适用于长距离架空输电线路',
            '兼顾导电性能与抗拉强度',
            '适合复杂外部环境持续运行',
        ),
    },
    {
        'key': 'mineral-insulated-cable',
        'title': '矿物绝缘电缆',
        'voltage': '0.6/1kV',
        'image': '/cable-assets/products/矿物绝缘电缆.png?v=20260810-3',
        'tags': ('耐火型', '消防回路', '特种用电'),
        'scenario_keys': ('fire-special-use',),
        'features': (
            '服务消防、应急照明与关键回路',
            '强调耐火、耐高温与运行连续性',
            '适用于高安全等级建筑与设施',
        ),
    },
    {
        'key': 'building-wire',
        'title': '布电线',
        'voltage': '450/750V',
        'image': '/cable-assets/products/布电线.png?v=20260810-3',
        'tags': ('末端布线', '建筑配电', '安装灵活'),
        'scenario_keys': ('building-distribution', 'fire-special-use'),
        'features': (
            '覆盖建筑内部末端布线需求',
            '适配住宅、公共建筑与配套改造',
            '兼顾安装便利与日常维护效率',
        ),
    },
    {
        'key': 'branch-cable',
        'title': '预分支电缆',
        'voltage': '0.6/1kV',
        'image': '/cable-assets/products/预分支电缆.jpg?v=20260810-3',
        'tags': ('竖向供电', '高层建筑', '成套交付'),
        'scenario_keys': ('building-distribution',),
        'features': (
            '适用于高层建筑竖向配电系统',
            '减少现场分支制作工作量',
            '提升安装效率与交付一致性',
        ),
    },
    {
        'key': 'photovoltaic-cable',
        'title': '光伏电缆',
        'voltage': '光伏系统专用',
        'image': '/cable-assets/products/光伏电缆PV1-F.png?v=20260810-3',
        'tags': ('新能源应用', '直流侧连接', '耐候运行'),
        'scenario_keys': ('new-energy-application',),
        'features': (
            '适用于光伏组件与逆变器之间的直流连接',
            '兼顾户外耐候、耐紫外与长期运行稳定性',
        ),
    },
)

PRODUCT_CATEGORIES = (
    {
        'key': 'power',
        'title': '35kV及以下塑料绝缘电力电缆',
        'label': '电力电缆',
        'note': '主干供电',
        'product_keys': (
            '10kv-power-cable',
            '35kv-power-cable',
            'low-voltage-power-cable',
        ),
    },
    {
        'key': 'building',
        'title': '建筑配电与末端布线',
        'label': '建筑配电',
        'note': '楼宇系统',
        'product_keys': (
            'low-voltage-power-cable',
            'building-wire',
            'branch-cable',
        ),
    },
    {
        'key': 'control',
        'title': '工业控制与自动化连接',
        'label': '工业控制',
        'note': '自动化场景',
        'product_keys': ('control-cable', 'low-voltage-power-cable'),
    },
    {
        'key': 'overhead',
        'title': '10kV及1KV架空导线',
        'label': '架空导线',
        'note': '户外线路',
        'product_keys': ('overhead-insulated-conductor', 'aluminum-stranded-conductor'),
    },
    {
        'key': 'mineral',
        'title': '矿物质绝缘电缆',
        'label': '矿物绝缘',
        'note': '耐火与特种',
        'product_keys': ('mineral-insulated-cable',),
    },
    {
        'key': 'pv',
        'title': '光伏电缆',
        'label': '光伏电缆',
        'note': '新能源应用',
        # ProductSystem has an empty productKeys list here but an explicit
        # fallbackProduct with this same catalog key.
        'product_keys': ('photovoltaic-cable',),
    },
)

HONORS = (
    {
        'key': 'ccc-01',
        'category': 'qualification',
        'title': '中国国家强制性产品认证证书',
        'description': '强制性产品认证',
        'image': '/cable-assets/honors/ccc-01.jpg',
    },
    {
        'key': 'ccc-02',
        'category': 'qualification',
        'title': '中国国家强制性产品认证证书（二）',
        'description': '强制性产品认证',
        'image': '/cable-assets/honors/ccc-02.jpg',
    },
    {
        'key': 'ccc-03',
        'category': 'qualification',
        'title': '中国国家强制性产品认证证书（三）',
        'description': '强制性产品认证',
        'image': '/cable-assets/honors/ccc-03.jpg',
    },
    {
        'key': 'production-license',
        'category': 'qualification',
        'title': '全国工业产品生产许可证',
        'description': '工业产品生产许可',
        'image': '/cable-assets/honors/production-license.jpg',
    },
    {
        'key': 'high-tech-enterprise',
        'category': 'qualification',
        'title': '高新技术企业证书',
        'description': '企业资质',
        'image': '/cable-assets/honors/high-tech-enterprise.jpg',
    },
    {
        'key': 'quality-management',
        'category': 'management',
        'title': '质量管理体系认证证书',
        'description': '管理体系认证',
        'image': '/cable-assets/honors/quality-management.jpg',
    },
    {
        'key': 'environment-management',
        'category': 'management',
        'title': '环境管理体系认证证书',
        'description': '管理体系认证',
        'image': '/cable-assets/honors/environment-management.jpg',
    },
    {
        'key': 'occupational-health',
        'category': 'management',
        'title': '职业健康安全管理体系认证证书',
        'description': '管理体系认证',
        'image': '/cable-assets/honors/occupational-health.jpg',
    },
    {
        'key': 'green-supply-chain',
        'category': 'management',
        'title': '绿色供应链管理体系认证证书',
        'description': '绿色管理体系',
        'image': '/cable-assets/honors/green-supply-chain.jpg',
    },
    {
        'key': 'national-research-01',
        'category': 'research',
        'title': '国家级科研成果等级证书',
        'description': '科研成果',
        'image': '/cable-assets/honors/national-research-01.png',
    },
    {
        'key': 'national-research-02',
        'category': 'research',
        'title': '国家级科研成果等级证书（二）',
        'description': '科研成果',
        'image': '/cable-assets/honors/national-research-02.png',
    },
    {
        'key': 'hubei-research',
        'category': 'research',
        'title': '湖北省科技成果登记证书',
        'description': '科技成果登记',
        'image': '/cable-assets/honors/hubei-research.png',
    },
    {
        'key': 'international-standard-01',
        'category': 'research',
        'title': '湖北省产品采用国际标准认可证书',
        'description': '国际标准认可',
        'image': '/cable-assets/honors/international-standard-01.jpg',
    },
    {
        'key': 'international-standard-02',
        'category': 'research',
        'title': '湖北省产品采用国际标准认可证书（二）',
        'description': '国际标准认可',
        'image': '/cable-assets/honors/international-standard-02.jpg',
    },
    {
        'key': 'international-standard-03',
        'category': 'research',
        'title': '湖北省产品采用国际标准认可证书（三）',
        'description': '国际标准认可',
        'image': '/cable-assets/honors/international-standard-03.jpg',
    },
    {
        'key': 'international-standard-04',
        'category': 'research',
        'title': '湖北省产品采用国际标准认可证书（四）',
        'description': '国际标准认可',
        'image': '/cable-assets/honors/international-standard-04.jpg',
    },
    {
        'key': 'china-quality-award',
        'category': 'green',
        'title': '中国质量奖',
        'description': '企业荣誉',
        'image': '/cable-assets/honors/china-quality-award.jpg',
    },
    {
        'key': 'green-factory',
        'category': 'green',
        'title': '绿色工厂',
        'description': '绿色制造',
        'image': '/cable-assets/honors/green-factory.jpg',
    },
    {
        'key': 'green-electricity',
        'category': 'green',
        'title': '绿电交易凭证',
        'description': '绿色能源',
        'image': '/cable-assets/honors/green-electricity.jpg',
    },
)

PAGE_SECTIONS = (
    {
        'page_key': 'about',
        'section_key': 'overview',
        'title': '重建内部页表达，',
        'subtitle': 'About Huanghe Cable',
        'body': '围绕企业介绍、制造能力与车间素材组织内容，只保留当前已确认的业务表达与本地视觉素材。',
        'image': '/cable-assets/workshop-floor.jpg',
    },
    {
        'page_key': 'about',
        'section_key': 'profile',
        'title': '企业介绍',
        'body': '专注电线电缆制造，服务输配电、建筑配电、工业控制与特种用电场景。',
    },
    {
        'page_key': 'about',
        'section_key': 'direction',
        'title': '制造方向',
        'body': '聚焦输配电、建筑配电、工业控制与特种用电等电缆应用场景。',
    },
    {
        'page_key': 'about',
        'section_key': 'delivery',
        'title': '交付方式',
        'body': '通过产品目录、应用场景与咨询入口形成更清晰的业务浏览路径。',
    },
    {
        'page_key': 'about',
        'section_key': 'timeline',
        'title': '发展脉络',
        'body': '以武汉为服务中心持续推进品牌表达更新。\n围绕电缆制造主业整理产品、场景与询价信息。\n以统一内部页模板承接介绍、市场、荣誉与联系内容。',
    },
    {
        'page_key': 'about',
        'section_key': 'capabilities',
        'title': '制造能力',
        'body': '产品目录与场景联动浏览\n本地工业素材统一替换外链图片\n共享询价抽屉与 Django API 咨询通道\n页面结构面向桌面与移动端同步适配',
    },
    {
        'page_key': 'market',
        'section_key': 'overview',
        'title': '把市场与服务信息，',
        'subtitle': 'Market & Service',
        'body': '市场页聚焦服务区域、咨询流程与合作入口，不继续展示未经确认的销售数字或规模口径。',
        'image': '/cable-assets/hero-cable.jpg',
    },
    {
        'page_key': 'market',
        'section_key': 'regions',
        'title': '服务区域',
        'body': '武汉及湖北周边项目支持\n面向全国工程与渠道合作咨询\n输配电、建筑配电与工业控制场景沟通',
    },
    {
        'page_key': 'market',
        'section_key': 'workflow',
        'title': '咨询流程',
        'body': '提交项目背景与应用场景\n顾问确认产品方向与交付要求\n进入报价、样品或持续合作沟通',
    },
    {
        'page_key': 'market',
        'section_key': 'cooperation-engineering',
        'title': '工程项目咨询',
        'body': '适合正在确认型号、交付周期与技术支持边界的项目团队。',
    },
    {
        'page_key': 'market',
        'section_key': 'cooperation-channel',
        'title': '渠道合作沟通',
        'body': '适合希望建立稳定供货与协同服务机制的合作伙伴。',
    },
    {
        'page_key': 'market',
        'section_key': 'cooperation-materials',
        'title': '售前资料获取',
        'body': '适合需要先了解产品体系、场景匹配关系与咨询路径的访客。',
    },
    {
        'page_key': 'contact',
        'section_key': 'overview',
        'title': '把沟通入口集中到',
        'subtitle': 'Contact Huanghe',
        'body': '联系页采用三列响应式布局：联系方式、在线表单、地图与品牌卡片并列，移动端改为纵向堆叠。',
        'image': '/cable-assets/hero-cable.jpg',
    },
    {
        'page_key': 'contact',
        'section_key': 'phone',
        'title': '联系电话',
        'body': '027-85858233\n13971119265',
    },
    {
        'page_key': 'contact',
        'section_key': 'address',
        'title': '公司地址',
        'body': '武汉市东西湖区将军四路22号',
    },
    {
        'page_key': 'contact',
        'section_key': 'email',
        'title': '电子邮箱',
        'body': '1084697549@qq.com',
    },
    {
        'page_key': 'contact',
        'section_key': 'map',
        'title': '地图品牌卡',
        'body': 'https://ditu.amap.com/search?query=%E6%AD%A6%E6%B1%89%E5%B8%82%E4%B8%9C%E8%A5%BF%E6%B9%96%E5%8C%BA%E5%B0%86%E5%86%9B%E5%9B%9B%E8%B7%AF22%E5%8F%B7',
    },
)


def _get_or_create(model, lookup, defaults=None):
    instance, _created = model.objects.get_or_create(
        **lookup,
        defaults=defaults or {},
    )
    return instance


def seed_site_content(apps, schema_editor):
    company_profile_model = apps.get_model('core', 'CompanyProfile')
    company_highlight_model = apps.get_model('core', 'CompanyHighlight')
    application_scenario_model = apps.get_model('core', 'ApplicationScenario')
    product_model = apps.get_model('core', 'Product')
    product_tag_model = apps.get_model('core', 'ProductTag')
    product_feature_model = apps.get_model('core', 'ProductFeature')
    product_category_model = apps.get_model('core', 'ProductCategory')
    scenario_product_model = apps.get_model('core', 'ScenarioProduct')
    category_product_model = apps.get_model('core', 'CategoryProduct')
    honor_model = apps.get_model('core', 'Honor')
    page_section_model = apps.get_model('core', 'PageSection')

    company_profile = _get_or_create(
        company_profile_model,
        {'key': COMPANY_PROFILE['key']},
        {key: value for key, value in COMPANY_PROFILE.items() if key != 'key'},
    )
    for sort_order, label in enumerate(COMPANY_HIGHLIGHTS):
        _get_or_create(
            company_highlight_model,
            {'company_profile_id': company_profile.pk, 'label': label},
            {'sort_order': sort_order, 'is_active': True},
        )

    scenarios = {}
    for sort_order, item in enumerate(APPLICATION_SCENARIOS):
        scenarios[item['key']] = _get_or_create(
            application_scenario_model,
            {'key': item['key']},
            {
                'title': item['title'],
                'english_title': item['english_title'],
                'description': item['description'],
                'icon': item['icon'],
                'legacy_image_path': item['image'],
                'status': 'published',
                'sort_order': sort_order,
            },
        )

    products = {}
    for sort_order, item in enumerate(PRODUCT_CATALOG):
        products[item['key']] = _get_or_create(
            product_model,
            {'key': item['key']},
            {
                'title': item['title'],
                'voltage': item['voltage'],
                'summary': item.get('summary', ''),
                'specification': item.get('specification', ''),
                'legacy_image_path': item['image'],
                'is_featured': item.get('is_featured', False),
                'status': 'published',
                'sort_order': sort_order,
            },
        )
        for tag_sort_order, label in enumerate(item['tags']):
            _get_or_create(
                product_tag_model,
                {'product_id': products[item['key']].pk, 'label': label},
                {'sort_order': tag_sort_order},
            )
        for feature_sort_order, content in enumerate(item['features']):
            _get_or_create(
                product_feature_model,
                {'product_id': products[item['key']].pk, 'content': content},
                {'sort_order': feature_sort_order},
            )

    categories = {}
    for sort_order, item in enumerate(PRODUCT_CATEGORIES):
        categories[item['key']] = _get_or_create(
            product_category_model,
            {'key': item['key']},
            {
                'title': item['title'],
                'label': item['label'],
                'note': item['note'],
                'status': 'published',
                'sort_order': sort_order,
            },
        )

    for scenario in APPLICATION_SCENARIOS:
        for sort_order, product_key in enumerate(scenario['related_product_keys']):
            _get_or_create(
                scenario_product_model,
                {
                    'scenario_id': scenarios[scenario['key']].pk,
                    'product_id': products[product_key].pk,
                },
                {'sort_order': sort_order},
            )

    for category in PRODUCT_CATEGORIES:
        for sort_order, product_key in enumerate(category['product_keys']):
            _get_or_create(
                category_product_model,
                {
                    'category_id': categories[category['key']].pk,
                    'product_id': products[product_key].pk,
                },
                {'sort_order': sort_order},
            )

    for sort_order, item in enumerate(HONORS):
        _get_or_create(
            honor_model,
            {'key': item['key']},
            {
                'title': item['title'],
                'year': item.get('year'),
                'category': item['category'],
                'description': item['description'],
                'legacy_image_path': item['image'],
                'status': 'published',
                'sort_order': sort_order,
            },
        )

    for sort_order, item in enumerate(PAGE_SECTIONS):
        _get_or_create(
            page_section_model,
            {'page_key': item['page_key'], 'section_key': item['section_key']},
            {
                'title': item.get('title', ''),
                'subtitle': item.get('subtitle', ''),
                'body': item.get('body', ''),
                'legacy_image_path': item.get('image', ''),
                'status': 'published',
                'sort_order': sort_order,
            },
        )


class Migration(migrations.Migration):
    dependencies = [
        ('core', '0005_create_cms_groups'),
    ]

    operations = [
        migrations.RunPython(seed_site_content, migrations.RunPython.noop),
    ]
