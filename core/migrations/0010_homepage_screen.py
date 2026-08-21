from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import migrations, models


HEIGHT_MIN = 60
HEIGHT_MAX = 140

HOMEPAGE_SCREENS = (
    {
        'key': 'about',
        'title': '关于我们',
        'label': 'About Us',
        'status': 'published',
        'is_visible': True,
        'legacy_background_path': '/cable-assets/about-background-v1.png',
        'desktop_height_vh': 100,
        'mobile_height_vh': 100,
        'container_mode': 'frame',
        'sort_order': 10,
    },
    {
        'key': 'application-scenarios',
        'title': '应用场景',
        'label': 'Application Scenarios',
        'status': 'published',
        'is_visible': True,
        'legacy_background_path': '',
        'desktop_height_vh': 100,
        'mobile_height_vh': 100,
        'container_mode': 'frame',
        'sort_order': 20,
    },
    {
        'key': 'market-network',
        'title': '市场网络',
        'label': 'Market Network',
        'status': 'published',
        'is_visible': True,
        'legacy_background_path': '/cable-assets/market-network-background-v2.png',
        'desktop_height_vh': 100,
        'mobile_height_vh': 100,
        'container_mode': 'frame',
        'sort_order': 30,
    },
    {
        'key': 'news-events',
        'title': '新闻动态',
        'label': 'News & Events',
        'status': 'published',
        'is_visible': True,
        'legacy_background_path': '/cable-assets/news-events-background-v1.png',
        'desktop_height_vh': 100,
        'mobile_height_vh': 100,
        'container_mode': 'frame',
        'sort_order': 40,
    },
)


def _get_or_create(model, lookup, defaults=None):
    instance, _created = model.objects.get_or_create(
        **lookup,
        defaults=defaults or {},
    )
    return instance


def seed_homepage_screens(apps, schema_editor):
    homepage_screen_model = apps.get_model('core', 'HomepageScreen')
    for item in HOMEPAGE_SCREENS:
        _get_or_create(
            homepage_screen_model,
            {'key': item['key']},
            {key: value for key, value in item.items() if key != 'key'},
        )


def grant_homepage_screen_permissions(apps, schema_editor):
    group_model = apps.get_model('auth', 'Group')
    permission_model = apps.get_model('auth', 'Permission')
    content_type_model = apps.get_model('contenttypes', 'ContentType')

    content_type, _created = content_type_model.objects.get_or_create(
        app_label='core',
        model='homepagescreen',
    )
    permissions = {
        'view_homepagescreen': 'Can view homepage screen',
        'add_homepagescreen': 'Can add homepage screen',
        'change_homepagescreen': 'Can change homepage screen',
        'delete_homepagescreen': 'Can delete homepage screen',
        'publish_homepagescreen': 'Can publish homepage screen',
    }
    permission_objects = {}
    for codename, name in permissions.items():
        permission_objects[codename], _created = permission_model.objects.get_or_create(
            content_type=content_type,
            codename=codename,
            defaults={'name': name},
        )

    editor = group_model.objects.filter(name='内容编辑员').first()
    if editor is not None:
        editor.permissions.add(
            permission_objects['view_homepagescreen'],
            permission_objects['add_homepagescreen'],
            permission_objects['change_homepagescreen'],
        )

    publisher = group_model.objects.filter(name='内容发布员').first()
    if publisher is not None:
        publisher.permissions.add(*permission_objects.values())


class Migration(migrations.Migration):
    dependencies = [
        ('core', '0009_grant_cms_change_log_view'),
    ]

    operations = [
        migrations.CreateModel(
            name='HomepageScreen',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID',
                    ),
                ),
                (
                    'status',
                    models.CharField(
                        choices=[
                            ('draft', '草稿'),
                            ('published', '已发布'),
                            ('offline', '已下线'),
                        ],
                        default='draft',
                        max_length=20,
                        verbose_name='状态',
                    ),
                ),
                (
                    'sort_order',
                    models.PositiveIntegerField(default=0, verbose_name='排序值'),
                ),
                (
                    'created_at',
                    models.DateTimeField(auto_now_add=True, verbose_name='创建时间'),
                ),
                (
                    'updated_at',
                    models.DateTimeField(auto_now=True, verbose_name='更新时间'),
                ),
                ('key', models.CharField(max_length=80, unique=True, verbose_name='标识')),
                (
                    'title',
                    models.CharField(
                        blank=True,
                        default='',
                        max_length=200,
                        verbose_name='标题',
                    ),
                ),
                (
                    'label',
                    models.CharField(
                        blank=True,
                        default='',
                        max_length=200,
                        verbose_name='标签',
                    ),
                ),
                ('is_visible', models.BooleanField(default=True, verbose_name='首页显示')),
                (
                    'background_image',
                    models.ImageField(
                        blank=True,
                        default='',
                        max_length=500,
                        upload_to='homepage/',
                        verbose_name='背景图片',
                    ),
                ),
                (
                    'legacy_background_path',
                    models.CharField(
                        blank=True,
                        default='',
                        max_length=500,
                        verbose_name='旧背景路径',
                    ),
                ),
                (
                    'desktop_height_vh',
                    models.PositiveSmallIntegerField(
                        default=100,
                        validators=[
                            MinValueValidator(HEIGHT_MIN),
                            MaxValueValidator(HEIGHT_MAX),
                        ],
                        verbose_name='桌面屏幕高度（vh）',
                    ),
                ),
                (
                    'mobile_height_vh',
                    models.PositiveSmallIntegerField(
                        default=100,
                        validators=[
                            MinValueValidator(HEIGHT_MIN),
                            MaxValueValidator(HEIGHT_MAX),
                        ],
                        verbose_name='移动屏幕高度（vh）',
                    ),
                ),
                (
                    'container_mode',
                    models.CharField(
                        choices=[('frame', '带框容器'), ('full', '全宽容器')],
                        default='frame',
                        max_length=20,
                        verbose_name='容器模式',
                    ),
                ),
            ],
            options={
                'verbose_name': '首页内容屏',
                'verbose_name_plural': '首页内容屏',
                'ordering': ['sort_order', 'pk'],
                'permissions': [
                    ('publish_homepagescreen', 'Can publish homepage screen'),
                ],
                'constraints': [
                    models.CheckConstraint(
                        condition=models.Q(
                            desktop_height_vh__gte=HEIGHT_MIN,
                            desktop_height_vh__lte=HEIGHT_MAX,
                        ),
                        name='homepage_screen_desktop_height_range',
                    ),
                    models.CheckConstraint(
                        condition=models.Q(
                            mobile_height_vh__gte=HEIGHT_MIN,
                            mobile_height_vh__lte=HEIGHT_MAX,
                        ),
                        name='homepage_screen_mobile_height_range',
                    ),
                ],
            },
        ),
        migrations.RunPython(seed_homepage_screens, migrations.RunPython.noop),
        migrations.RunPython(
            grant_homepage_screen_permissions,
            migrations.RunPython.noop,
        ),
    ]
