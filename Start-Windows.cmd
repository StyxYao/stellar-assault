@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 LTS from https://nodejs.org/ and retry.
 pause
 exit /b 1
)
node lan.mjs --open
pause
