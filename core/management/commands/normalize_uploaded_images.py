from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand

from ...models import (
    ApplicationScenario,
    Honor,
    HomepageScreen,
    News,
    PageSection,
    Product,
    TechnicalAchievement,
)


MODEL_MAP = {
    'news': News,
    'homepage': HomepageScreen,
    'scenario': ApplicationScenario,
    'product': Product,
    'honor': Honor,
    'technical': TechnicalAchievement,
    'page': PageSection,
}


class Command(BaseCommand):
    help = '为 CMS 已上传图片补齐尺寸元数据和网页优化图。'

    def add_arguments(self, parser):
        parser.add_argument(
            '--model',
            choices=tuple(MODEL_MAP),
            help='只处理指定模型；不传则处理全部 CMS 图片模型。',
        )

    def handle(self, *args, **options):
        model_names = [options['model']] if options.get('model') else list(MODEL_MAP)
        processed = 0
        skipped = 0

        for model_name in model_names:
            model = MODEL_MAP[model_name]
            for instance in model.objects.all().iterator():
                source = getattr(instance, instance.source_image_field, None)
                source_name = getattr(source, 'name', '') or str(source or '')
                if not source_name or source_name.startswith(('/cable-assets/', 'cable-assets/')):
                    skipped += 1
                    continue

                before = (
                    str(getattr(instance.optimized_image, 'name', '') or ''),
                    instance.image_width,
                    instance.image_height,
                    instance.image_ratio,
                )
                try:
                    instance.ensure_image_variant()
                    instance.save()
                except (ValidationError, OSError):
                    skipped += 1
                    continue

                after = (
                    str(getattr(instance.optimized_image, 'name', '') or ''),
                    instance.image_width,
                    instance.image_height,
                    instance.image_ratio,
                )
                if before == after:
                    skipped += 1
                else:
                    processed += 1

        self.stdout.write(f'processed={processed} skipped={skipped}')
