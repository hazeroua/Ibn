# Inventaire de la machine pour figer les versions (ticket U1). Écrit Tools\pont\sorties\inventaire.json.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Set-StrictMode -Version Latest
$Racine = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Sorties = Join-Path $Racine 'Tools\pont\sorties'
New-Item -ItemType Directory -Force -Path $Sorties | Out-Null

function Essayer([scriptblock]$b) { try { & $b } catch { "ERREUR: $($_.Exception.Message)" } }

$Inv = [ordered]@{}
$Inv.date = (Get-Date).ToString('s')
$Inv.os = Essayer { $o = Get-CimInstance Win32_OperatingSystem; [ordered]@{ nom = $o.Caption; version = $o.Version; build = $o.BuildNumber } }
$Inv.cpu = Essayer { $c = Get-CimInstance Win32_Processor | Select-Object -First 1; [ordered]@{ nom = $c.Name.Trim(); coeurs = $c.NumberOfCores; fils = $c.NumberOfLogicalProcessors } }
$Inv.ram_go = Essayer { [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1) }
$Inv.gpu = Essayer { @(Get-CimInstance Win32_VideoController | ForEach-Object { [ordered]@{ nom = $_.Name; pilote = $_.DriverVersion; date_pilote = [string]$_.DriverDate; ram_adaptateur_mo = [math]::Round($_.AdapterRAM / 1MB) } }) }
$Inv.disques = Essayer { @(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | ForEach-Object { [ordered]@{ lettre = $_.DeviceID; libre_go = [math]::Round($_.FreeSpace / 1GB, 1); total_go = [math]::Round($_.Size / 1GB, 1) } }) }

$Inv.unreal = Essayer {
    $cle = 'HKLM:\SOFTWARE\EpicGames\Unreal Engine\5.8'
    $dossier = $null
    if (Test-Path $cle) { $dossier = (Get-ItemProperty $cle).InstalledDirectory }
    if (-not $dossier) { $dossier = 'C:\Program Files\Epic Games\UE_5.8' }
    $version = Join-Path $dossier 'Engine\Build\Build.version'
    [ordered]@{
        dossier = $dossier
        build_version = $(if (Test-Path $version) { Get-Content -Raw $version | ConvertFrom-Json } else { 'absent' })
        editeur_cmd = Test-Path (Join-Path $dossier 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe')
        runuat = Test-Path (Join-Path $dossier 'Engine\Build\BatchFiles\RunUAT.bat')
        build_bat = Test-Path (Join-Path $dossier 'Engine\Build\BatchFiles\Build.bat')
        python_editeur = Test-Path (Join-Path $dossier 'Engine\Binaries\ThirdParty\Python3\Win64\python.exe')
    }
}

$Inv.visual_studio = Essayer {
    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
    if (-not (Test-Path $vswhere)) { return 'vswhere absent' }
    $json = & $vswhere -all -products * -prerelease -format json -include packages | Out-String | ConvertFrom-Json
    @($json | ForEach-Object {
        $pk = @($_.packages | Where-Object { $_.id -match 'Workload\.(NativeGame|NativeDesktop|VCTools)|VC\.Tools\.x86\.x64|Windows1[01]SDK|VC\.Llvm|NetFX' } | ForEach-Object { "$($_.id)@$($_.version)" })
        [ordered]@{ nom = $_.displayName; version = $_.installationVersion; chemin = $_.installationPath; paquets_utiles = $pk }
    })
}
$Inv.msvc = Essayer {
    @(Get-ChildItem -Directory -Path (Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\2022\*\VC\Tools\MSVC') -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
}
$Inv.sdk_windows = Essayer { @(Get-ChildItem -Directory (Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\Include') | ForEach-Object { $_.Name }) }
$Inv.dotnet = Essayer { (& dotnet --list-sdks 2>&1 | Out-String).Trim() }
$Inv.git = Essayer { (& git --version 2>&1 | Out-String).Trim() }
$Inv.git_lfs = Essayer { (& git lfs version 2>&1 | Out-String).Trim() }
$Inv.pwsh = Essayer { (Get-Command pwsh -ErrorAction Stop).Source }
$Inv.python = Essayer { (& python --version 2>&1 | Out-String).Trim() }
$Inv.blender = Essayer { @(Get-ChildItem -Path 'C:\Program Files\Blender Foundation' -Directory | ForEach-Object { $_.Name }) }
$Inv.winget = Essayer { (& winget --version 2>&1 | Out-String).Trim() }

$Utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $Sorties 'inventaire.json'), ($Inv | ConvertTo-Json -Depth 6), $Utf8)
Write-Output 'Inventaire écrit.'
