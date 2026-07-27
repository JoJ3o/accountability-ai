@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "MANIFEST_PATH=%SCRIPT_DIR%com.focusmode.host.json"

if not exist "%MANIFEST_PATH%" (
    echo Could not find com.focusmode.host.json next to install.bat.
    pause
    exit /b 1
)

reg add "HKCU\Software\Google\Chrome\NativeMessagingHosts\com.focusmode.host" /ve /t REG_SZ /d "%MANIFEST_PATH%" /f

echo.
echo Registered the native messaging host for Chrome.
echo Manifest used: %MANIFEST_PATH%
echo.
echo Before this works, make sure you already edited com.focusmode.host.json so that:
echo   1. "path" is the full path to host.bat in this folder
echo   2. "allowed_origins" contains chrome-extension://YOUR_EXTENSION_ID/
echo.
pause
