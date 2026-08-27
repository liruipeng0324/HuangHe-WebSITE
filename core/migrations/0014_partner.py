from django.db import migrations, models


PARTNERS = (
    ('baowu', '宝武集团', '/cable-assets/partners/宝武集团.jpg'),
    ('state-grid', '国家电网', '/cable-assets/partners/国家电网.jpg'),
    ('national-energy', '国家能源集团', '/cable-assets/partners/国家能源集团.jpg'),
    ('powerchina', '中国电建', '/cable-assets/partners/中国电建.jpg'),
    ('china-unicom', '中国联通', '/cable-assets/partners/中国联通.jpg'),
    ('energy-china', '中国能建', '/cable-assets/partners/中国能建.jpg'),
    ('petrochina', '中国石油', '/cable-assets/partners/中国石油.jpg'),
)


def seed_partners(apps, schema_editor):
    partner_model = apps.get_model('core', 'Partner')
    for sort_order, (key, name, image) in enumerate(PARTNERS):
        partner_model.objects.get_or_create(
            key=key,
            defaults={
                'name': name,
                'legacy_image_path': image,
                'status': 'published',
                'sort_order': sort_order,
            },
        )


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0013_alter_applicationscenario_optimized_image_and_more'),
    ]

    operations = [
        migrations.CreateModel(
            name='Partner',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('image_width', models.PositiveIntegerField(blank=True, editable=False, null=True, verbose_name='图片宽度')),
                ('image_height', models.PositiveIntegerField(blank=True, editable=False, null=True, verbose_name='图片高度')),
                ('image_ratio', models.DecimalField(blank=True, decimal_places=4, editable=False, max_digits=8, null=True, verbose_name='实际图片比例')),
                ('optimized_image', models.ImageField(blank=True, default='', editable=False, max_length=500, null=True, upload_to='optimized/', verbose_name='网页优化图')),
                ('status', models.CharField(choices=[('draft', '草稿'), ('published', '已发布'), ('offline', '已下线')], default='draft', max_length=20, verbose_name='状态')),
                ('sort_order', models.PositiveIntegerField(default=0, verbose_name='排序值')),
                ('created_at', models.DateTimeField(auto_now_add=True, verbose_name='创建时间')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='更新时间')),
                ('key', models.CharField(max_length=80, unique=True, verbose_name='标识')),
                ('name', models.CharField(max_length=200, verbose_name='企业名称')),
                ('description', models.TextField(blank=True, default='', verbose_name='说明')),
                ('image', models.ImageField(blank=True, default='', max_length=500, upload_to='partners/', verbose_name='图片')),
                ('legacy_image_path', models.CharField(blank=True, default='', max_length=500, verbose_name='旧图片路径')),
            ],
            options={
                'ordering': ['sort_order', 'pk'],
                'verbose_name': '合作伙伴',
                'verbose_name_plural': '合作伙伴',
                'permissions': [('publish_partner', 'Can publish partner')],
            },
        ),
        migrations.RunPython(seed_partners, migrations.RunPython.noop),
    ]

