from django.db import migrations


PRODUCT_KEY = '10kv-power-cable'
NEW_VOLTAGE = '8.7/15kV'
OLD_VOLTAGE = '6/10kV'


def update_10kv_voltage(apps, schema_editor):
    Product = apps.get_model('core', 'Product')
    Product.objects.filter(key=PRODUCT_KEY).update(voltage=NEW_VOLTAGE)


def restore_10kv_voltage(apps, schema_editor):
    Product = apps.get_model('core', 'Product')
    Product.objects.filter(key=PRODUCT_KEY, voltage=NEW_VOLTAGE).update(voltage=OLD_VOLTAGE)


class Migration(migrations.Migration):
    dependencies = [
        ('core', '0006_seed_site_content'),
    ]

    operations = [
        migrations.RunPython(update_10kv_voltage, restore_10kv_voltage),
    ]
