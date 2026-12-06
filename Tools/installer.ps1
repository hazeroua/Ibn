# Installe ou vérifie les outils du projet Unreal (Windows). Relançable.
# Le moteur lui-même s'installe par l'Epic Games Launcher (compte obligatoire) : ce script le vérifie seulement.
# Usage : powershell -NoProfile -ExecutionPolicy Bypass -File Tools\installer.ps1 [-VerifierSeulement]
param([switch]$VerifierSeulement)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Set-StrictMode -Version Latest
$Racine = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Versions = Get-Content -Raw (Join-Path $PSScriptRoot 'versions.json') -Encoding UTF8 | ConvertFrom-Json
$Problemes = New-Object System.Collections.Generic.List[string]
$Utf8 = New-Object System.Text.UTF8Encoding($false)

function Info([string]$t) { Write-Output "  $t" }
function Winget([string]$Id, [string]$Extra) {
    if ($VerifierSeulement) { $Problemes.Add("à installer : $Id"); return }
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { $Problemes.Add("winget absent : installer $Id à la main"); return }
    Info "installation de $Id (une autorisation Windows peut apparaître)"
    $ligne = "install --id $Id --exact --silent --accept-package-agreements --accept-source-agreements $Extra"
    $p = Start-Process winget -ArgumentList $ligne -Wait -PassThru -NoNewWindow
    if ($p.ExitCode -ne 0) { $Problemes.Add("échec de l'installation de $Id (code $($p.ExitCode))") }
}

Write-Output 'Unreal Engine'
$Ue = $Versions.unreal
$Dossier = $null
$cle = "HKLM:\SOFTWARE\EpicGames\Unreal Engine\$($Ue.version_majeure)"
if (Test-Path $cle) { $Dossier = (Get-ItemProperty $cle).InstalledDirectory }
if (-not $Dossier) { $Dossier = $Ue.dossier_par_defaut }
$BuildVersion = Join-Path $Dossier 'Engine\Build\Build.version'
if (-not (Test-Path $BuildVersion)) {
    $Problemes.Add("Unreal Engine $($Ue.version_majeure) introuvable : l'installer par l'Epic Games Launcher (Docs/00-installation.md)")
} else {
    $bv = Get-Content -Raw $BuildVersion | ConvertFrom-Json
    $trouvee = "$($bv.MajorVersion).$($bv.MinorVersion).$($bv.PatchVersion)"
    Info "trouvé $trouvee (changelist $($bv.Changelist)) dans $Dossier"
    if ($trouvee -ne $Ue.version) { $Problemes.Add("Unreal $trouvee installé, $($Ue.version) attendu (Tools/versions.json) : ne pas changer sans décision du porteur du projet") }
}

Write-Output 'Visual Studio 2022 et SDK Windows'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$vs = $null
if (Test-Path $vswhere) {
    $vs = & $vswhere -latest -products * -version $Versions.visual_studio.plage -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
}
if (-not $vs) {
    Winget 'Microsoft.VisualStudio.2022.BuildTools' "--override `"--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --add Microsoft.VisualStudio.Component.VC.Tools.x86.x64 --add $($Versions.visual_studio.composant_sdk) --includeRecommended`""
} else {
    Info "trouvé $vs"
    $msvc = @(Get-ChildItem -Directory (Join-Path $vs 'VC\Tools\MSVC') | ForEach-Object { $_.Name })
    Info "outils MSVC : $($msvc -join ', ')"
    if ($Versions.visual_studio.msvc -and ($msvc -notcontains $Versions.visual_studio.msvc)) { $Problemes.Add("MSVC $($Versions.visual_studio.msvc) attendu, trouvé : $($msvc -join ', ')") }
    $manquants = @()
    foreach ($c in $Versions.visual_studio.composants_requis) {
        $ok = & $vswhere -latest -products * -version $Versions.visual_studio.plage -requires $c -property installationPath
        if (-not $ok) { $manquants += $c }
    }
    if ($manquants.Count -gt 0) {
        if ($VerifierSeulement) { $Problemes.Add("composants Visual Studio manquants : $($manquants -join ', ')") }
        else {
            Info "ajout des composants manquants : $($manquants -join ', ') (une autorisation Windows va apparaître)"
            $setup = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\setup.exe'
            $ajouts = ($manquants | ForEach-Object { "--add $_" }) -join ' '
            $p = Start-Process -FilePath $setup -ArgumentList "modify --installPath `"$vs`" $ajouts --passive --norestart" -Verb RunAs -PassThru
            $p.WaitForExit()
            foreach ($c in $manquants) {
                $ok = & $vswhere -latest -products * -version $Versions.visual_studio.plage -requires $c -property installationPath
                if (-not $ok) { $Problemes.Add("composant Visual Studio toujours absent : $c") }
            }
        }
    }
}
$sdkDir = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\Include'
$sdks = @(); if (Test-Path $sdkDir) { $sdks = @(Get-ChildItem -Directory $sdkDir | ForEach-Object { $_.Name }) }
if ($sdks -notcontains $Versions.visual_studio.sdk_windows) { $Problemes.Add("SDK Windows $($Versions.visual_studio.sdk_windows) absent (trouvés : $($sdks -join ', '))") } else { Info "SDK Windows $($Versions.visual_studio.sdk_windows)" }

Write-Output 'Git LFS, PowerShell 7'
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Winget 'Git.Git' '' }
$lfs = ''; try { $lfs = (& git lfs version 2>&1 | Out-String).Trim() } catch { $lfs = '' }
if ($lfs -notmatch 'git-lfs') { Winget 'GitHub.GitLFS' '' } else { Info $lfs }
if (-not (Get-Command pwsh -ErrorAction SilentlyContinue)) { Winget 'Microsoft.PowerShell' '' } else { Info "pwsh : $((Get-Command pwsh).Source)" }

$outils = [ordered]@{ unreal = [ordered]@{ dossier = $Dossier }; visual_studio = [ordered]@{ dossier = $vs }; date = (Get-Date).ToString('s') }
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'outils.json'), ($outils | ConvertTo-Json -Depth 4), $Utf8)

if ($Problemes.Count -gt 0) {
    Write-Output ''
    Write-Output 'À régler :'
    $Problemes | ForEach-Object { Write-Output "  - $_" }
    exit 1
}
Write-Output 'Tous les outils sont prêts.'
exit 0
