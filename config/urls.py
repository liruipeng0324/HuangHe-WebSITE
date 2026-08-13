"""URL configuration for config project."""
from django.contrib import admin
from django.urls import path, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from pathlib import Path
from core.views import contact_inquiry, home, news_detail, news_list
from core.cms_api import site_content

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', home, name='home'),
    path('about/', home, name='about'),
    path('products/', home, name='products'),
    path('market/', home, name='market'),
    path('news/', home, name='news'),
    path('news/<int:news_id>/', home, name='news-detail-page'),
    path('honors/', home, name='honors'),
    path('contact/', home, name='contact'),
    path('api/contact-inquiries/', contact_inquiry, name='contact-inquiry'),
    path('api/news/', news_list, name='news-list'),
    path('api/news/<int:news_id>/', news_detail, name='news-detail'),
    path('api/site-content/', site_content, name='site-content'),
]

if settings.DEBUG:
    _CABLE = str(Path(__file__).resolve().parent.parent / 'frontend' / 'dist' / 'cable-assets')
    urlpatterns.insert(0, re_path(r'^cable-assets/(?P<path>.*)$', serve, {'document_root': _CABLE}))
    urlpatterns += static(settings.STATIC_URL, document_root=str(Path(__file__).resolve().parent.parent / 'frontend' / 'dist'))
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
