@echo off
reg delete "HKCU\Software\Google\Chrome\NativeMessagingHosts\com.focusmode.host" /f
echo Removed the native messaging host registration.
pause
