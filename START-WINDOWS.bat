@echo off
cd /d "%~dp0"
echo Moply Games - local server on http://localhost:8080  (close this window to stop)
start "" http://localhost:8080/index.html
where python >nul 2>nul && (python -m http.server 8080 & goto :eof)
where py >nul 2>nul && (py -m http.server 8080 & goto :eof)
where node >nul 2>nul && (node tools\serve-with-headers.js 8080 & goto :eof)
echo Python or Node.js is required. Install Python from python.org, then run this file again.
pause
