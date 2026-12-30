@echo off
chcp 65001 >nul
title IBN - Tunis, 1347
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Il manque Node.js, le petit programme qui fait tourner le jeu.
  echo   1. Installez la version LTS depuis https://nodejs.org
  echo   2. Relancez Jouer.bat
  echo.
  pause
  exit /b 1
)
node serveur.mjs %*
if errorlevel 1 (
  echo.
  echo   Le jeu s'est arrêté à cause d'une erreur. Le message ci-dessus dit laquelle.
  pause
)
