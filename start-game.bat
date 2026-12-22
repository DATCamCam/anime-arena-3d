@echo off
title ANIME MULTIVERSE CLASH 3D
echo Starting Anime Multiverse Clash 3D on http://localhost:8080 ...
powershell -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080
pause
