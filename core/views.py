import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.shortcuts import render

from .models import ContactInquiry


def home(request):
    return render(request, 'index.html')


@csrf_exempt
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
