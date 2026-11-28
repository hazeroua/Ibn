#!/bin/zsh
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" || "$(uname -m)" != "arm64" ]]; then
    print -u2 "Cet installateur cible macOS Apple silicon (arm64)."
    exit 1
fi

tools_dir="${0:A:h}"
expected_pwsh="$(/usr/bin/python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["tools"]["powershell"]["version"])' "$tools_dir/versions.json")"
pwsh_bin="$(command -v pwsh || true)"
if ! command -v brew >/dev/null 2>&1; then
    print -u2 "Homebrew est requis pour installer PowerShell 7 : https://brew.sh"
    exit 1
fi
installed_pwsh="$(brew list --cask --versions powershell 2>/dev/null || true)"
if [[ "$installed_pwsh" != *"$expected_pwsh"* ]]; then
    if [[ -n "$installed_pwsh" ]]; then
        brew upgrade --cask powershell
    else
        brew install --cask powershell
    fi
    hash -r
    pwsh_bin="$(command -v pwsh || true)"
elif [[ -z "$pwsh_bin" ]]; then
    pwsh_bin="/usr/local/microsoft/powershell/7/pwsh"
fi
if [[ -z "$pwsh_bin" ]]; then
    print -u2 "PowerShell 7 reste introuvable."
    exit 1
fi

exec "$pwsh_bin" -NoProfile -File "$tools_dir/installer-macos.ps1" "$@"
