[CmdletBinding()]
param(
    [string]$Niveau = 'terrain_test',
    [ValidateSet('C')][string]$Profil = 'C',
    [ValidateRange(0, 120)][int]$DurationSeconds = 0,
    [switch]$SansMesure,
    [switch]$SansEmpaquetage,
    [switch]$SourceOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$jeu = Split-Path -Parent $PSScriptRoot
$repo = Split-Path -Parent $jeu
. (Join-Path $PSScriptRoot 'processus.ps1')
$reports = Join-Path $jeu 'Rapports'
New-Item -ItemType Directory -Path $reports -Force | Out-Null
$latest = Join-Path $reports 'derniere-validation.txt'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$run = Join-Path $reports "$stamp-$Profil/$Niveau"
New-Item -ItemType Directory -Path $run -Force | Out-Null

try {
    $pythonCommand = Get-Command python3 -ErrorAction SilentlyContinue
    if (-not $pythonCommand) { $pythonCommand = Get-Command python -ErrorAction Stop }
    Invoke-IbnProcess -FilePath $pythonCommand.Source -Arguments @((Join-Path $PSScriptRoot 'valider_sources.py'), $jeu) -LogPath (Join-Path $run 'sources.log') -WorkingDirectory $jeu | Out-Null
    Invoke-IbnProcess -FilePath $pythonCommand.Source -Arguments @('-m', 'unittest', 'discover', '-s', $PSScriptRoot, '-p', 'test_*.py', '-v') -LogPath (Join-Path $run 'sources-tests.log') -WorkingDirectory $jeu | Out-Null
    $catalog = Get-Content -LiteralPath (Join-Path $jeu 'Data/config/niveaux.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if (@($catalog.levels.id) -notcontains $Niveau) { throw "Niveau inconnu : $Niveau" }
    if ($SourceOnly) {
        'VALIDATION FONCTIONNELLE RÉUSSIE (sources seulement)' | Set-Content -LiteralPath $latest -Encoding UTF8
        Write-Host 'Validation des sources réussie.' -ForegroundColor Green
        exit 0
    }

    Invoke-IbnProcess -FilePath $pythonCommand.Source -Arguments @((Join-Path $PSScriptRoot 'synchroniser_ressources.py'), $jeu) -LogPath (Join-Path $run 'ressources.log') -WorkingDirectory $jeu | Out-Null

    $engine = if ($env:IBN_UNREAL_ROOT) { $env:IBN_UNREAL_ROOT } else { 'C:\Program Files\Epic Games\UE_5.8' }
    $build = Join-Path $engine $(if ($IsWindows) { 'Engine/Build/BatchFiles/Build.bat' } else { 'Engine/Build/BatchFiles/Mac/Build.sh' })
    $editor = Join-Path $engine $(if ($IsWindows) { 'Engine/Binaries/Win64/UnrealEditor-Cmd.exe' } else { 'Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor' })
    $uat = Join-Path $engine $(if ($IsWindows) { 'Engine/Build/BatchFiles/RunUAT.bat' } else { 'Engine/Build/BatchFiles/RunUAT.sh' })
    foreach ($required in @($build, $editor, $uat)) { if (-not (Test-Path -LiteralPath $required)) { throw "Outil Unreal absent : $required" } }
    $project = Join-Path $jeu 'IbnKhaldoun.uproject'
    $platform = if ($IsWindows) { 'Win64' } else { 'Mac' }

    $contentData = Join-Path $jeu 'Content/Data'
    New-Item -ItemType Directory -Path $contentData -Force | Out-Null
    Get-ChildItem -LiteralPath (Join-Path $jeu 'Data') -File -Recurse | ForEach-Object {
        $relative = [System.IO.Path]::GetRelativePath((Join-Path $jeu 'Data'), $_.FullName)
        $destination = Join-Path $contentData $relative
        New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
        if (-not (Test-Path -LiteralPath $destination) -or (Get-FileHash -LiteralPath $_.FullName).Hash -ne (Get-FileHash -LiteralPath $destination).Hash) {
            Copy-Item -LiteralPath $_.FullName -Destination $destination -Force
        }
    }
    Get-ChildItem -LiteralPath $contentData -File -Recurse | ForEach-Object {
        $relative = [System.IO.Path]::GetRelativePath($contentData, $_.FullName)
        if (-not (Test-Path -LiteralPath (Join-Path $jeu 'Data' $relative))) {
            Remove-Item -LiteralPath $_.FullName -Force
        }
    }

    Invoke-IbnProcess -FilePath $build -Arguments @('IbnKhaldounEditor', $platform, 'Development', "-Project=$project", '-WaitMutex', '-NoHotReload') -LogPath (Join-Path $run 'build-editor.log') -WorkingDirectory $jeu | Out-Null
    # Socle d'abord (amorçage et niveau de test), puis chaque niveau, dans l'ordre alphabétique.
    $builders = @(Get-Item -LiteralPath (Join-Path $jeu 'Constructeurs/construire_socle.py')) + @(Get-ChildItem -LiteralPath (Join-Path $jeu 'Constructeurs') -Filter '*.py' -File | Where-Object { $_.Name -ne 'construire_socle.py' } | Sort-Object Name)
    foreach ($builder in $builders) {
        Invoke-IbnProcess -FilePath $editor -Arguments @($project, '-run=pythonscript', "-script=$($builder.FullName)", '-unattended', '-nop4', '-nosplash', '-stdout', '-FullStdOutLogOutput') -LogPath (Join-Path $run "constructeur-$($builder.BaseName).log") -WorkingDirectory $jeu -TimeoutSeconds 3600 | Out-Null
    }
    Invoke-IbnProcess -FilePath $editor -Arguments @($project, '-run=IbnTests', '-unattended', '-nullrhi', '-nop4', '-stdout', '-FullStdOutLogOutput') -LogPath (Join-Path $run 'tests.log') -WorkingDirectory $jeu | Out-Null

    if ($SansEmpaquetage) {
        'VALIDATION FONCTIONNELLE RÉUSSIE (compilation, constructeurs et tests ; empaquetage non exécuté)' | Set-Content -LiteralPath $latest -Encoding UTF8
        Write-Host "Validation du niveau $Niveau réussie sans empaquetage." -ForegroundColor Green
        exit 0
    }

    $package = Join-Path $jeu 'Build'
    Invoke-IbnProcess -FilePath $uat -Arguments @('BuildCookRun', "-project=$project", "-platform=$platform", '-clientconfig=Development', '-build', '-cook', '-stage', '-pak', '-archive', "-archivedirectory=$package", '-utf8output') -LogPath (Join-Path $run 'package.log') -WorkingDirectory $jeu | Out-Null
    $exe = if ($IsWindows) {
        Get-ChildItem -LiteralPath $package -Filter 'IbnKhaldoun.exe' -File -Recurse | Sort-Object Length -Descending | Select-Object -First 1
    } else {
        Get-ChildItem -LiteralPath $package -Filter 'IbnKhaldoun' -File -Recurse | Where-Object { $_.FullName -like '*IbnKhaldoun.app/Contents/MacOS/IbnKhaldoun' } | Select-Object -First 1
    }
    if (-not $exe) { throw "Exécutable empaqueté absent dans $package" }

    $scenario = Get-Content -LiteralPath (Join-Path $jeu "Data/mesures/$Niveau.json") -Raw -Encoding UTF8 | ConvertFrom-Json
    $collisions = 'SANS RELEVÉ'
    if ($scenario.PSObject.Properties.Name -contains 'releve_collisions') {
        $surveyArguments = @('-game', '-unattended', '-stdout', '-FullStdOutLogOutput', '-windowed', '-ResX=1280', '-ResY=720', "-Level=$Niveau", '-CollisionSurvey', "-ReportDir=$run")
        if ($IsWindows) { $surveyArguments = @('-dx12') + $surveyArguments }
        Invoke-IbnProcess -FilePath $exe.FullName -Arguments $surveyArguments -LogPath (Join-Path $run 'releve.log') -WorkingDirectory $exe.DirectoryName -AllowedExitCodes @(0) -TimeoutSeconds 1800 | Out-Null
        $surveyPath = Join-Path $run 'collisions.json'
        if (-not (Test-Path -LiteralPath $surveyPath)) { throw 'Relevé de collisions absent.' }
        $survey = Get-Content -LiteralPath $surveyPath -Raw -Encoding UTF8 | ConvertFrom-Json
        $collisions = "$([math]::Round($survey.distance_m / 1000, 1)) km parcourus, $($survey.trous) trou(s), $($survey.ecarts_hauteur) écart(s) de hauteur, $($survey.traversees) traversée(s), $($survey.blocages) blocage(s)"
        if (-not $survey.reussi) { throw "Relevé de collisions en échec : $collisions" }
    }

    if ($scenario.PSObject.Properties.Name -contains 'releve_joueur' -and $scenario.releve_joueur) {
        $playerArguments = @('-game', '-unattended', '-stdout', '-FullStdOutLogOutput', '-windowed', '-ResX=1280', '-ResY=720', "-Level=$Niveau", '-PlayerSurvey', "-ReportDir=$run")
        if ($IsWindows) { $playerArguments = @('-dx12') + $playerArguments }
        Invoke-IbnProcess -FilePath $exe.FullName -Arguments $playerArguments -LogPath (Join-Path $run 'joueur.log') -WorkingDirectory $exe.DirectoryName -AllowedExitCodes @(0) -TimeoutSeconds 300 | Out-Null
        $playerPath = Join-Path $run 'joueur.json'
        if (-not (Test-Path -LiteralPath $playerPath)) { throw 'Relevé U4 absent.' }
        $playerReport = Get-Content -LiteralPath $playerPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if (-not $playerReport.reussi) { throw "Relevé U4 en échec : $($playerReport | ConvertTo-Json -Compress)" }
        foreach ($picture in @('joueur_depart.png', 'joueur_course.png', 'joueur_saut.png', 'joueur_obstacles.png', 'joueur_pente.png', 'joueur_marches.png')) {
            if (-not (Test-Path -LiteralPath (Join-Path $run $picture))) { throw "Capture U4 absente : $picture" }
        }
    }
    $performance = 'NON MESURÉE'
    if (-not $SansMesure) {
        $gameArguments = @('-game', '-unattended', '-stdout', '-FullStdOutLogOutput', '-windowed', "-Level=$Niveau", '-Measure', "-ReportDir=$run")
        if ($DurationSeconds -gt 0) { $gameArguments += "-Duration=$DurationSeconds" }
        if ($IsWindows) { $gameArguments = @('-dx12') + $gameArguments }
        Invoke-IbnProcess -FilePath $exe.FullName -Arguments $gameArguments -LogPath (Join-Path $run 'jeu.log') -WorkingDirectory $exe.DirectoryName -AllowedExitCodes @(0) -TimeoutSeconds 1200 | Out-Null
        if (-not (Test-Path -LiteralPath (Join-Path $run 'rapport.json'))) { throw 'Rapport de mesure absent.' }
        $report = Get-Content -LiteralPath (Join-Path $run 'rapport.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        foreach ($capture in @($report.captures)) {
            if (-not (Test-Path -LiteralPath (Join-Path $run $capture))) { throw "Capture de mesure absente : $capture" }
        }
        if (@($report.captures).Count -ne @($scenario.points_de_vue).Count + $(if ($scenario.PSObject.Properties.Name -contains 'parcours') { 1 } else { 0 })) {
            throw 'Nombre de captures différent du scénario.'
        }
        $performance = if (-not $report.measurement_valid) {
            "NON VALIDE ($($report.display_mode_lost_frames) images hors du mode d'affichage prévu, temps GPU absent ou parcours trop court)"
        } elseif ($report.diagnostic_within_reference) { 'DANS LES REPÈRES' } else { 'HORS REPÈRES' }
        $performance += " (rendu $($report.render_resolution), écran $($report.output_resolution))"
        if ($report.collision_misses -ne 0) { throw "Collision manquée pendant la mesure de $Niveau." }
    }
    "VALIDATION FONCTIONNELLE RÉUSSIE`nCOLLISIONS $collisions`nPERFORMANCE $performance`nRapport : $run" | Set-Content -LiteralPath $latest -Encoding UTF8
    Write-Host "Validation fonctionnelle réussie ; collisions : $collisions ; performance $performance. Rapports : $run" -ForegroundColor Green
} catch {
    "VALIDATION FONCTIONNELLE ÉCHOUÉE`n$($_.Exception.Message)`nRapport : $run" | Set-Content -LiteralPath $latest -Encoding UTF8
    throw
}
