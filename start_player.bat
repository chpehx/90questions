@echo off
cd /d "%~dp0"
start "" "http://localhost:8765/"
"C:\Users\anuar\AppData\Local\Python\pythoncore-3.14-64\python.exe" -m http.server 8765
