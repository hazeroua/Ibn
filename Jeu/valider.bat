@echo off
pwsh -NoProfile -File "%~dp0Outils\valider.ps1" %*
exit /b %ERRORLEVEL%
