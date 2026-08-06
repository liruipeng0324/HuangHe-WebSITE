import json
from pathlib import Path

from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie

from .models import ContactInquiry

FRONTEND_INDEX = Path(__file__).resolve().parent.parent / 'frontend' / 'dist' / 'index.html'


@ensure_csrf_cookie
def home(request):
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
