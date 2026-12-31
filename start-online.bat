@echo off
setlocal
cd /d "%~dp0"
set "ROOT=%CD%"

set "PHP_EXE=C:\xampp\php\php.exe"
set "MYSQL_EXE=C:\xampp\mysql\bin\mysqld.exe"
set "CF_EXE=%LOCALAPPDATA%\cloudflared\cloudflared.exe"

if not exist "%PHP_EXE%" (
    echo [ERROR] PHP not found at "%PHP_EXE%"
    pause
    exit /b 1
)

if not exist "%CF_EXE%" (
    echo [ERROR] cloudflared not found at "%CF_EXE%"
    pause
    exit /b 1
)

tasklist /FI "IMAGENAME eq mysqld.exe" 2>nul | find /I "mysqld.exe" >nul
if errorlevel 1 (
    if exist "%MYSQL_EXE%" (
        echo Starting MySQL...
        start "XAMPP MySQL" /MIN "%MYSQL_EXE%" --defaults-file=C:\xampp\mysql\bin\my.ini --standalone
        timeout /t 3 /nobreak >nul
    )
)

netstat -ano | findstr ":8085 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo Starting local PHP server on http://127.0.0.1:8085 ...
    start "Atraxix PHP Server (8085)" /MIN "%PHP_EXE%" -S 127.0.0.1:8085 -t "%ROOT%"
    timeout /t 2 /nobreak >nul
)

echo.
echo ============================================================
echo   PANTI WISMA ATARAXIS - Online Tunnel
echo   - Main site     : use the https://*.trycloudflare.com URL below
echo   - Theme preview : add /dashboard-theme-preview.html to that URL
echo   - Admin Login   : admin / jfifjfbnfi94049
echo   - Doctor Login  : dr.andi / kfvnjfodjdk
echo   Keep this window open while using the online link!
echo ============================================================
echo.

"%CF_EXE%" tunnel --no-autoupdate --url http://127.0.0.1:8085
pause
