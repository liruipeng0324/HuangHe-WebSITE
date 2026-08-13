# Production static and media mapping

The Django production settings collect frontend files into:

```text
E:\Codex-Space\Web-Building-D\staticfiles
```

The frontend currently uses these public URL prefixes:

- `/static/` for Vite JavaScript and CSS output;
- `/cable-assets/` for local website images copied from `frontend/dist/cable-assets`;
- `/media/` for CMS uploads.

The production web server must serve the prefixes below directly. Do not use Django's `django.views.static.serve` for production traffic.

| URL prefix | Filesystem root |
| --- | --- |
| `/static/` | `STATIC_ROOT` |
| `/cable-assets/` | `STATIC_ROOT/cable-assets` |
| `/media/` | `MEDIA_ROOT` |

For IIS, create three virtual-directory mappings with the URL prefixes above and point them at the corresponding filesystem roots. For Nginx, the equivalent locations are:

```nginx
location /static/ { alias /srv/web-building-d/staticfiles/; }
location /cable-assets/ { alias /srv/web-building-d/staticfiles/cable-assets/; }
location /media/ { alias /srv/web-building-d/media/; }
```

Before release, request one known file from each prefix with `DEBUG=0` and verify HTTP 200. A deployment without these mappings is not release-ready because the current frontend image URLs will return 404.
