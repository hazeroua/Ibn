#!/bin/sh
# Équivalent macOS de lancer.bat : lance la dernière version empaquetée.
cd "$(dirname "$0")" || exit 1
EXE="./Build/Mac/IbnKhaldoun.app/Contents/MacOS/IbnKhaldoun"
if [ ! -x "$EXE" ]; then
  echo "Jeu empaqueté absent. Lancez Jeu/valider.command."
  exit 1
fi
exec "$EXE" -Level=terrain_test "$@"
