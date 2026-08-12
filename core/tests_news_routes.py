from django.test import TestCase


class NewsDetailShellRouteTests(TestCase):
    def test_news_detail_path_serves_frontend_shell(self):
        response = self.client.get('/news/42/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers['Content-Type'], 'text/html; charset=utf-8')
