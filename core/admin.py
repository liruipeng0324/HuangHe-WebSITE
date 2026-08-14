from django.contrib import admin
from django.core.exceptions import FieldDoesNotExist, ValidationError
from django.utils.html import format_html

from .cms_permissions import allowed_status_choices, can_publish, has_model_permission
from .models import (
    ApplicationScenario,
    CategoryProduct,
    CompanyHighlight,
    CompanyProfile,
    ContactInquiry,
    Honor,
    News,
    PageSection,
    Product,
    ProductCategory,
    ProductFeature,
    ProductTag,
    ScenarioProduct,
)


class CmsAdminMixin:
    def get_readonly_fields(self, request, obj=None):
        readonly_fields = super().get_readonly_fields(request, obj)
        if isinstance(readonly_fields, str):
            readonly_fields = (readonly_fields,)
        else:
            readonly_fields = tuple(readonly_fields)

        for field_name in ('created_at', 'updated_at'):
            try:
                self.model._meta.get_field(field_name)
            except FieldDoesNotExist:
                continue
            if field_name not in readonly_fields:
                readonly_fields += (field_name,)

        if obj is not None:
            try:
                self.model._meta.get_field('key')
            except FieldDoesNotExist:
                pass
            else:
                if 'key' not in readonly_fields:
                    readonly_fields += ('key',)

        return readonly_fields

    def get_form(self, request, obj=None, **kwargs):
        form_class = super().get_form(request, obj, **kwargs)
        if 'status' not in form_class.base_fields:
            return form_class

        user = getattr(request, 'user', None)
        model = self.model
        status_choices = allowed_status_choices(user, model)

        class CmsStatusForm(form_class):
            def __init__(self, *args, **form_kwargs):
                super().__init__(*args, **form_kwargs)
                self.fields['status'].choices = status_choices

            def clean_status(self, _model=model, _user=user):
                status = self.cleaned_data['status']
                if (
                    self.instance.pk
                    and self.instance.status == 'published'
                    and not can_publish(_user, _model)
                    and status == 'draft'
                ):
                    raise ValidationError(
                        'Published content cannot be changed back to draft without publish permission.'
                    )
                return status

        CmsStatusForm.base_fields['status'].choices = status_choices
        CmsStatusForm.__name__ = f'{form_class.__name__}WithCmsStatus'
        return CmsStatusForm

    @admin.display(description='图片缩略图', ordering='image')
    def image_thumbnail(self, obj):
        image = getattr(obj, 'image', None)
        image_url = ''
        if image:
            try:
                image_url = image.url
            except (AttributeError, ValueError):
                image_url = ''
        if not image_url:
            image_url = getattr(obj, 'legacy_image_path', '')
        if not image_url:
            return '-'
        return format_html(
            '<img src="{}" alt="" style="width:96px;height:64px;object-fit:cover;border-radius:4px;" />',
            image_url,
        )


class InlineManagedAdminMixin:
    """Manage relationship records through parent inlines."""

    @staticmethod
    def _is_superuser(request):
        return bool(getattr(getattr(request, 'user', None), 'is_superuser', False))

    def get_model_perms(self, request):
        return {}

    def _has_parent_permission(self, request, action):
        if self._is_superuser(request):
            return True
        parent_model = getattr(self, 'parent_model', None)
        if parent_model is None:
            return False
        return has_model_permission(request.user, parent_model, action)

    def has_add_permission(self, request, obj=None):
        return self._has_parent_permission(request, 'add')

    def has_change_permission(self, request, obj=None):
        return self._has_parent_permission(request, 'change')

    def has_delete_permission(self, request, obj=None):
        return self._has_parent_permission(request, 'delete')


class ReadOnlyAdminMixin:
    """Keep records read-only except for superusers."""

    @staticmethod
    def _is_superuser(request):
        return bool(getattr(getattr(request, 'user', None), 'is_superuser', False))

    def has_add_permission(self, request, obj=None):
        return self._is_superuser(request)

    def has_change_permission(self, request, obj=None):
        return self._is_superuser(request)

    def has_delete_permission(self, request, obj=None):
        return self._is_superuser(request)


class ReadOnlyRelationAdminMixin(ReadOnlyAdminMixin):
    """Keep relation records read-only and hidden from the admin menu."""

    def get_model_perms(self, request):
        return {}


class CompanyHighlightInline(InlineManagedAdminMixin, admin.TabularInline):
    model = CompanyHighlight
    extra = 0
    ordering = ('sort_order', 'pk')


class ProductTagInline(InlineManagedAdminMixin, admin.TabularInline):
    model = ProductTag
    extra = 0
    ordering = ('sort_order', 'pk')


class ProductFeatureInline(InlineManagedAdminMixin, admin.TabularInline):
    model = ProductFeature
    extra = 0
    ordering = ('sort_order', 'pk')


class ScenarioProductInline(InlineManagedAdminMixin, admin.TabularInline):
    model = ScenarioProduct
    extra = 0
    ordering = ('sort_order', 'pk')
    autocomplete_fields = ('scenario',)


class CategoryProductInline(InlineManagedAdminMixin, admin.TabularInline):
    model = CategoryProduct
    extra = 0
    ordering = ('sort_order', 'pk')
    autocomplete_fields = ('category',)


