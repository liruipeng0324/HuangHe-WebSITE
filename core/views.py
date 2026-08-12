import json
from pathlib import Path

from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET

from .models import ContactInquiry, News

FRONTEND_INDEX = Path(__file__).resolve().parent.parent / 'frontend' / 'dist' / 'index.html'


def _news_image_url(news):
    image = news.image
    image_name = str(image or '')
    if not image_name:
        return ''
    if image_name.startswith('/cable-assets/'):
        return image_name
    return image.url


@ensure_csrf_cookie
def home(request, **kwargs):
    return HttpResponse(FRONTEND_INDEX.read_text(encoding='utf-8'), content_type='text/html; charset=utf-8')


def contact_inquiry(request):
    if request.method != 'POST':
        return JsonResponse({'ok': False, 'message': '仅支持 POST 请求'}, status=405)
    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST
    name = str(payload.get('name', '')).strip()
    phone = str(payload.get('phone', '')).strip()
    message = str(payload.get('message', '')).strip()
    if not name or not phone:
        return JsonResponse({'ok': False, 'message': '请填写姓名和联系电话'}, status=400)
    inquiry = ContactInquiry.objects.create(name=name, phone=phone, message=message)
    return JsonResponse({'ok': True, 'id': inquiry.id, 'message': '咨询已提交'})


def _news_payload(news):
    published_at = news.published_at
    local_published_at = published_at
    if published_at and timezone.is_aware(published_at):
        local_published_at = timezone.localtime(published_at)

    return {
        'id': news.id,
        'date': local_published_at.date().isoformat() if local_published_at else '',
        'tag': news.tag,
        'title': news.title,
        'summary': news.summary,
        'image': _news_image_url(news),
        'content': news.content,
        'author': news.author,
        'publishedAt': published_at.isoformat() if published_at else None,
        'isFeatured': news.is_featured,
    }


@require_GET
def news_list(request):
    news_items = News.objects.filter(status='published').order_by(
        '-is_featured',
        'sort_order',
        '-published_at',
    )
    return JsonResponse({'items': [_news_payload(news) for news in news_items]})


@require_GET
def news_detail(request, news_id):
    news = get_object_or_404(News.objects.filter(status='published'), pk=news_id)
    return JsonResponse(_news_payload(news))
