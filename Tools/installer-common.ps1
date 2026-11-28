[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

function Get-IbnVersions {
    $path = Join-Path $PSScriptRoot 'versions.json'
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Fichier de versions absent : $path" }
    return Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json
}

function Invoke-IbnProbe {
    param([Parameter(Mandatory)][string]$FilePath, [string[]]$Arguments = @())
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = @(& $FilePath @Arguments 2>&1 | ForEach-Object { "$_" })
        $code = if ($null -eq $LASTEXITCODE) { 0 } else { $LASTEXITCODE }
    } catch {
        $output = @("$_")
        $code = -1
    } finally {
        $ErrorActionPreference = $previous
    }
    return [pscustomobject]@{ Code = $code; Output = ($output -join "`n") }
}

function Get-IbnCommandPath {
    param([Parameter(Mandatory)][string[]]$Names)
    foreach ($name in $Names) {
        if ([System.IO.Path]::IsPathRooted($name) -and (Test-Path -LiteralPath $name)) { return $name }
        $command = Get-Command $name -ErrorAction SilentlyContinue
        if ($command) { return $command.Source }
    }
    return $null
}

function Get-IbnUnrealInstallation {
    param([Parameter(Mandatory)][object]$Versions, [Parameter(Mandatory)][ValidateSet('Windows', 'macOS')][string]$Platform)
    $candidates = [System.Collections.Generic.List[string]]::new()
    if ($env:IBN_UNREAL_ROOT) { $candidates.Add($env:IBN_UNREAL_ROOT) }
    if ($Platform -eq 'Windows') {
        $candidates.Add([string]$Versions.unreal_engine.windows_default)
        $launcherManifestRoot = Join-Path ${env:ProgramData} 'Epic/EpicGamesLauncher/Data/Manifests'
        if (Test-Path -LiteralPath $launcherManifestRoot) {
            foreach ($manifest in Get-ChildItem -LiteralPath $launcherManifestRoot -Filter '*.item' -File) {
                try {
                    $item = Get-Content -LiteralPath $manifest.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
                    if ($item.AppName -like 'UE_5.8*' -and $item.InstallLocation) { $candidates.Add([string]$item.InstallLocation) }
                } catch { Write-Verbose "Manifeste Epic illisible ignoré : $($manifest.Name)" }
            }
        }
    } else {
        $candidates.Add([string]$Versions.unreal_engine.macos_default)
    }
    foreach ($root in $candidates | Select-Object -Unique) {
        $buildVersion = Join-Path $root 'Engine/Build/Build.version'
        if (-not (Test-Path -LiteralPath $buildVersion -PathType Leaf)) { continue }
        $build = Get-Content -LiteralPath $buildVersion -Raw -Encoding UTF8 | ConvertFrom-Json
        $actual = "$($build.MajorVersion).$($build.MinorVersion).$($build.PatchVersion)"
        if ($actual -ne [string]$Versions.unreal_engine.version) {
            throw "Unreal trouvé dans '$root', mais en version $actual au lieu de $($Versions.unreal_engine.version)."
        }
        return [pscustomobject]@{ Root = $root; Version = $actual }
    }
    throw "Unreal Engine $($Versions.unreal_engine.version) est introuvable. Installez le correctif 5.8.4 via Epic Games Launcher, ou définissez IBN_UNREAL_ROOT."
}

function Assert-IbnVersion {
    param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][string]$Output, [Parameter(Mandatory)][string]$ExpectedPrefix)
    if ($Output -notmatch [regex]::Escape($ExpectedPrefix)) {
        throw "$Name : version attendue $ExpectedPrefix, sortie reçue : $Output"
    }
}

function Write-IbnToolsFile {
    param([Parameter(Mandatory)][System.Collections.IDictionary]$Data)
    $path = Join-Path $PSScriptRoot 'outils.json'
    $Data | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $path -Encoding UTF8
    Write-Host "Configuration locale écrite : $path" -ForegroundColor Green
}
