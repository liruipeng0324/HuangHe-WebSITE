from collections import Counter

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core import content_seed
from core.models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    Honor,
    HomepageScreen,
    PageSection,
    Partner,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
    TechnicalAchievement,
)


def _is_empty(value):
    return value is None or value == ''


def _apply_fields(instance, defaults, mode):
    if mode == 'default':
        return []

    if mode == 'fill-empty':
        fields = [
            field
            for field, value in defaults.items()
            if _is_empty(getattr(instance, field)) and not _is_empty(value)
        ]
    else:
        fields = [
            field
            for field, value in defaults.items()
            if getattr(instance, field) != value
        ]

    if fields:
        for field in fields:
            setattr(instance, field, defaults[field])
        instance.save(update_fields=fields)
    return fields


def _ensure(model, lookup, defaults, mode, stats):
    instance, created = model.objects.get_or_create(
        **lookup,
        defaults=defaults,
    )
    if created:
        stats['created'] += 1
        return instance

    if _apply_fields(instance, defaults, mode):
        stats['updated'] += 1
    else:
        stats['skipped'] += 1
    return instance


def _seed_site_content(mode):
    frozen = content_seed
    stats = Counter(created=0, skipped=0, updated=0)

    with transaction.atomic():
        company_profile = _ensure(
            CompanyProfile,
            {'key': frozen.COMPANY_PROFILE['key']},
            {
                key: value
                for key, value in frozen.COMPANY_PROFILE.items()
                if key != 'key'
            },
            mode,
            stats,
        )
        for sort_order, label in enumerate(frozen.COMPANY_HIGHLIGHTS):
            _ensure(
                CompanyHighlight,
                {'company_profile_id': company_profile.pk, 'label': label},
                {'sort_order': sort_order, 'is_active': True},
                mode,
                stats,
            )

        scenarios = {}
        for sort_order, item in enumerate(frozen.APPLICATION_SCENARIOS):
            scenarios[item['key']] = _ensure(
                ApplicationScenario,
                {'key': item['key']},
                {
                    'title': item['title'],
                    'english_title': item['english_title'],
                    'description': item['description'],
                    'icon': item['icon'],
                    'legacy_image_path': item['image'],
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )

        products = {}
        for sort_order, item in enumerate(frozen.PRODUCT_CATALOG):
            products[item['key']] = _ensure(
                Product,
                {'key': item['key']},
                {
                    'title': item['title'],
                    'voltage': item['voltage'],
                    'summary': item.get('summary', ''),
                    'specification': item.get('specification', ''),
                    'legacy_image_path': item['image'],
                    'is_featured': item.get('is_featured', False),
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )
            for tag_sort_order, label in enumerate(item['tags']):
                _ensure(
                    ProductTag,
                    {'product_id': products[item['key']].pk, 'label': label},
                    {'sort_order': tag_sort_order},
                    mode,
                    stats,
                )
            for feature_sort_order, content in enumerate(item['features']):
                _ensure(
                    ProductFeature,
                    {
                        'product_id': products[item['key']].pk,
                        'content': content,
                    },
                    {'sort_order': feature_sort_order},
                    mode,
                    stats,
                )

        categories = {}
        for sort_order, item in enumerate(frozen.PRODUCT_CATEGORIES):
            categories[item['key']] = _ensure(
                ProductCategory,
                {'key': item['key']},
                {
                    'title': item['title'],
                    'label': item['label'],
                    'note': item['note'],
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )

        for scenario in frozen.APPLICATION_SCENARIOS:
            for sort_order, product_key in enumerate(scenario['related_product_keys']):
                _ensure(
                    ScenarioProduct,
                    {
                        'scenario_id': scenarios[scenario['key']].pk,
                        'product_id': products[product_key].pk,
                    },
                    {'sort_order': sort_order},
                    mode,
                    stats,
                )

        for category in frozen.PRODUCT_CATEGORIES:
            for sort_order, product_key in enumerate(category['product_keys']):
                _ensure(
                    CategoryProduct,
                    {
                        'category_id': categories[category['key']].pk,
                        'product_id': products[product_key].pk,
                    },
                    {'sort_order': sort_order},
                    mode,
                    stats,
                )

        for sort_order, item in enumerate(frozen.HONORS):
            _ensure(
                Honor,
                {'key': item['key']},
                {
                    'title': item['title'],
                    'year': item.get('year'),
                    'category': item['category'],
                    'description': item['description'],
                    'legacy_image_path': item['image'],
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )

        for sort_order, item in enumerate(frozen.TECHNICAL_ACHIEVEMENTS):
            _ensure(
                TechnicalAchievement,
                {'key': item['key']},
                {
                    'title': item['title'],
                    'category': item.get('category', ''),
                    'description': item.get('description', ''),
                    'ratio': item.get('ratio', 1),
                    'legacy_image_path': item.get('image', ''),
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )

        for sort_order, item in enumerate(frozen.PARTNERS):
            _ensure(
                Partner,
                {'key': item['key']},
                {
                    'name': item['name'],
                    'description': item.get('description', ''),
                    'legacy_image_path': item.get('image', ''),
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )

        for sort_order, item in enumerate(frozen.PAGE_SECTIONS):
            _ensure(
                PageSection,
                {
                    'page_key': item['page_key'],
                    'section_key': item['section_key'],
                },
                {
                    'title': item.get('title', ''),
                    'subtitle': item.get('subtitle', ''),
                    'body': item.get('body', ''),
                    'legacy_image_path': item.get('image', ''),
                    'status': 'published',
                    'sort_order': sort_order,
                },
                mode,
                stats,
            )

        for item in frozen.HOMEPAGE_SCREENS:
            _ensure(
                HomepageScreen,
                {'key': item['key']},
                {
                    'title': item.get('title', ''),
                    'label': item.get('label', ''),
                    'is_visible': item.get('is_visible', True),
                    'legacy_background_path': item.get('legacy_background_path', ''),
                    'desktop_height_vh': item.get('desktop_height_vh', 100),
                    'mobile_height_vh': item.get('mobile_height_vh', 100),
                    'container_mode': item.get('container_mode', 'frame'),
                    'status': 'published',
                    'sort_order': item.get('sort_order', 0),
                },
                mode,
                stats,
            )

    return stats


class Command(BaseCommand):
    help = (
        'Seed missing site content from the frozen 0006 dataset. '
        'Existing records are preserved by default.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--fill-empty',
            action='store_true',
            help='Fill only empty fields on existing seeded records.',
        )
        parser.add_argument(
            '--replace',
            action='store_true',
            help='Replace managed fields on existing seeded records.',
        )

    def handle(self, *args, **options):
        if options['fill_empty'] and options['replace']:
            raise CommandError('Use either --fill-empty or --replace, not both.')

        mode = (
            'replace'
            if options['replace']
            else 'fill-empty'
            if options['fill_empty']
            else 'default'
        )
        stats = _seed_site_content(mode)
        self.stdout.write(
            f'seed_site_content: mode={mode} '
            f'created={stats["created"]} '
            f'skipped={stats["skipped"]} '
            f'updated={stats["updated"]}'
        )
