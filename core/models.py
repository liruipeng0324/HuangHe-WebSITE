from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.signals import post_delete, post_save
from django.utils import timezone

from .services.image_asset import CmsImageAssetMixin
from .services.image_processing import normalize_partner_image, validate_partner_image_content


class ContactInquiry(models.Model):
    name = models.CharField('姓名 / 公司名称', max_length=120)
    phone = models.CharField('联系电话', max_length=40)
    message = models.TextField('需求简述', blank=True)
    status = models.CharField(
        '处理状态',
        max_length=20,
        choices=[('new', '待处理'), ('contacted', '已联系'), ('closed', '已关闭')],
        default='new',
    )
    created_at = models.DateTimeField('提交时间', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = '项目咨询'
        verbose_name_plural = '项目咨询'

    def __str__(self):
        return f'{self.name} · {self.phone}'


class CmsChangeLog(models.Model):
    ACTION_CHOICES = (
        ('create', '新增'),
        ('change', '修改'),
        ('delete', '删除'),
    )

    model_label = models.CharField('模型', max_length=120, db_index=True)
    object_id = models.CharField('对象标识', max_length=100, db_index=True)
    object_repr = models.CharField('对象', max_length=255, blank=True, default='')
    action = models.CharField('动作', max_length=20, choices=ACTION_CHOICES, db_index=True)
    operator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='cms_change_logs',
        verbose_name='操作者',
    )
    created_at = models.DateTimeField('时间', auto_now_add=True, db_index=True)
    summary = models.JSONField('变更摘要', default=dict, blank=True)

    class Meta:
        ordering = ['-created_at', '-pk']
        verbose_name = 'CMS 变更记录'
        verbose_name_plural = 'CMS 变更记录'

    def __str__(self):
        return f'{self.model_label} {self.object_id} · {self.get_action_display()}'


class News(CmsImageAssetMixin, models.Model):
    STATUS_CHOICES = [
        ('draft', '草稿'),
        ('published', '已发布'),
        ('offline', '已下线'),
    ]

    title = models.CharField('标题', max_length=200, blank=True, default='')
    tag = models.CharField('分类', max_length=80, blank=True, default='公司动态')
    summary = models.TextField('摘要', blank=True, default='')
    content = models.TextField('正文', blank=True, default='')
    image = models.ImageField('图片', upload_to='news/', max_length=500, blank=True, default='')
    published_at = models.DateTimeField('发布时间', default=timezone.now)
    status = models.CharField('状态', max_length=20, choices=STATUS_CHOICES, default='draft')
    author = models.CharField('作者', max_length=120, default='黄鹤电缆')
    sort_order = models.PositiveIntegerField('排序值', default=0)
    is_featured = models.BooleanField('推荐', default=False)
    created_at = models.DateTimeField('创建时间', auto_now_add=True)
    updated_at = models.DateTimeField('更新时间', auto_now=True)

    class Meta:
        ordering = ['-is_featured', 'sort_order', '-published_at']
        verbose_name = '新闻'
        verbose_name_plural = '新闻'
        permissions = [('publish_news', 'Can publish news')]

    def __str__(self):
        return self.title or f'新闻 #{self.pk}'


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


HOMEPAGE_SCREEN_CONTAINER_CHOICES = [
    ('frame', '带框容器'),
    ('full', '全宽容器'),
]
HOMEPAGE_SCREEN_HEIGHT_MIN = 60
HOMEPAGE_SCREEN_HEIGHT_MAX = 140


class HomepageScreen(CmsImageAssetMixin, OrderedPublishedContent):
    source_image_field = 'background_image'
    key = models.CharField('标识', max_length=80, unique=True)
    title = models.CharField('标题', max_length=200, blank=True, default='')
    label = models.CharField('标签', max_length=200, blank=True, default='')
    is_visible = models.BooleanField('首页显示', default=True)
    background_image = models.ImageField(
        '背景图片',
        upload_to='homepage/',
        max_length=500,
        blank=True,
        default='',
    )
    legacy_background_path = models.CharField(
        '旧背景路径',
        max_length=500,
        blank=True,
        default='',
    )
    desktop_height_vh = models.PositiveSmallIntegerField(
        '桌面屏幕高度（vh）',
        default=100,
        validators=[
            MinValueValidator(HOMEPAGE_SCREEN_HEIGHT_MIN),
            MaxValueValidator(HOMEPAGE_SCREEN_HEIGHT_MAX),
        ],
    )
    mobile_height_vh = models.PositiveSmallIntegerField(
        '移动屏幕高度（vh）',
        default=100,
        validators=[
            MinValueValidator(HOMEPAGE_SCREEN_HEIGHT_MIN),
            MaxValueValidator(HOMEPAGE_SCREEN_HEIGHT_MAX),
        ],
    )
    container_mode = models.CharField(
        '容器模式',
        max_length=20,
        choices=HOMEPAGE_SCREEN_CONTAINER_CHOICES,
        default='frame',
    )

    class Meta:
        ordering = ['sort_order', 'pk']
        verbose_name = '首页内容屏'
        verbose_name_plural = '首页内容屏'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    desktop_height_vh__gte=HOMEPAGE_SCREEN_HEIGHT_MIN,
                    desktop_height_vh__lte=HOMEPAGE_SCREEN_HEIGHT_MAX,
                ),
                name='homepage_screen_desktop_height_range',
            ),
            models.CheckConstraint(
                condition=models.Q(
                    mobile_height_vh__gte=HOMEPAGE_SCREEN_HEIGHT_MIN,
                    mobile_height_vh__lte=HOMEPAGE_SCREEN_HEIGHT_MAX,
                ),
                name='homepage_screen_mobile_height_range',
            ),
        ]
        permissions = [('publish_homepagescreen', 'Can publish homepage screen')]

    @property
    def image(self):
        """Expose the background through the existing image URL service contract."""
        return self.background_image

    @property
    def legacy_image_path(self):
        """Expose the legacy path through the existing image URL service contract."""
        return self.legacy_background_path

    def __str__(self):
        return self.title or self.label or self.key


