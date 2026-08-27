from django.db import migrations


PARTNERS = (
    ('baowu', '宝武集团', '/cable-assets/partners/宝武集团.png', '/cable-assets/partners/宝武集团.jpg'),
    ('state-grid', '国家电网', '/cable-assets/partners/国家电网.png', '/cable-assets/partners/国家电网.jpg'),
    ('national-energy', '国家能源集团', '/cable-assets/partners/国家能源集团.png', '/cable-assets/partners/国家能源集团.jpg'),
    ('powerchina', '中国电建', '/cable-assets/partners/中国电建.png', '/cable-assets/partners/中国电建.jpg'),
    ('china-unicom', '中国联通', '/cable-assets/partners/中国联通.png', '/cable-assets/partners/中国联通.jpg'),
    ('energy-china', '中国能建', '/cable-assets/partners/中国能建.png', '/cable-assets/partners/中国能建.jpg'),
    ('petrochina', '中国石油', '/cable-assets/partners/中国石油.png', '/cable-assets/partners/中国石油.jpg'),
    ('wuhan-railway', '武汉铁路局', '/cable-assets/partners/武汉铁路局.png', ''),
    ('shanhe-group', '山河集团', '/cable-assets/partners/山河集团.png', ''),
    ('jieneng-electric', '捷能电力', '/cable-assets/partners/捷能电力.png', ''),
    ('vanke', '万科', '/cable-assets/partners/万科.png', ''),
    ('worldwide', 'Worldwide', '/cable-assets/partners/Worldwide.png', ''),
    ('cccc-third-construction', '中建三局第一建设工程有限公司', '/cable-assets/partners/中建三局第一建设工程.png', ''),
    ('baosteel', '宝钢', '/cable-assets/partners/宝钢.png', ''),
)


def refresh_partner_assets(apps, schema_editor):
    partner_model = apps.get_model('core', 'Partner')
    for sort_order, (key, name, image, previous_image) in enumerate(PARTNERS):
        partner, created = partner_model.objects.get_or_create(
            key=key,
            defaults={
                'name': name,
                'legacy_image_path': image,
                'status': 'published',
                'sort_order': sort_order,
            },
        )
        if created:
            continue

        update_fields = []
        if not partner.legacy_image_path or partner.legacy_image_path == previous_image:
            partner.legacy_image_path = image
            update_fields.append('legacy_image_path')
        if update_fields:
            partner.save(update_fields=update_fields)


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0014_partner'),
    ]

    operations = [
        migrations.RunPython(refresh_partner_assets, migrations.RunPython.noop),
    ]
