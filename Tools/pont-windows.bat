@echo off
title Pont Windows - Ibn Khaldoun
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0pont-windows.ps1"
if errorlevel 1 pause
