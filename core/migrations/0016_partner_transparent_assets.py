from django.db import migrations


PARTNER_ASSETS = (
    ('baowu', '宝武集团.png'),
    ('state-grid', '国家电网.png'),
    ('national-energy', '国家能源集团.png'),
    ('powerchina', '中国电建.png'),
    ('china-unicom', '中国联通.png'),
    ('energy-china', '中国能建.png'),
    ('petrochina', '中国石油.png'),
    ('wuhan-railway', '武汉铁路局.png'),
    ('shanhe-group', '山河集团.png'),
    ('jieneng-electric', '捷能电力.png'),
    ('vanke', '万科.png'),
    ('worldwide', 'Worldwide.png'),
    ('cccc-third-construction', '中建三局第一建设工程.png'),
    ('baosteel', '宝钢.png'),
)


def switch_partner_assets(apps, schema_editor):
    partner_model = apps.get_model('core', 'Partner')
    for key, filename in PARTNER_ASSETS:
        partner = partner_model.objects.filter(key=key).first()
        if partner is None:
            continue
        if partner.legacy_image_path.startswith('/cable-assets/partners/'):
            partner.legacy_image_path = f'/cable-assets/partners/normalized/{filename}'
            partner.save(update_fields=['legacy_image_path'])


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0015_partner_asset_refresh'),
    ]

    operations = [
        migrations.RunPython(switch_partner_assets, migrations.RunPython.noop),
    ]
