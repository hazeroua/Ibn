@echo off
chcp 65001 >nul
title IBN - Tunis, 1347
cd /d "%~dp0"
set "MOTEUR=.moteur\Godot_v4.8-stable_win64.exe"
set "PREPARE=.moteur\Godot_v4.8-stable_win64_console.exe"

if not exist "%MOTEUR%" (
  echo.
  echo   Il manque le moteur du jeu, Godot 4.8.
  echo   Fichier attendu : %MOTEUR%
  echo   Il se télécharge sur https://godotengine.org, version Windows standard.
  echo.
  pause
  exit /b 1
)

echo.
echo   Préparation du jeu. La première fois, cela peut prendre une à deux minutes.
if exist "%PREPARE%" "%PREPARE%" --headless --path jeu --import >".moteur\preparation.txt" 2>&1
if errorlevel 1 (
  echo.
  echo   La préparation a signalé un problème, écrit dans .moteur\preparation.txt
  echo   Le jeu va quand même essayer de démarrer.
  pause
)
if not exist "jeu\fabrique\tables.res" (
  echo.
  echo   Construction de Tunis, une seule fois : une à deux minutes.
  node outils\fabriquer_ville.mjs --manque
  if errorlevel 1 (
    echo.
    echo   La construction s'est arrêtée. Il faut Node.js, voir README.
    pause
    exit /b 1
  )
)

start "" "%MOTEUR%" --path jeu
exit /b 0
