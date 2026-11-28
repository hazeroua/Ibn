[CmdletBinding()]
param([switch]$VerifyOnly)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
    throw 'installer.ps1 est réservé à Windows. Sous macOS Apple silicon, utilisez installer-macos.command.'
}

. (Join-Path $PSScriptRoot 'installer-common.ps1')
$versions = Get-IbnVersions

function Refresh-Path {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machine;$user"
}

function Install-WingetPackage {
    param([Parameter(Mandatory)][string]$Id, [string]$ExpectedVersion, [string[]]$Extra = @())
    $probe = Invoke-IbnProbe -FilePath 'winget' -Arguments @('list', '--id', $Id, '--exact', '--accept-source-agreements', '--disable-interactivity')
    $installed = $probe.Code -eq 0 -and $probe.Output -match [regex]::Escape($Id)
    if ($installed -and (-not $ExpectedVersion -or $probe.Output -match [regex]::Escape($ExpectedVersion))) { return }
    if ($VerifyOnly) { throw "$Id est absent et -VerifyOnly interdit son installation." }
    $verb = if ($installed) { 'upgrade' } else { 'install' }
    & winget $verb --id $Id --exact --accept-source-agreements --accept-package-agreements --disable-interactivity @Extra
    if ($LASTEXITCODE -ne 0) { throw "Échec winget pour $Id (code $LASTEXITCODE)." }
    Refresh-Path
}

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'winget est requis (App Installer de Windows).' }

Install-WingetPackage -Id $versions.tools.git.winget_id -ExpectedVersion $versions.tools.git.version -Extra @('--version', $versions.tools.git.version)
Install-WingetPackage -Id $versions.tools.git_lfs.winget_id -ExpectedVersion $versions.tools.git_lfs.version -Extra @('--version', $versions.tools.git_lfs.version)
Install-WingetPackage -Id $versions.tools.powershell.winget_id -ExpectedVersion $versions.tools.powershell.version -Extra @('--version', $versions.tools.powershell.version, '--installer-type', 'wix')
Install-WingetPackage -Id $versions.tools.python.winget_id -ExpectedVersion $versions.tools.python.version -Extra @('--version', $versions.tools.python.version)
Install-WingetPackage -Id $versions.tools.blender.winget_id -ExpectedVersion $versions.tools.blender.version

$vsWhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
$vsRoot = if (Test-Path -LiteralPath $vsWhere) {
    (& $vsWhere -latest -products '*' -version '[17.14,17.15)' -requires @($versions.windows.visual_studio.components) -property installationPath | Out-String).Trim()
} else { '' }
if (-not $vsRoot) {
    if ($VerifyOnly) { throw 'Visual Studio Build Tools 2022 17.14 et ses composants Unreal sont absents.' }
    $componentArgs = @($versions.windows.visual_studio.components | ForEach-Object { "--add $_" }) -join ' '
    $override = "--wait --passive --norestart --add $($versions.windows.visual_studio.workload) $componentArgs --includeRecommended"
    Install-WingetPackage -Id $versions.windows.visual_studio.product -Extra @('--override', $override)
    $vsRoot = (& $vsWhere -latest -products '*' -version '[17.14,17.15)' -requires @($versions.windows.visual_studio.components) -property installationPath | Out-String).Trim()
}
if (-not $vsRoot) { throw 'Visual Studio Build Tools 2022 17.14 reste introuvable.' }

$unreal = Get-IbnUnrealInstallation -Versions $versions -Platform Windows
$editor = Join-Path $unreal.Root 'Engine/Binaries/Win64/UnrealEditor-Cmd.exe'
$uat = Join-Path $unreal.Root 'Engine/Build/BatchFiles/RunUAT.bat'
$build = Join-Path $unreal.Root 'Engine/Build/BatchFiles/Build.bat'
foreach ($required in @($editor, $uat, $build)) { if (-not (Test-Path -LiteralPath $required)) { throw "Fichier Unreal absent : $required" } }

$git = Get-IbnCommandPath @('git.exe', 'git')
$gitLfs = Get-IbnCommandPath @('git-lfs.exe', 'git-lfs')
$pwsh = Get-IbnCommandPath @('pwsh.exe', 'pwsh')
$python = Get-IbnCommandPath @('python.exe', 'python')
$blender = Get-IbnCommandPath @('blender.exe', 'blender')
if (-not $blender) {
    $blenderRoot = Join-Path $env:ProgramFiles 'Blender Foundation'
    if (Test-Path -LiteralPath $blenderRoot) {
        $blender = Get-ChildItem -LiteralPath $blenderRoot -Filter 'blender.exe' -File -Recurse |
            Sort-Object -Property FullName -Descending | Select-Object -ExpandProperty FullName -First 1
    }
}
foreach ($entry in @(@('Git', $git), @('Git LFS', $gitLfs), @('PowerShell', $pwsh), @('Python', $python), @('Blender', $blender))) {
    if (-not $entry[1]) { throw "$($entry[0]) reste introuvable après installation." }
}

$gitVersion = (Invoke-IbnProbe $git @('--version')).Output
$lfsVersion = (Invoke-IbnProbe $gitLfs @('version')).Output
$pwshVersion = (Invoke-IbnProbe $pwsh @('-NoProfile', '-Command', '$PSVersionTable.PSVersion.ToString()')).Output
$pythonVersion = (Invoke-IbnProbe $python @('--version')).Output
$blenderVersion = (Invoke-IbnProbe $blender @('--background', '--factory-startup', '--disable-autoexec', '--version')).Output.Split("`n")[0]
Assert-IbnVersion Git $gitVersion $versions.tools.git.version
Assert-IbnVersion 'Git LFS' $lfsVersion $versions.tools.git_lfs.version
Assert-IbnVersion PowerShell $pwshVersion $versions.tools.powershell.version
Assert-IbnVersion Python $pythonVersion $versions.tools.python.version
Assert-IbnVersion Blender $blenderVersion $versions.tools.blender.version
$repositoryRoot = Split-Path -Parent $PSScriptRoot
& $git -C $repositoryRoot lfs install --local | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'git lfs install --local a échoué.' }

$data = [ordered]@{
    schema_version = 1; generated_at_utc = [DateTime]::UtcNow.ToString('o'); platform = 'Windows'
    architecture = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
    unreal = [ordered]@{ root = $unreal.Root; version = $unreal.Version; editor = $editor; automation_tool = $uat; build_tool = $build }
    tools = [ordered]@{
        git = [ordered]@{ path = $git; version = $gitVersion }; git_lfs = [ordered]@{ path = $gitLfs; version = $lfsVersion }
        powershell = [ordered]@{ path = $pwsh; version = $pwshVersion }; python = [ordered]@{ path = $python; version = $pythonVersion }
        blender = [ordered]@{ path = $blender; version = $blenderVersion }; compiler = [ordered]@{ path = $vsRoot; version = '17.14' }
    }
}
Write-IbnToolsFile -Data $data
Write-Host 'Windows prêt pour la porte U1.' -ForegroundColor Green
