from django.db import DatabaseError
from django.http import JsonResponse

from .services.content_query import RequiredContentMissing, query_published_content
from .services.image_url import resolve_image_metadata, resolve_image_url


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
        'image': resolve_image_url(product),
        'imageMeta': resolve_image_metadata(product),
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
        'image': resolve_image_url(scenario),
        'imageMeta': resolve_image_metadata(scenario),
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
        'image': resolve_image_url(honor),
        'imageMeta': resolve_image_metadata(honor),
        'ratio': (resolve_image_metadata(honor) or {}).get('ratio'),
    }


def _serialize_technical_achievement(achievement):
    image_meta = resolve_image_metadata(achievement)
    return {
        'key': achievement.key,
        'title': achievement.title,
        'category': achievement.category,
        'description': achievement.description,
        'image': resolve_image_url(achievement),
        'imageMeta': image_meta,
        'ratio': image_meta['ratio'] if image_meta else float(achievement.ratio),
    }


def _serialize_page_section(section):
    return {
        'sectionKey': section.section_key,
        'title': section.title,
        'subtitle': section.subtitle,
        'body': section.body,
        'image': resolve_image_url(section),
        'imageMeta': resolve_image_metadata(section),
    }


def _serialize_homepage_screen(screen):
    image_meta = resolve_image_metadata(screen)
    return {
        'key': screen.key,
        'title': screen.title or screen.label,
        'isVisible': screen.is_visible,
        'backgroundImage': resolve_image_url(screen),
        'imageMeta': image_meta,
        'legacyBackgroundPath': screen.legacy_background_path,
        'desktopHeightVh': screen.desktop_height_vh,
        'mobileHeightVh': screen.mobile_height_vh,
        'containerMode': screen.container_mode,
        'sortOrder': screen.sort_order,
    }


def _serialize_partner(partner):
    return {
        'key': partner.key,
        'name': partner.name,
        'description': partner.description,
        'image': resolve_image_url(partner),
        'imageMeta': resolve_image_metadata(partner),
    }


def _isoformat(value):
    return value.isoformat() if value else ''


def build_site_content_payload():
    content = query_published_content()
    company_profile = content.company_profile
    products = content.products
    scenarios = content.scenarios
    categories = content.categories
    honors = content.honors
    technical_achievements = content.technical_achievements
    sections = content.page_sections
    homepage_screens = content.homepage_screens
    partners = content.partners
    scenario_product_keys = content.scenario_product_keys
    product_scenario_keys = content.product_scenario_keys
    category_product_keys = content.category_product_keys
    product_category_keys = content.product_category_keys

    page_sections = {page_key: {} for page_key in PAGE_KEYS}
    for section in sections:
        page_sections[section.page_key][section.section_key] = _serialize_page_section(section)

    updated_at_values = [company_profile.updated_at]
    updated_at_values.extend(product.updated_at for product in products)
    updated_at_values.extend(scenario.updated_at for scenario in scenarios)
    updated_at_values.extend(category.updated_at for category in categories)
    updated_at_values.extend(honor.updated_at for honor in honors)
    updated_at_values.extend(item.updated_at for item in technical_achievements)
    updated_at_values.extend(section.updated_at for section in sections)
    updated_at_values.extend(screen.updated_at for screen in homepage_screens)
    updated_at_values.extend(partner.updated_at for partner in partners)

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
        'technicalAchievements': [
            _serialize_technical_achievement(item) for item in technical_achievements
        ],
        'pageSections': page_sections,
        'homepageScreens': [_serialize_homepage_screen(screen) for screen in homepage_screens],
        'partners': [_serialize_partner(partner) for partner in partners],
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
