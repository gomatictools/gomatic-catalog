@echo off
title GOMATIC katalog - server
rem Starts the catalog for the office network. Close this window to stop the server.
cd /d "%~dp0.."

set "VOLUME_PATH=%~dp0..\..\data"
set "BACKUP_DIR=%~dp0..\..\data\backups"
set "PORT=3000"

echo Building the app...
call npm run build
if errorlevel 1 echo WARNING: build failed, serving the previous version.

echo.
echo Data folder: %VOLUME_PATH%
:loop
node server\index.js
echo Server stopped (exit code %errorlevel%). Restarting in 5 seconds... close this window to stop.
timeout /t 5 /nobreak >nul
goto loop
