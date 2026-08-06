"""URL configuration for config project."""
from django.contrib import admin
from django.urls import path, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from pathlib import Path
from core.views import contact_inquiry, home

_CABLE = str(Path(__file__).resolve().parent.parent / 'frontend' / 'dist' / 'cable-assets')

urlpatterns = [
    re_path(r'^cable-assets/(?P<path>.*)$', serve, {'document_root': _CABLE}),
    path('admin/', admin.site.urls),
    path('', home, name='home'),
    path('about/', home, name='about'),
    path('products/', home, name='products'),
    path('market/', home, name='market'),
    path('news/', home, name='news'),
    path('honors/', home, name='honors'),
    path('contact/', home, name='contact'),
    path('api/contact-inquiries/', contact_inquiry, name='contact-inquiry'),
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=str(Path(__file__).resolve().parent.parent / 'frontend' / 'dist'))
