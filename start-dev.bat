@echo off
title Ayed ERP - Dev
cd /d "%~dp0"
echo Starting API + Frontend...
echo.
echo Open: http://localhost:5173
echo Login: ceo01@ayed.academy / Ayed123!
echo.
call npm run dev:all
pause
