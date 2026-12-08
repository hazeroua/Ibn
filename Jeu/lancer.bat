@echo off
set "EXE=%~dp0Build\Windows\IbnKhaldoun.exe"
if not exist "%EXE%" (
  echo Jeu empaquete absent. Lancez Jeu\valider.bat.
  exit /b 1
)
"%EXE%" %*
exit /b %ERRORLEVEL%
