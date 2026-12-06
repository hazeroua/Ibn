[CmdletBinding()]
param(
    [switch]$SourceOnly,
    [switch]$SkipPackage,
    [ValidateSet('A', 'B', 'C')][string[]]$Profiles = @('A', 'B', 'C'),
    [ValidateSet(50, 67)][int[]]$Percentages = @(67, 50)
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$projectRoot = $PSScriptRoot
$repositoryRoot = Split-Path -Parent (Split-Path -Parent $projectRoot)
$toolsPath = Join-Path $repositoryRoot 'Tools/outils.json'
$projectFile = Join-Path $projectRoot 'UnrealValidation.uproject'
$validationRoot = Join-Path $projectRoot 'Validation'
. (Join-Path $validationRoot 'run-process.ps1')

$python = if (Test-Path -LiteralPath $toolsPath) {
    (Get-Content -LiteralPath $toolsPath -Raw -Encoding UTF8 | ConvertFrom-Json).tools.python.path
} elseif (Get-Command python3 -ErrorAction SilentlyContinue) { (Get-Command python3).Source } else { 'python' }

Invoke-U1Process -FilePath $python -Arguments @('-m', 'unittest', 'discover', '-s', $validationRoot, '-p', 'test_*.py', '-v') -LogPath (Join-Path $projectRoot 'Reports/source-tests.log') -WorkingDirectory $repositoryRoot | Out-Null
if ($SourceOnly) { Write-Host 'Validation source U1 réussie.' -ForegroundColor Green; exit 0 }
if (-not (Test-Path -LiteralPath $toolsPath)) { throw 'Tools/outils.json absent. Lancez Tools/installer.ps1 ou Tools/installer-macos.command.' }
$tools = Get-Content -LiteralPath $toolsPath -Raw -Encoding UTF8 | ConvertFrom-Json
$currentPlatform = if ($IsWindows) { 'Windows' } elseif ($IsMacOS) { 'macOS' } else { 'Unsupported' }
if ($tools.platform -ne $currentPlatform) { throw "outils.json appartient à $($tools.platform), machine courante : $currentPlatform." }

$reports = Join-Path $projectRoot ("Reports/{0}-{1}" -f (Get-Date -Format 'yyyyMMdd-HHmmss'), $currentPlatform.ToLowerInvariant())
New-Item -ItemType Directory -Path $reports -Force | Out-Null
$targetPlatform = if ($IsWindows) { 'Win64' } else { 'Mac' }
$editorTarget = 'UnrealValidationEditor'
Invoke-U1Process -FilePath $tools.unreal.build_tool -Arguments @($editorTarget, $targetPlatform, 'Development', "-Project=$projectFile", '-WaitMutex', '-NoHotReload') -LogPath (Join-Path $reports 'build-editor.log') -WorkingDirectory $projectRoot | Out-Null
Invoke-U1Process -FilePath $tools.unreal.editor -Arguments @($projectFile, '-run=pythonscript', "-script=$(Join-Path $projectRoot 'Builders/build_validation_world.py')", '-unattended', '-nop4', '-nosplash', '-stdout', '-FullStdOutLogOutput', '-AllowCommandletRendering') -LogPath (Join-Path $reports 'build-world.log') -WorkingDirectory $projectRoot | Out-Null
Invoke-U1Process -FilePath $tools.unreal.editor -Arguments @($projectFile, '/Game/Generated/U1Validation', '-run=WorldPartitionConvertCommandlet', '-AllowCommandletRendering', '-unattended', '-nop4', '-stdout', '-FullStdOutLogOutput') -LogPath (Join-Path $reports 'world-partition.log') -WorkingDirectory $projectRoot | Out-Null
Invoke-U1Process -FilePath $tools.unreal.editor -Arguments @($projectFile, '/Game/Generated/U1Validation', '-run=pythonscript', "-script=$(Join-Path $projectRoot 'Builders/validate_world_partition.py')", '-unattended', '-nop4', '-nosplash', '-stdout', '-FullStdOutLogOutput') -LogPath (Join-Path $reports 'validate-world.log') -WorkingDirectory $projectRoot | Out-Null

if ($IsMacOS)
{
    Write-Host 'Compilation et construction macOS réussies. La performance Windows reste non mesurée.' -ForegroundColor Yellow
    exit 0
}
if ($SkipPackage) { Write-Host 'Construction Windows réussie ; empaquetage ignoré explicitement.' -ForegroundColor Yellow; exit 0 }

$packaged = Join-Path $projectRoot 'Packaged/Win64'
Invoke-U1Process -FilePath $tools.unreal.automation_tool -Arguments @('BuildCookRun', "-project=$projectFile", '-platform=Win64', '-clientconfig=Development', '-build', '-cook', '-stage', '-pak', '-archive', "-archivedirectory=$packaged", '-utf8output') -LogPath (Join-Path $reports 'package-win64.log') -WorkingDirectory $projectRoot | Out-Null
$executable = Get-ChildItem -LiteralPath $packaged -Filter 'UnrealValidation.exe' -File -Recurse | Select-Object -First 1
if (-not $executable) { throw "Exécutable empaqueté absent dans $packaged" }

$upscalers = @('TSR')
$availability = [ordered]@{ TSR = 'included: built-in and verified through r.AntiAliasingMethod=4' }
$pluginRoots = @((Join-Path $tools.unreal.root 'Engine/Plugins'), (Join-Path $projectRoot 'Plugins'))
foreach ($candidate in @(@('XeSS', 'XeSS'), @('FSR', 'FSR3'))) {
    $descriptor = Get-ChildItem -Path $pluginRoots -Filter "*$($candidate[1])*.uplugin" -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($descriptor) {
        $availability[$candidate[0]] = 'excluded: third-party plugin found but not admitted; dependency approval and active-interface probe required'
    }
    else { $availability[$candidate[0]] = 'excluded: plugin not installed' }
}
$availability | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $reports 'upscalers.json') -Encoding UTF8
$commit = (& $tools.tools.git.path -C $repositoryRoot rev-parse HEAD | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or -not $commit) { throw 'Impossible de déterminer le commit Git mesuré.' }

