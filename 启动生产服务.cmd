@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo Set production environment variables before starting:
echo   DJANGO_DEBUG=0
echo   DJANGO_SECRET_KEY=^<secret^>
echo   DJANGO_ALLOWED_HOSTS=^<domain^>
echo   DJANGO_DB_ENGINE=mysql
echo   DJANGO_DB_NAME=^<database^>
echo   DJANGO_DB_USER=^<user^>
echo   DJANGO_DB_PASSWORD=^<password^>
echo   DJANGO_DB_HOST=^<host^>
echo   DJANGO_DB_PORT=3306
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-production.ps1"
exit /b %ERRORLEVEL%
