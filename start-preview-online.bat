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

netstat -ano | findstr ":8086 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo Starting Typography Preview server on http://127.0.0.1:8086 ...
    start "Atraxix Preview Server (8086)" /MIN "%PHP_EXE%" -S 127.0.0.1:8086 -t "%ROOT%" "%ROOT%\preview_router.php"
    timeout /t 2 /nobreak >nul
)

echo.
echo ============================================================
echo   Atraxix Typography Preview - Online Tunnel
echo   - Opens directly into the Typography Preview page!
echo   - Login : dr.layan@atraxix.local / Admin@1234
echo   Keep this window open while using the online link!
echo ============================================================
echo.

"%CF_EXE%" tunnel --no-autoupdate --url http://127.0.0.1:8086
pause
