[CmdletBinding()]
param([switch]$VerifyOnly)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

if (-not $IsMacOS) { throw 'installer-macos.ps1 est réservé à macOS.' }
if ([System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne [System.Runtime.InteropServices.Architecture]::Arm64) {
    throw 'Cette adaptation cible Apple silicon (arm64).'
}

. (Join-Path $PSScriptRoot 'installer-common.ps1')
$versions = Get-IbnVersions
$brew = Get-IbnCommandPath @('brew')
if (-not $brew) { throw 'Homebrew est requis : https://brew.sh' }

function Install-BrewPackage {
    param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][string]$ExpectedVersion, [switch]$Cask)
    $listArguments = @('list', '--versions'); if ($Cask) { $listArguments += '--cask' }; $listArguments += $Name
    $probe = Invoke-IbnProbe -FilePath $brew -Arguments $listArguments
    $installed = $probe.Code -eq 0 -and $probe.Output -match [regex]::Escape($Name)
    if ($installed -and $probe.Output -match [regex]::Escape($ExpectedVersion)) { return }
    if ($VerifyOnly) { throw "$Name n'est pas installé à la version $ExpectedVersion et -VerifyOnly interdit la correction." }
    $verb = if ($installed) { 'upgrade' } else { 'install' }
    $arguments = @($verb); if ($Cask) { $arguments += '--cask' }; $arguments += $Name
    & $brew @arguments
    if ($LASTEXITCODE -ne 0) { throw "Échec Homebrew pour $Name." }
}

if (-not (Get-Command xcodebuild -ErrorAction SilentlyContinue)) { throw 'Xcode 26.1 est requis.' }
$xcodeVersion = (& xcodebuild -version | Select-Object -First 1)
Assert-IbnVersion Xcode $xcodeVersion $versions.macos.xcode
Install-BrewPackage -Name $versions.tools.git.brew_formula -ExpectedVersion $versions.tools.git.version
Install-BrewPackage -Name $versions.tools.git_lfs.brew_formula -ExpectedVersion $versions.tools.git_lfs.version
Install-BrewPackage -Name $versions.tools.python.brew_formula -ExpectedVersion $versions.tools.python.version
Install-BrewPackage -Name $versions.tools.blender.brew_cask -ExpectedVersion $versions.tools.blender.version -Cask

$unreal = Get-IbnUnrealInstallation -Versions $versions -Platform macOS
$editor = Join-Path $unreal.Root 'Engine/Binaries/Mac/UnrealEditor-Cmd'
$uat = Join-Path $unreal.Root 'Engine/Build/BatchFiles/RunUAT.sh'
$build = Join-Path $unreal.Root 'Engine/Build/BatchFiles/Mac/Build.sh'
foreach ($required in @($editor, $uat, $build)) { if (-not (Test-Path -LiteralPath $required)) { throw "Fichier Unreal absent : $required" } }

$git = Join-Path ((& $brew --prefix $versions.tools.git.brew_formula | Out-String).Trim()) 'bin/git'
$gitLfs = Join-Path ((& $brew --prefix $versions.tools.git_lfs.brew_formula | Out-String).Trim()) 'bin/git-lfs'
$pwsh = Get-IbnCommandPath @('pwsh')
$python = Join-Path ((& $brew --prefix $versions.tools.python.brew_formula | Out-String).Trim()) 'bin/python3.14'
$blender = '/Applications/Blender.app/Contents/MacOS/Blender'
$gitVersion = (Invoke-IbnProbe $git @('--version')).Output; $lfsVersion = (Invoke-IbnProbe $gitLfs @('version')).Output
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
    schema_version = 1; generated_at_utc = [DateTime]::UtcNow.ToString('o'); platform = 'macOS'; architecture = 'arm64'
    unreal = [ordered]@{ root = $unreal.Root; version = $unreal.Version; editor = $editor; automation_tool = $uat; build_tool = $build }
    tools = [ordered]@{
        git = [ordered]@{ path = $git; version = $gitVersion }; git_lfs = [ordered]@{ path = $gitLfs; version = $lfsVersion }
        powershell = [ordered]@{ path = $pwsh; version = $pwshVersion }; python = [ordered]@{ path = $python; version = $pythonVersion }
        blender = [ordered]@{ path = $blender; version = $blenderVersion }; compiler = [ordered]@{ path = (xcode-select -p); version = $xcodeVersion }
    }
}
Write-IbnToolsFile -Data $data
Write-Host 'macOS Apple silicon prêt pour compiler et construire U1. Les budgets officiels restent exclusivement Windows Intel Arc.' -ForegroundColor Green
