import json
import hashlib
import re
from pathlib import Path

from django.conf import settings
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie

from .models import ContactInquiry, News

FRONTEND_INDEX = Path(__file__).resolve().parent.parent / 'frontend' / 'dist' / 'index.html'
MAX_CONTACT_BODY_BYTES = 16384
MAX_CONTACT_NAME_LENGTH = 120
MAX_CONTACT_PHONE_LENGTH = 40
MAX_CONTACT_MESSAGE_LENGTH = 4000
PHONE_PATTERN = re.compile(r'^\+?[0-9][0-9\s().-]{6,39}$')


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


def _contact_error(detail, status=400):
    return JsonResponse({'ok': False, 'detail': detail, 'message': detail}, status=status)


def _parse_contact_payload(request):
    if request.content_type != 'application/json':
        return None, '请求必须使用 application/json。'

    content_length = request.META.get('CONTENT_LENGTH')
    try:
        if content_length and int(content_length) > MAX_CONTACT_BODY_BYTES:
            return None, '请求内容过大。'
    except (TypeError, ValueError):
        return None, '请求长度无效。'

    try:
        if content_length:
            body = request.body
        else:
            body = request.read(MAX_CONTACT_BODY_BYTES + 1)
            if len(body) > MAX_CONTACT_BODY_BYTES:
                return None, '请求内容过大。'
        payload = json.loads(body or b'{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, '请求 JSON 无效。'

    if not isinstance(payload, dict):
        return None, '请求 JSON 必须是对象。'

    values = {}
    for field_name, max_length in (
        ('name', MAX_CONTACT_NAME_LENGTH),
        ('phone', MAX_CONTACT_PHONE_LENGTH),
        ('message', MAX_CONTACT_MESSAGE_LENGTH),
    ):
        if field_name not in payload:
            return None, f'{field_name} 为必填字段。'
        value = payload[field_name]
        if not isinstance(value, str):
            return None, f'{field_name} 必须是字符串。'
        value = value.strip()
        if len(value) > max_length:
            return None, f'{field_name} 超出长度限制。'
        values[field_name] = value

    if not values['name'] or not values['phone']:
        return None, '请填写姓名和联系电话。'
    if not PHONE_PATTERN.fullmatch(values['phone']) or not 7 <= len(re.sub(r'\D', '', values['phone'])) <= 20:
        return None, '联系电话格式无效。'
    return values, None


def _contact_rate_limit_key(request):
    client_ip = (request.META.get('REMOTE_ADDR') or 'unknown').strip() or 'unknown'
    digest = hashlib.sha256(client_ip.encode('utf-8')).hexdigest()
    return f'contact-inquiry-rate:{digest}'


def _contact_submission_is_rate_limited(request):
    timeout = getattr(settings, 'CONTACT_INQUIRY_RATE_LIMIT_SECONDS', 60)
    if timeout <= 0:
        return False
    return not cache.add(_contact_rate_limit_key(request), True, timeout=timeout)


def contact_inquiry(request):
    if request.method != 'POST':
        return _contact_error('仅支持 POST 请求。', status=405)

    payload, error = _parse_contact_payload(request)
    if error:
        return _contact_error(error)
    if _contact_submission_is_rate_limited(request):
        return _contact_error('提交过于频繁，请稍后再试。', status=429)

    inquiry = ContactInquiry(
        name=payload['name'],
        phone=payload['phone'],
        message=payload['message'],
    )
    try:
        inquiry.full_clean()
    except ValidationError:
        return _contact_error('提交内容无效。')
    inquiry.save()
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


def news_list(request):
    if request.method != 'GET':
        return JsonResponse({'detail': '仅支持 GET 请求。'}, status=405)
    news_items = News.objects.filter(status='published').order_by(
        '-is_featured',
        'sort_order',
        '-published_at',
    )
    return JsonResponse({'items': [_news_payload(news) for news in news_items]})


def news_detail(request, news_id):
    if request.method != 'GET':
        return JsonResponse({'detail': '仅支持 GET 请求。'}, status=405)
    try:
        news = News.objects.filter(status='published').get(pk=news_id)
    except News.DoesNotExist:
        return JsonResponse({'detail': '资讯不存在。'}, status=404)
    return JsonResponse(_news_payload(news))
