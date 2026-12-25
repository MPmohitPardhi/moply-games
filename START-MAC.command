#!/bin/bash
cd "$(dirname "$0")"
echo "Moply Games - http://localhost:8080  (close this window to stop)"
( sleep 1; open "http://localhost:8080/index.html" ) &
if command -v python3 >/dev/null; then python3 -m http.server 8080; else node tools/serve-with-headers.js 8080; fi
