from django.db import models
from django.utils import timezone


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


class News(models.Model):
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


class ApplicationScenario(OrderedPublishedContent):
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


class Product(OrderedPublishedContent):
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


class Honor(OrderedPublishedContent):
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


PAGE_KEY_CHOICES = [
    ('about', '关于我们'),
    ('market', '市场服务'),
    ('contact', '联系我们'),
]


class PageSection(OrderedPublishedContent):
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
