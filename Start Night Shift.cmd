@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || goto neednode
node.exe -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||a===22&&b>=13?0:1)"
if errorlevel 1 goto neednode
node.exe worker/companion.mjs
if errorlevel 1 pause
exit /b
:neednode
echo Install Node.js 22.13 or later from https://nodejs.org/en/download and open Night Shift again.
pause
exit /b 1
