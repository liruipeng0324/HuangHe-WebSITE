from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('core', '0007_update_10kv_product_voltage'),
    ]

    operations = [
        migrations.CreateModel(
            name='CmsChangeLog',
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
                ('model_label', models.CharField(db_index=True, max_length=120, verbose_name='模型')),
                ('object_id', models.CharField(db_index=True, max_length=100, verbose_name='对象标识')),
                ('object_repr', models.CharField(blank=True, default='', max_length=255, verbose_name='对象')),
                (
                    'action',
                    models.CharField(
                        choices=[('create', '新增'), ('change', '修改'), ('delete', '删除')],
                        db_index=True,
                        max_length=20,
                        verbose_name='动作',
                    ),
                ),
                (
                    'created_at',
                    models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='时间'),
                ),
                ('summary', models.JSONField(blank=True, default=dict, verbose_name='变更摘要')),
                (
                    'operator',
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name='cms_change_logs',
                        to=settings.AUTH_USER_MODEL,
                        verbose_name='操作者',
                    ),
                ),
            ],
            options={
                'verbose_name': 'CMS 变更记录',
                'verbose_name_plural': 'CMS 变更记录',
                'ordering': ['-created_at', '-pk'],
            },
        ),
    ]
