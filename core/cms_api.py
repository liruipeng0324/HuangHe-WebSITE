from collections import defaultdict

from django.db import DatabaseError
from django.http import JsonResponse
from django.db.models import Prefetch, prefetch_related_objects

from .cms_images import resolve_content_image
from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    Honor,
    PageSection,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)


class RequiredContentMissing(Exception):
    pass


PAGE_KEYS = ('about', 'market', 'contact')


def _serialize_company_profile(profile):
    highlights = getattr(profile, 'active_highlights', None)
    if highlights is None:
        highlights = profile.highlights.filter(is_active=True).order_by('sort_order', 'pk')
    return {
        'name': profile.name,
        'englishName': profile.english_name,
        'intro': profile.intro,
        'address': profile.address,
        'hotline': profile.hotline,
        'email': profile.email,
        'highlights': [highlight.label for highlight in highlights],
    }


def _serialize_product(product, scenario_keys, category_keys):
    tags = getattr(product, 'ordered_tags', None)
    if tags is None:
        tags = product.tags.order_by('sort_order', 'pk')
    features = getattr(product, 'ordered_features', None)
    if features is None:
        features = product.features.order_by('sort_order', 'pk')
    return {
        'key': product.key,
        'title': product.title,
        'voltage': product.voltage,
        'summary': product.summary,
        'specification': product.specification,
        'image': resolve_content_image(product),
        'isFeatured': product.is_featured,
        'tags': [tag.label for tag in tags],
        'featureList': [feature.content for feature in features],
        'scenarioKeys': scenario_keys,
        'categoryKeys': category_keys,
    }


def _serialize_scenario(scenario, related_product_keys):
    return {
        'key': scenario.key,
        'title': scenario.title,
        'englishTitle': scenario.english_title,
        'description': scenario.description,
        'icon': scenario.icon,
        'image': resolve_content_image(scenario),
        'relatedProductKeys': related_product_keys,
    }


def _serialize_category(category, product_keys):
    return {
        'key': category.key,
        'title': category.title,
        'label': category.label,
        'note': category.note,
        'productKeys': product_keys,
    }


def _serialize_honor(honor):
    return {
        'key': honor.key,
        'title': honor.title,
        'year': honor.year,
        'category': honor.category,
        'description': honor.description,
        'image': resolve_content_image(honor),
    }


def _serialize_page_section(section):
    return {
        'sectionKey': section.section_key,
        'title': section.title,
        'subtitle': section.subtitle,
        'body': section.body,
        'image': resolve_content_image(section),
    }


def _isoformat(value):
    return value.isoformat() if value else ''


def build_site_content_payload():
    try:
        company_profile = CompanyProfile.objects.get(key='main')
        prefetch_related_objects(
            [company_profile],
            Prefetch(
                'highlights',
                queryset=CompanyHighlight.objects.filter(is_active=True).order_by('sort_order', 'pk'),
                to_attr='active_highlights',
            ),
        )
    except CompanyProfile.DoesNotExist as exc:
        raise RequiredContentMissing from exc

    products = list(
        Product.objects.filter(status='published')
        .prefetch_related(
            Prefetch('tags', queryset=ProductTag.objects.order_by('sort_order', 'pk'), to_attr='ordered_tags'),
            Prefetch('features', queryset=ProductFeature.objects.order_by('sort_order', 'pk'), to_attr='ordered_features'),
        )
        .order_by('sort_order', 'pk')
    )
    scenarios = list(ApplicationScenario.objects.filter(status='published').order_by('sort_order', 'pk'))
    categories = list(ProductCategory.objects.filter(status='published').order_by('sort_order', 'pk'))
    honors = list(Honor.objects.filter(status='published').order_by('sort_order', 'pk'))
    sections = list(PageSection.objects.filter(status='published').order_by('sort_order', 'pk'))

    product_ids = [product.pk for product in products]
    scenario_ids = [scenario.pk for scenario in scenarios]
    category_ids = [category.pk for category in categories]

    scenario_product_keys = defaultdict(list)
    product_scenario_keys = defaultdict(list)
    scenario_links = ScenarioProduct.objects.filter(
        scenario_id__in=scenario_ids,
        product_id__in=product_ids,
    ).select_related('scenario', 'product').order_by('sort_order', 'pk')
    for link in scenario_links:
        scenario_product_keys[link.scenario_id].append(link.product.key)
        product_scenario_keys[link.product_id].append(link.scenario.key)

    category_product_keys = defaultdict(list)
    product_category_keys = defaultdict(list)
    category_links = CategoryProduct.objects.filter(
        category_id__in=category_ids,
        product_id__in=product_ids,
    ).select_related('category', 'product').order_by('sort_order', 'pk')
    for link in category_links:
        category_product_keys[link.category_id].append(link.product.key)
        product_category_keys[link.product_id].append(link.category.key)

    page_sections = {page_key: {} for page_key in PAGE_KEYS}
    for section in sections:
        page_sections[section.page_key][section.section_key] = _serialize_page_section(section)

    updated_at_values = [company_profile.updated_at]
    updated_at_values.extend(product.updated_at for product in products)
    updated_at_values.extend(scenario.updated_at for scenario in scenarios)
    updated_at_values.extend(category.updated_at for category in categories)
    updated_at_values.extend(honor.updated_at for honor in honors)
    updated_at_values.extend(section.updated_at for section in sections)

    return {
        'schemaVersion': 1,
        'updatedAt': _isoformat(max(updated_at_values)),
        'companyProfile': _serialize_company_profile(company_profile),
        'productCatalog': [
            _serialize_product(
                product,
                product_scenario_keys[product.pk],
                product_category_keys[product.pk],
            )
            for product in products
        ],
        'applicationScenarios': [
            _serialize_scenario(scenario, scenario_product_keys[scenario.pk])
            for scenario in scenarios
        ],
        'productCategories': [
            _serialize_category(category, category_product_keys[category.pk])
            for category in categories
        ],
        'honors': [_serialize_honor(honor) for honor in honors],
        'pageSections': page_sections,
    }


def site_content(request):
    if request.method != 'GET':
        return JsonResponse({'detail': '仅支持 GET 请求。'}, status=405)
    try:
        payload = build_site_content_payload()
    except RequiredContentMissing:
        return JsonResponse({'message': '网站内容尚未初始化'}, status=503)
    except DatabaseError:
        return JsonResponse({'message': '网站内容暂时不可用'}, status=503)
    return JsonResponse(payload)
