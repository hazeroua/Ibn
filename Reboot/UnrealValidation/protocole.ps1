# Porte technique U1 : compile, construit le monde, empaquette, puis mesure chaque combinaison de rendu.
# Usage : powershell -NoProfile -ExecutionPolicy Bypass -File Reboot\UnrealValidation\protocole.ps1 [-Etape tout|compiler|construire|empaqueter|mesurer]
#         [-Profils A_lumen_lite,B_sans_lumen] [-MisesAEchelle TSR] [-Resolutions 67] [-DurationSeconds 30] [-WarmupSeconds 5]
param(
    [ValidateSet('tout', 'compiler', 'construire', 'empaqueter', 'mesurer')]
    [string]$Etape = 'tout',
    [string[]]$Profils = @(),
    [string[]]$MisesAEchelle = @(),
    [int[]]$Resolutions = @(),
    [double]$DurationSeconds = 30,
    [double]$WarmupSeconds = 5,
    [string]$MoteurDir = ''
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Set-StrictMode -Version Latest

$Ici = $PSScriptRoot
$Depot = (Resolve-Path (Join-Path $Ici '..\..')).Path
$Projet = Join-Path $Ici 'UnrealValidation.uproject'
$Data = Join-Path $Ici 'Data'
$Horodatage = Get-Date -Format 'yyyyMMdd-HHmmss'
$Rapports = Join-Path $Ici "Rapports\$Horodatage"
New-Item -ItemType Directory -Force -Path $Rapports | Out-Null
$Journal = Join-Path $Rapports 'protocole.log'
$Utf8 = New-Object System.Text.UTF8Encoding($false)

function Ecrire([string]$Texte) {
    $ligne = "[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $Texte
    Write-Host $ligne
    [System.IO.File]::AppendAllText($Journal, $ligne + "`r`n", $Utf8)
}
function Echec([string]$Texte) { Ecrire "ÉCHEC : $Texte"; [System.IO.File]::WriteAllText((Join-Path $Ici 'Rapports\dernier.txt'), "ÉCHEC : $Texte`r`n$Rapports`r`n", $Utf8); exit 1 }

# --- Moteur -------------------------------------------------------------------------------------
if (-not $MoteurDir) {
    $Outils = Join-Path $Depot 'Tools\outils.json'
    if (Test-Path $Outils) { $MoteurDir = (Get-Content -Raw $Outils | ConvertFrom-Json).unreal.dossier }
}
if (-not $MoteurDir) {
    $cle = 'HKLM:\SOFTWARE\EpicGames\Unreal Engine\5.8'
    if (Test-Path $cle) { $MoteurDir = (Get-ItemProperty $cle).InstalledDirectory }
}
if (-not $MoteurDir) { $MoteurDir = 'C:\Program Files\Epic Games\UE_5.8' }
$BuildBat = Join-Path $MoteurDir 'Engine\Build\BatchFiles\Build.bat'
$RunUat = Join-Path $MoteurDir 'Engine\Build\BatchFiles\RunUAT.bat'
$EditeurCmd = Join-Path $MoteurDir 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
foreach ($f in @($BuildBat, $RunUat, $EditeurCmd)) { if (-not (Test-Path $f)) { Echec "outil du moteur introuvable : $f" } }
Ecrire "Moteur : $MoteurDir"
Ecrire "Rapports : $Rapports"

function Lancer([string]$Fichier, [string]$Arguments, [string]$Log, [int]$DelaiMinutes) {
    Ecrire "> $([System.IO.Path]::GetFileName($Fichier)) $Arguments"
    $p = Start-Process -FilePath $Fichier -ArgumentList $Arguments -NoNewWindow -PassThru -RedirectStandardOutput $Log -RedirectStandardError "$Log.err"
    $null = $p.Handle
    if (-not $p.WaitForExit($DelaiMinutes * 60 * 1000)) { & taskkill.exe /T /F /PID $p.Id | Out-Null; Echec "délai dépassé ($DelaiMinutes min) : $Log" }
    $p.WaitForExit()
    return $p.ExitCode
}

# Lignes qui invalident une étape, même avec un code de sortie nul.
$MotifsErreur = @('(?i)\bLog\w+:\s*Error:', 'Fatal error', 'Assertion failed', 'Ensure condition failed', '(?i)\berror C\d{4}', '(?i)\bwarning C\d{4}', '(?i): error ', '(?i)\berror LNK\d+')
function Erreurs([string]$Log) {
    $trouve = @()
    foreach ($fichier in @($Log, "$Log.err")) {
        if (Test-Path $fichier) {
            $trouve += @(Select-String -LiteralPath $fichier -Pattern $MotifsErreur -Encoding UTF8 | Select-Object -First 40 | ForEach-Object { $_.Line.Trim() })
        }
    }
    return ,$trouve
}

function Compiler {
    $log = Join-Path $Rapports 'compilation.log'
    $code = Lancer $BuildBat "UnrealValidationEditor Win64 Development `"-Project=$Projet`" -WaitMutex -NoHotReloadFromIDE -2022 -utf8output" $log 60
    $err = Erreurs $log
    if ($code -ne 0 -or $err.Count -gt 0) { $err | ForEach-Object { Ecrire "  $_" }; Echec "compilation (code $code)" }
    Ecrire 'Compilation réussie, sans avertissement.'
}

function Empreinte([string[]]$Chemins) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $lignes = foreach ($c in $Chemins) {
        Get-ChildItem -Recurse -File -LiteralPath $c | Sort-Object FullName | ForEach-Object {
            $h = [BitConverter]::ToString($sha.ComputeHash([System.IO.File]::ReadAllBytes($_.FullName))).Replace('-', '')
            "$($_.FullName.Substring($Ici.Length)):$h"
        }
    }
    return [BitConverter]::ToString($sha.ComputeHash($Utf8.GetBytes(($lignes -join "`n")))).Replace('-', '')
}

function Construire {
    $entrees = @((Join-Path $Ici 'Data'), (Join-Path $Ici 'Constructeurs'), (Join-Path $Ici 'Source'), (Join-Path $Ici 'Config'))
    $empreinte = Empreinte $entrees
    $fichierEmpreinte = Join-Path $Ici 'Saved\construction.empreinte'
    $niveau = Join-Path $Ici 'Content\Validation\Desert.umap'
    if ((Test-Path $niveau) -and (Test-Path $fichierEmpreinte) -and ((Get-Content -Raw $fichierEmpreinte).Trim() -eq $empreinte)) {
        Ecrire 'Monde à jour : entrées inchangées, construction sautée.'
        return
    }
    $contenu = Join-Path $Ici 'Content\Validation'
    if (Test-Path $contenu) { Remove-Item -Recurse -Force -LiteralPath $contenu }
    $externes = Join-Path $Ici 'Content\__ExternalActors__\Validation'
    if (Test-Path $externes) { Remove-Item -Recurse -Force -LiteralPath $externes }
    $externesObj = Join-Path $Ici 'Content\__ExternalObjects__\Validation'
    if (Test-Path $externesObj) { Remove-Item -Recurse -Force -LiteralPath $externesObj }
    $log = Join-Path $Rapports 'construction.log'
    $script = Join-Path $Ici 'Constructeurs\construire_monde.py'
    $code = Lancer $EditeurCmd "`"$Projet`" -run=pythonscript `"-script=$script`" -unattended -nop4 -nosplash -stdout -FullStdOutLogOutput -NoLogTimes" $log 90
    $err = Erreurs $log
    $rapport = Join-Path $Ici 'Saved\construction.json'
    if ($code -ne 0 -or $err.Count -gt 0 -or -not (Test-Path $niveau) -or -not (Test-Path $rapport)) { $err | ForEach-Object { Ecrire "  $_" }; Echec "construction du monde (code $code)" }
    Copy-Item -Force $rapport (Join-Path $Rapports 'construction.json')

    [System.IO.File]::WriteAllText($fichierEmpreinte, $empreinte, $Utf8)
    Ecrire "Monde construit : $(Get-Content -Raw $rapport)"
}

$Exe = Join-Path $Ici 'Build\Windows\UnrealValidation.exe'
function Empaqueter {
    $log = Join-Path $Rapports 'empaquetage.log'
    $archive = Join-Path $Ici 'Build'
    $code = Lancer $RunUat "BuildCookRun `"-project=$Projet`" -platform=Win64 -clientconfig=Development -build -cook -stage -pak -archive `"-archivedirectory=$archive`" -map=/Game/Validation/Desert -noP4 -utf8output -unattended -nocompileeditor" $log 240
    $err = Erreurs $log
    if ($code -ne 0 -or $err.Count -gt 0 -or -not (Test-Path $Exe)) { $err | ForEach-Object { Ecrire "  $_" }; Echec "empaquetage (code $code)" }
    Ecrire "Version empaquetée : $Exe"
}

function Mesurer {
    if (-not (Test-Path $Exe)) { Echec "version empaquetée absente : $Exe" }
    $cfg = Get-Content -Raw (Join-Path $Data 'profils.json') -Encoding UTF8 | ConvertFrom-Json
    $listeProfils = @($cfg.profils.PSObject.Properties.Name)
    $listeEchelles = @($cfg.mises_a_l_echelle.PSObject.Properties.Name)
    $listeResolutions = @($cfg.resolutions_internes_pourcent)
    if ($Profils.Count -gt 0) { $listeProfils = @($listeProfils | Where-Object { $Profils -contains $_ }) }
    if ($MisesAEchelle.Count -gt 0) { $listeEchelles = @($listeEchelles | Where-Object { $MisesAEchelle -contains $_ }) }
    if ($Resolutions.Count -gt 0) { $listeResolutions = @($listeResolutions | Where-Object { $Resolutions -contains $_ }) }
    $resultats = @()
    $anomalies = 0
    foreach ($p in $listeProfils) { foreach ($m in $listeEchelles) { foreach ($r in $listeResolutions) {
        $nom = "$p-$m-$r"
        $dossier = Join-Path $Rapports $nom
        New-Item -ItemType Directory -Force -Path $dossier | Out-Null
        $autres = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^(UnrealEditor|UnrealEditor-Cmd|UnrealValidation)' }).Count
        $memLibre = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
        $jeuLog = Join-Path $dossier 'jeu.log'
        $arguments = "-ValidationMeasure `"-DataDir=$Data`" `"-ReportDir=$dossier`" -Profile=$p -Upscaler=$m -ScreenPercentage=$r -Warmup=$WarmupSeconds -Duration=$DurationSeconds -ResX=1920 -ResY=1080 -FULLSCREEN -nosound -unattended `"-ABSLOG=$jeuLog`""
        $delai = [int][math]::Ceiling(($WarmupSeconds + $DurationSeconds + 420) / 60)
        $code = Lancer $Exe $arguments (Join-Path $dossier 'sortie.log') $delai
        $rapport = Join-Path $dossier 'rapport.json'
        $err = Erreurs $jeuLog
        $ligne = [ordered]@{ combinaison = $nom; profil = $p; mise_a_l_echelle = $m; resolution = $r; code = $code; autres_processus_unreal = $autres; ram_libre_avant_mio = $memLibre; erreurs = $err }
        if (Test-Path $rapport) {
            $j = Get-Content -Raw $rapport -Encoding UTF8 | ConvertFrom-Json
            $ligne.budgets_respectes = [bool]$j.budgets_respectes -and $code -eq 0 -and $err.Count -eq 0 -and $autres -eq 0
            $ligne.p99_ms = $j.temps.image.p99_ms; $ligne.max_ms = $j.temps.image.max_ms; $ligne.moyenne_ms = $j.temps.image.moyenne_ms
            $ligne.gpu_p99_ms = $j.temps.gpu.p99_ms; $ligne.gpu_moyenne_ms = $j.temps.gpu.moyenne_ms
            $ligne.jeu_p99_ms = $j.temps.thread_jeu.p99_ms; $ligne.rendu_p99_ms = $j.temps.thread_rendu.p99_ms
            $ligne.ips = $j.temps.images_par_seconde_moyennes; $ligne.images_50ms = $j.temps.images_au_dela_50_ms
            $ligne.video_mio = $j.memoire.video_totale_pic_mio; $ligne.ram_mio = $j.memoire.ram_pic_mio
            $ligne.collisions_manquees = $j.monde.collisions_manquees; $ligne.gpu = $j.machine.gpu; $ligne.sortie = $j.machine.resolution_sortie
        } else { $ligne.budgets_respectes = $false; $ligne.raison = 'rapport absent' }
        if ($code -notin @(0, 2) -or $err.Count -gt 0 -or $autres -gt 0 -or -not (Test-Path $rapport)) { ++$anomalies }
        $etat = 'NON'; if ($ligne.budgets_respectes) { $etat = 'OUI' }
        Ecrire ("{0} : budgets {1}, p99 {2} ms, GPU p99 {3} ms, max {4} ms" -f $nom, $etat, $ligne['p99_ms'], $ligne['gpu_p99_ms'], $ligne['max_ms'])
        $resultats += [pscustomobject]$ligne
        Start-Sleep -Seconds 5
    } } }
    [System.IO.File]::WriteAllText((Join-Path $Rapports 'resume.json'), ($resultats | ConvertTo-Json -Depth 5), $Utf8)
    $md = @('| Combinaison | Budgets | IPS moy. | p99 image (ms) | Pire image (ms) | p99 GPU (ms) | p99 jeu (ms) | p99 rendu (ms) | Vidéo (Mio) | RAM (Mio) |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|')
    foreach ($l in ($resultats | Sort-Object { if ($_.PSObject.Properties.Name -contains 'p99_ms' -and $null -ne $_.p99_ms) { [double]$_.p99_ms } else { 9999 } })) {
        $ok = 'non'; if ($l.budgets_respectes) { $ok = '**oui**' }
        $v = { param($n) if ($l.PSObject.Properties.Name -contains $n) { $l.$n } else { '—' } }
        $md += "| $($l.combinaison) | $ok | $(& $v 'ips') | $(& $v 'p99_ms') | $(& $v 'max_ms') | $(& $v 'gpu_p99_ms') | $(& $v 'jeu_p99_ms') | $(& $v 'rendu_p99_ms') | $(& $v 'video_mio') | $(& $v 'ram_mio') |"
    }
    [System.IO.File]::WriteAllText((Join-Path $Rapports 'comparatif.md'), ($md -join "`r`n") + "`r`n", $Utf8)
    $reussies = @($resultats | Where-Object { $_.budgets_respectes }).Count
    Ecrire "Mesures terminées : $reussies combinaison(s) sur $($resultats.Count) respectent tous les critères."
    return [pscustomobject]@{ reussies = $reussies; anomalies = $anomalies; total = $resultats.Count }
}

$BilanMesures = $null
switch ($Etape) {
    'compiler' { Compiler }
    'construire' { Construire }
    'empaqueter' { Empaqueter }
    'mesurer' { $BilanMesures = Mesurer }
    'tout' { Compiler; Construire; Empaqueter; $BilanMesures = Mesurer }
}
if ($null -ne $BilanMesures -and $BilanMesures.anomalies -gt 0) {
    Echec "$($BilanMesures.anomalies) mesure(s) incomplète(s) ou erronée(s) ; voir $Rapports"
}
if ($null -ne $BilanMesures) {
    $Statut = "MESURES TERMINÉES : $($BilanMesures.reussies) profil(s) dans les repères sur $($BilanMesures.total)"
} else {
    $Statut = "ÉTAPE TERMINÉE : $Etape"
}
[System.IO.File]::WriteAllText((Join-Path $Ici 'Rapports\dernier.txt'), "$Statut`r`n$Rapports`r`n", $Utf8)
Ecrire "Étape « $Etape » terminée."
exit 0
