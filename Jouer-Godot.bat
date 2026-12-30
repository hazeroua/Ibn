@echo off
chcp 65001 >nul
title IBN - Tunis, 1347
cd /d "%~dp0"
set "MOTEUR=.moteur\Godot_v4.8-stable_win64.exe"
set "PREPARE=.moteur\Godot_v4.8-stable_win64_console.exe"
if not exist "%MOTEUR%" goto manque
echo.
echo   Préparation du jeu, un instant...
if exist "%PREPARE%" "%PREPARE%" --headless --path jeu --import >nul 2>nul
start "" "%MOTEUR%" --path jeu
exit /b 0

:manque
echo.
echo   Il manque le moteur du jeu, Godot 4.8.
echo   Fichier attendu : %MOTEUR%
echo   Il se télécharge sur https://godotengine.org (Windows, version standard).
echo.
pause
exit /b 1
