from django.db import migrations


CONTENT_GROUPS = ('内容编辑员', '内容发布员')


def grant_change_log_view_permission(apps, schema_editor):
    Group = apps.get_model('auth', 'Group')
    Permission = apps.get_model('auth', 'Permission')
    ContentType = apps.get_model('contenttypes', 'ContentType')

    content_type, _created = ContentType.objects.get_or_create(
        app_label='core',
        model='cmschangelog',
    )
    permission, _created = Permission.objects.get_or_create(
        content_type=content_type,
        codename='view_cmschangelog',
        defaults={'name': 'Can view CMS change log'},
    )
    for group in Group.objects.filter(name__in=CONTENT_GROUPS):
        group.permissions.add(permission)


class Migration(migrations.Migration):
    dependencies = [
        ('core', '0008_cms_change_log'),
    ]

    operations = [
        migrations.RunPython(grant_change_log_view_permission, migrations.RunPython.noop),
    ]
