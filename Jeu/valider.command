#!/bin/sh
# Équivalent macOS de valider.bat.
cd "$(dirname "$0")" || exit 1
exec pwsh -NoProfile -File "./Outils/valider.ps1" "$@"