@admin.register(ContactInquiry)
class ContactInquiryAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'status', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('name', 'phone', 'message')
    readonly_fields = ('created_at',)


@admin.register(News)
class NewsAdmin(CmsAdminMixin, admin.ModelAdmin):
    list_display = ('title', 'tag', 'image_thumbnail', 'status', 'is_featured', 'sort_order', 'published_at', 'updated_at')
    list_filter = ('status', 'tag', 'is_featured')
    search_fields = ('title', 'summary')
    readonly_fields = ('created_at', 'updated_at')
    ordering = ('-is_featured', 'sort_order', '-published_at')


@admin.register(CompanyProfile)
class CompanyProfileAdmin(ReadOnlyAdminMixin, CmsAdminMixin, admin.ModelAdmin):
    list_display = ('key', 'name', 'hotline', 'email', 'updated_at')
    list_filter = ('updated_at',)
    search_fields = ('key', 'name', 'english_name', 'address', 'hotline', 'email')
    ordering = ('-updated_at',)
    inlines = (CompanyHighlightInline,)


@admin.register(CompanyHighlight)
class CompanyHighlightAdmin(ReadOnlyRelationAdminMixin, admin.ModelAdmin):
    list_display = ('company_profile', 'label', 'sort_order', 'is_active')
    list_filter = ('company_profile', 'is_active')
    search_fields = ('label', 'company_profile__key', 'company_profile__name')
    ordering = ('sort_order', 'pk')


@admin.register(ApplicationScenario)
class ApplicationScenarioAdmin(CmsAdminMixin, admin.ModelAdmin):
    list_display = (
        'key',
        'title',
        'image_thumbnail',
        'status',
        'sort_order',
        'created_at',
        'updated_at',
    )
    list_filter = ('status',)
    search_fields = ('key', 'title', 'english_title', 'description')
    ordering = ('sort_order', 'pk')
    inlines = (ScenarioProductInline,)


@admin.register(Product)
class ProductAdmin(CmsAdminMixin, admin.ModelAdmin):
    list_display = (
        'key',
        'title',
        'image_thumbnail',
        'status',
        'is_featured',
        'sort_order',
        'created_at',
        'updated_at',
    )
    list_filter = ('status', 'is_featured')
    search_fields = ('key', 'title', 'voltage', 'summary', 'specification')
    ordering = ('-is_featured', 'sort_order', '-updated_at')
    inlines = (ProductTagInline, ProductFeatureInline, ScenarioProductInline, CategoryProductInline)


@admin.register(ProductTag)
class ProductTagAdmin(ReadOnlyRelationAdminMixin, admin.ModelAdmin):
    list_display = ('product', 'label', 'sort_order')
    list_filter = ('product',)
    search_fields = ('label', 'product__key', 'product__title')
    ordering = ('sort_order', 'pk')


@admin.register(ProductFeature)
class ProductFeatureAdmin(ReadOnlyRelationAdminMixin, admin.ModelAdmin):
    list_display = ('product', 'content', 'sort_order')
    list_filter = ('product',)
    search_fields = ('content', 'product__key', 'product__title')
    ordering = ('sort_order', 'pk')


@admin.register(ProductCategory)
class ProductCategoryAdmin(CmsAdminMixin, admin.ModelAdmin):
    list_display = ('key', 'title', 'status', 'sort_order', 'created_at', 'updated_at')
    list_filter = ('status',)
    search_fields = ('key', 'title', 'label', 'note')
    ordering = ('sort_order', 'pk')
    inlines = (CategoryProductInline,)


@admin.register(ScenarioProduct)
class ScenarioProductAdmin(ReadOnlyRelationAdminMixin, admin.ModelAdmin):
    list_display = ('scenario', 'product', 'sort_order')
    list_filter = ('scenario', 'product')
    search_fields = ('scenario__key', 'scenario__title', 'product__key', 'product__title')
    ordering = ('sort_order', 'pk')
    autocomplete_fields = ('scenario', 'product')


@admin.register(CategoryProduct)
class CategoryProductAdmin(ReadOnlyRelationAdminMixin, admin.ModelAdmin):
    list_display = ('category', 'product', 'sort_order')
    list_filter = ('category', 'product')
    search_fields = ('category__key', 'category__title', 'product__key', 'product__title')
    ordering = ('sort_order', 'pk')
    autocomplete_fields = ('category', 'product')


@admin.register(Honor)
class HonorAdmin(CmsAdminMixin, admin.ModelAdmin):
    list_display = (
        'key',
        'title',
        'image_thumbnail',
        'year',
        'category',
        'status',
        'sort_order',
        'created_at',
        'updated_at',
    )
    list_filter = ('status', 'category', 'year')
    search_fields = ('key', 'title', 'category', 'description')
    ordering = ('-year', 'sort_order', '-updated_at')


@admin.register(PageSection)
class PageSectionAdmin(CmsAdminMixin, admin.ModelAdmin):
    list_display = (
        'page_key',
        'section_key',
        'title',
        'image_thumbnail',
        'status',
        'sort_order',
        'created_at',
        'updated_at',
    )
    list_filter = ('page_key', 'status')
    search_fields = ('section_key', 'title', 'subtitle', 'body')
    ordering = ('page_key', 'sort_order', 'pk')
