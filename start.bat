@echo off
title Night School
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js is not installed. Install it from https://nodejs.org
  pause
  exit /b 1
)

rem Server already running? Just open the browser.
netstat -ano | findstr ":8190 " | findstr LISTENING >nul
if not errorlevel 1 goto open

echo Starting server on http://localhost:8190 ...
start "Night School server (close to stop)" /min node server.js
ping -n 3 127.0.0.1 >nul

:open
start "" http://localhost:8190
exit /b 0
