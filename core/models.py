from django.db import models


class ContactInquiry(models.Model):
    name = models.CharField('姓名 / 公司名称', max_length=120)
    phone = models.CharField('联系电话', max_length=40)
    message = models.TextField('需求简述', blank=True)
    status = models.CharField(
        '处理状态',
        max_length=20,
        choices=[('new', '待处理'), ('contacted', '已联系'), ('closed', '已关闭')],
        default='new',
    )
    created_at = models.DateTimeField('提交时间', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = '项目咨询'
        verbose_name_plural = '项目咨询'

    def __str__(self):
        return f'{self.name} · {self.phone}'