class CompanyProfile(models.Model):
    key = models.CharField('标识', max_length=80, unique=True, default='main')
    name = models.CharField('公司中文名称', max_length=200, blank=True, default='')
    english_name = models.CharField('公司英文名称', max_length=200, blank=True, default='')
    intro = models.TextField('公司简介', blank=True, default='')
    address = models.CharField('联系地址', max_length=255, blank=True, default='')
    hotline = models.CharField('服务热线', max_length=80, blank=True, default='')
    email = models.EmailField('联系邮箱', max_length=254, blank=True, default='')
    updated_at = models.DateTimeField('更新时间', auto_now=True)

    class Meta:
        verbose_name = '公司资料'
        verbose_name_plural = '公司资料'


class CompanyHighlight(models.Model):
    company_profile = models.ForeignKey(
        CompanyProfile,
        on_delete=models.CASCADE,
        related_name='highlights',
        verbose_name='公司资料',
    )
    label = models.CharField('亮点文字', max_length=200)
    sort_order = models.PositiveIntegerField('排序值', default=0)
    is_active = models.BooleanField('是否启用', default=True)

    class Meta:
        ordering = ['sort_order', 'pk']
        verbose_name = '公司亮点'
        verbose_name_plural = '公司亮点'


class ApplicationScenario(CmsImageAssetMixin, OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    title = models.CharField('名称', max_length=200)
    english_title = models.CharField('英文名称', max_length=200, blank=True, default='')
    description = models.TextField('场景说明', blank=True, default='')
    icon = models.CharField('图标', max_length=100, blank=True, default='')
    image = models.ImageField('图片', upload_to='scenarios/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')

    class Meta:
        verbose_name = '应用场景'
        verbose_name_plural = '应用场景'
        permissions = [('publish_applicationscenario', 'Can publish application scenario')]


class Product(CmsImageAssetMixin, OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    title = models.CharField('产品名称', max_length=200)
    voltage = models.CharField('电压或规格', max_length=200, blank=True, default='')
    summary = models.TextField('产品简介', blank=True, default='')
    specification = models.TextField('规格说明', blank=True, default='')
    image = models.ImageField('图片', upload_to='products/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')
    is_featured = models.BooleanField('推荐', default=False)

    class Meta:
        verbose_name = '产品'
        verbose_name_plural = '产品'
        permissions = [('publish_product', 'Can publish product')]


class ProductTag(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='tags', verbose_name='产品')
    label = models.CharField('标签文字', max_length=200)
    sort_order = models.PositiveIntegerField('排序值', default=0)

    class Meta:
        ordering = ['sort_order', 'pk']
        verbose_name = '产品标签'
        verbose_name_plural = '产品标签'


class ProductFeature(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='features', verbose_name='产品')
    content = models.TextField('特点文字')
    sort_order = models.PositiveIntegerField('排序值', default=0)

    class Meta:
        ordering = ['sort_order', 'pk']
        verbose_name = '产品特点'
        verbose_name_plural = '产品特点'


class ProductCategory(OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    title = models.CharField('分类名称', max_length=200)
    label = models.CharField('辅助标签', max_length=200, blank=True, default='')
    note = models.TextField('分类说明', blank=True, default='')

    class Meta:
        verbose_name = '产品分类'
        verbose_name_plural = '产品分类'
        permissions = [('publish_productcategory', 'Can publish product category')]


class ScenarioProduct(models.Model):
    scenario = models.ForeignKey(
        ApplicationScenario,
        on_delete=models.CASCADE,
        related_name='scenario_products',
        verbose_name='应用场景',
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='scenario_links',
        verbose_name='产品',
    )
    sort_order = models.PositiveIntegerField('排序值', default=0)

    class Meta:
        ordering = ['sort_order', 'pk']
        constraints = [
            models.UniqueConstraint(fields=['scenario', 'product'], name='unique_scenario_product'),
        ]
        verbose_name = '场景产品关联'
        verbose_name_plural = '场景产品关联'


class CategoryProduct(models.Model):
    category = models.ForeignKey(
        ProductCategory,
        on_delete=models.CASCADE,
        related_name='category_products',
        verbose_name='产品分类',
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='category_links',
        verbose_name='产品',
    )
    sort_order = models.PositiveIntegerField('排序值', default=0)

    class Meta:
        ordering = ['sort_order', 'pk']
        constraints = [
            models.UniqueConstraint(fields=['category', 'product'], name='unique_category_product'),
        ]
        verbose_name = '分类产品关联'
        verbose_name_plural = '分类产品关联'


def _touch_updated_at(instance):
    if not instance or not instance.pk:
        return
    timestamp = timezone.now()
    instance.__class__.objects.filter(pk=instance.pk).update(updated_at=timestamp)
    instance.updated_at = timestamp


_RELATION_PARENT_FIELDS = {
    CompanyHighlight: 'company_profile',
    ProductTag: 'product',
    ProductFeature: 'product',
    ScenarioProduct: 'scenario',
    CategoryProduct: 'category',
}


def _touch_relation_parent(sender, instance, **_kwargs):
    _touch_updated_at(getattr(instance, _RELATION_PARENT_FIELDS[sender], None))


for _relation_model in _RELATION_PARENT_FIELDS:
    post_save.connect(
        _touch_relation_parent,
        sender=_relation_model,
        dispatch_uid=f'core.touch_{_relation_model._meta.label_lower}_save',
        weak=False,
    )
    post_delete.connect(
        _touch_relation_parent,
        sender=_relation_model,
        dispatch_uid=f'core.touch_{_relation_model._meta.label_lower}_delete',
        weak=False,
    )


class Honor(CmsImageAssetMixin, OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    title = models.CharField('荣誉或证书名称', max_length=200)
    year = models.PositiveSmallIntegerField('年份', null=True, blank=True)
    category = models.CharField('荣誉分类', max_length=100, blank=True, default='')
    description = models.TextField('说明', blank=True, default='')
    image = models.ImageField('图片', upload_to='honors/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')

    class Meta:
        verbose_name = '荣誉证书'
        verbose_name_plural = '荣誉证书'
        permissions = [('publish_honor', 'Can publish honor')]


class TechnicalAchievement(CmsImageAssetMixin, OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    title = models.CharField('技术成果名称', max_length=200)
    category = models.CharField('成果分类', max_length=50, blank=True, default='')
    description = models.TextField('说明', blank=True, default='')
    ratio = models.DecimalField(
        '图片比例',
        max_digits=6,
        decimal_places=4,
        default=1,
        validators=[MinValueValidator(0.0001)],
    )
    image = models.ImageField('图片', upload_to='technology/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')

    class Meta:
        verbose_name = '技术实力成果'
        verbose_name_plural = '技术实力成果'
        permissions = [('publish_technicalachievement', 'Can publish technical achievement')]


class Partner(CmsImageAssetMixin, OrderedPublishedContent):
    key = models.CharField('标识', max_length=80, unique=True)
    name = models.CharField('企业名称', max_length=200)
    description = models.TextField('说明', blank=True, default='')
    image = models.ImageField('图片', upload_to='partners/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')

    def _has_pending_image_upload(self):
        source = self._source_file()
        source_name = self._field_name(source)
        if not source_name or source_name.startswith(('/cable-assets/', 'cable-assets/')):
            return False
        previous_source_name, _previous_optimized_name = self._previous_state()
        return (
            source_name != previous_source_name
            or not getattr(source, '_committed', True)
        )

    def clean(self):
        super().clean()
        if not self._has_pending_image_upload():
            return
        try:
            validate_partner_image_content(self._source_file())
        except ValidationError as exc:
            raise ValidationError({'image': exc.messages}) from exc

    def ensure_image_variant(self):
        if self._has_pending_image_upload():
            source_name, normalized_image = normalize_partner_image(self._source_file())
            self.image.save(source_name, normalized_image, save=False)
            self._clear_image_metadata()
        return super().ensure_image_variant()

    class Meta:
        ordering = ['sort_order', 'pk']
        verbose_name = '合作伙伴'
        verbose_name_plural = '合作伙伴'
        permissions = [('publish_partner', 'Can publish partner')]


PAGE_KEY_CHOICES = [
    ('about', '关于我们'),
    ('market', '市场服务'),
    ('contact', '联系我们'),
]


class PageSection(CmsImageAssetMixin, OrderedPublishedContent):
    page_key = models.CharField('页面', max_length=20, choices=PAGE_KEY_CHOICES)
    section_key = models.CharField('区块标识', max_length=80)
    title = models.CharField('区块标题', max_length=200, blank=True, default='')
    subtitle = models.TextField('副标题', blank=True, default='')
    body = models.TextField('正文', blank=True, default='')
    image = models.ImageField('图片', upload_to='pages/', max_length=500, blank=True, default='')
    legacy_image_path = models.CharField('旧图片路径', max_length=500, blank=True, default='')

    class Meta:
        ordering = ['sort_order', 'pk']
        constraints = [
            models.UniqueConstraint(fields=['page_key', 'section_key'], name='unique_page_section'),
        ]
        verbose_name = '页面区块'
        verbose_name_plural = '页面区块'
        permissions = [('publish_pagesection', 'Can publish page section')]
