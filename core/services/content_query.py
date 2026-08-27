from collections import defaultdict
from dataclasses import dataclass

from django.db.models import Prefetch, prefetch_related_objects

from ..models import (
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


class RequiredContentMissing(Exception):
    pass


@dataclass(frozen=True)
class PublishedContent:
    company_profile: CompanyProfile
    products: list
    scenarios: list
    categories: list
    honors: list
    technical_achievements: list
    page_sections: list
    homepage_screens: list
    partners: list
    scenario_product_keys: dict
    product_scenario_keys: dict
    category_product_keys: dict
    product_category_keys: dict


def get_main_company_profile():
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
    return company_profile


def get_published_products():
    return list(
        Product.objects.filter(status='published')
        .prefetch_related(
            Prefetch('tags', queryset=ProductTag.objects.order_by('sort_order', 'pk'), to_attr='ordered_tags'),
            Prefetch('features', queryset=ProductFeature.objects.order_by('sort_order', 'pk'), to_attr='ordered_features'),
        )
        .order_by('sort_order', 'pk')
    )


def get_published_scenarios():
    return list(ApplicationScenario.objects.filter(status='published').order_by('sort_order', 'pk'))


def get_published_categories():
    return list(ProductCategory.objects.filter(status='published').order_by('sort_order', 'pk'))


def get_published_honors():
    return list(Honor.objects.filter(status='published').order_by('sort_order', 'pk'))


def get_published_technical_achievements():
    return list(TechnicalAchievement.objects.filter(status='published').order_by('sort_order', 'pk'))


def get_published_page_sections():
    return list(PageSection.objects.filter(status='published').order_by('sort_order', 'pk'))


def get_published_homepage_screens():
    return list(
        HomepageScreen.objects.filter(status='published', is_visible=True)
        .order_by('sort_order', 'pk')
    )


def get_published_partners():
    return list(Partner.objects.filter(status='published').order_by('sort_order', 'pk'))


def get_published_relations(products, scenarios, categories):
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

    return {
        'scenario_product_keys': scenario_product_keys,
        'product_scenario_keys': product_scenario_keys,
        'category_product_keys': category_product_keys,
        'product_category_keys': product_category_keys,
    }


def query_published_content():
    company_profile = get_main_company_profile()
    products = get_published_products()
    scenarios = get_published_scenarios()
    categories = get_published_categories()
    honors = get_published_honors()
    technical_achievements = get_published_technical_achievements()
    page_sections = get_published_page_sections()
    homepage_screens = get_published_homepage_screens()
    partners = get_published_partners()
    relations = get_published_relations(products, scenarios, categories)
    return PublishedContent(
        company_profile=company_profile,
        products=products,
        scenarios=scenarios,
        categories=categories,
        honors=honors,
        technical_achievements=technical_achievements,
        page_sections=page_sections,
        homepage_screens=homepage_screens,
        partners=partners,
        **relations,
    )
