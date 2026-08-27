from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand

from ... import content_seed
from ...services.image_processing import normalize_partner_image


class Command(BaseCommand):
    help = '将合作伙伴静态素材生成透明背景版本，并保持主体占比在60%至80%。'

    def add_arguments(self, parser):
        parser.add_argument(
            '--source-dir',
            default=str(settings.BASE_DIR / 'frontend' / 'public' / 'cable-assets' / 'partners'),
            help='原始合作伙伴素材目录。',
        )
        parser.add_argument(
            '--output-dir',
            default=str(
                settings.BASE_DIR
                / 'frontend'
                / 'public'
                / 'cable-assets'
                / 'partners'
                / 'normalized'
            ),
            help='透明素材输出目录。',
        )

    def handle(self, *args, **options):
        source_dir = Path(options['source_dir'])
        output_dir = Path(options['output_dir'])
        output_dir.mkdir(parents=True, exist_ok=True)
        processed = 0
        skipped = 0

        for item in content_seed.PARTNERS:
            source_name = Path(item['image']).name
            source_path = source_dir / source_name
            if not source_path.exists():
                skipped += 1
                self.stderr.write(f'skipped missing={source_path}')
                continue

            with source_path.open('rb') as source_file:
                output_name, output_file = normalize_partner_image(
                    File(source_file, name=source_path.name)
                )
                output_path = output_dir / output_name
                output_path.write_bytes(output_file.read())
            processed += 1

        self.stdout.write(f'processed={processed} skipped={skipped}')
