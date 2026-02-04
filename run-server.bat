@echo off
cd /d %~dp0
start "HyperClick Server" cmd /k "python -m http.server 8001"
timeout /t 1 >nul
start "" "http://localhost:8001/index.html"
echo Server started. Close the server window to stop serving.
pause