foreach ($profile in $Profiles)
{
    foreach ($upscaler in $upscalers)
    {
        foreach ($percentage in $Percentages)
        {
            $name = "$profile-$upscaler-$percentage"
            $output = Join-Path $reports $name
            New-Item -ItemType Directory -Path $output -Force | Out-Null
            $arguments = @(
                '-game', '-unattended', '-nosplash', '-stdout', '-FullStdOutLogOutput', '-dx12', '-ResX=1920', '-ResY=1080', '-windowed',
                "-ValidationProfile=$profile", "-ValidationUpscaler=$upscaler", "-ValidationScreenPercentage=$percentage", "-ValidationOutput=$output",
                "-ValidationCommit=$commit"
            )
            try {
                Invoke-U1Process -FilePath $executable.FullName -Arguments $arguments -LogPath (Join-Path $output 'game.log') -WorkingDirectory $executable.DirectoryName -TimeoutSeconds 180 | Out-Null
                Invoke-U1Process -FilePath $python -Arguments @((Join-Path $validationRoot 'validate_report.py'), $output, '--write-verdict') -LogPath (Join-Path $output 'validation.log') -WorkingDirectory $projectRoot -TimeoutSeconds 30 | Out-Null
            } catch {
                $failed = [ordered]@{
                    combination = $name; profile = $profile; upscaler = $upscaler; screen_percentage = $percentage
                    frame_time_p99_ms = 0; gpu_time_p99_ms = 0; frame_time_max_ms = 0
                    ram_peak_bytes = 0; vram_peak_bytes = 0; external_validation_passed = $false
                    validation_failures = @("process failure: $($_.Exception.Message)")
                }
                $failed | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $output 'verdict.json') -Encoding UTF8
            }
        }
    }
}
Invoke-U1Process -FilePath $python -Arguments @((Join-Path $validationRoot 'summarize_results.py'), $reports) -LogPath (Join-Path $reports 'summary.log') -WorkingDirectory $projectRoot | Out-Null
Write-Host "Validation fonctionnelle et mesures U1 terminées : $reports ; consulter le verdict de performance séparé." -ForegroundColor Green
