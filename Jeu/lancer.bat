@echo off
set "EXE=%~dp0Build\Windows\IbnKhaldoun.exe"
if not exist "%EXE%" (
  echo Jeu empaquete absent. Lancez Jeu\valider.bat.
  exit /b 1
)
"%EXE%" -Level=terrain_test %*
exit /b %ERRORLEVEL%
