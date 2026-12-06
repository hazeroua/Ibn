# Pont Windows : exécute, un par un, les scripts .ps1 du dépôt déposés dans Tools\pont\file\.
# Lancé par le porteur du projet (Tools\pont-windows.bat). Fermer la fenêtre arrête le pont.
# Sécurité : seuls des scripts .ps1 situés dans ce dépôt (hors Tools\pont\ et Import\) sont acceptés.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Set-StrictMode -Version Latest

$Racine = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Pont = Join-Path $Racine 'Tools\pont'
$File = Join-Path $Pont 'file'
$Traites = Join-Path $Pont 'traites'
$Journaux = Join-Path $Pont 'journaux'
$Resultats = Join-Path $Pont 'resultats'
$Etat = Join-Path $Pont 'etat.json'
foreach ($d in @($Pont, $File, $Traites, $Journaux, $Resultats)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

$Utf8 = New-Object System.Text.UTF8Encoding($false)
function Ecrire-Json([string]$Chemin, $Objet) {
    $tmp = "$Chemin.tmp"
    [System.IO.File]::WriteAllText($tmp, ($Objet | ConvertTo-Json -Depth 6), $Utf8)
    Move-Item -Force -LiteralPath $tmp -Destination $Chemin
}
function Horodatage { (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss.fffK') }

$Mutex = New-Object System.Threading.Mutex($false, 'Local\IbnKhaldounPontWindows')
if (-not $Mutex.WaitOne(0)) { Write-Host 'Un pont est déjà ouvert : cette fenêtre se ferme.'; Start-Sleep -Seconds 5; exit 1 }

$Debut = Horodatage
$EnCours = $null
function Battement { Ecrire-Json $Etat ([ordered]@{ pid = $PID; ouvert_depuis = $Debut; battement = (Horodatage); en_cours = $EnCours; racine = $Racine }) }

function Quoter([string]$a) {
    if ($a -match '[\r\n]') { throw "argument multiligne refusé" }
    if ($a -eq '') { return '""' }
    if ($a -notmatch '[\s"]') { return $a }
    # Règles de CommandLineToArgvW : doubler les barres obliques inverses avant un guillemet.
    $s = [regex]::Replace($a, '(\\*)"', { param($m) ($m.Groups[1].Value * 2) + '\"' })
    $s = [regex]::Replace($s, '(\\+)$', { param($m) $m.Groups[1].Value * 2 })
    return '"' + $s + '"'
}

function Refuser($Tache, [string]$Raison, [string]$Id) {
    Write-Host "  REFUSÉ : $Raison" -ForegroundColor Red
    Ecrire-Json (Join-Path $Resultats "$Id.json") ([ordered]@{ id = $Id; statut = 'refuse'; raison = $Raison; fin = (Horodatage) })
}

function Executer([System.IO.FileInfo]$Fichier) {
    $Id = [System.IO.Path]::GetFileNameWithoutExtension($Fichier.Name)
    Move-Item -Force -LiteralPath $Fichier.FullName -Destination (Join-Path $Traites $Fichier.Name)
    if ($Id -notmatch '^[A-Za-z0-9._-]{1,100}$') { Refuser $null 'identifiant invalide' 'identifiant-invalide'; return }
    try { $Tache = Get-Content -Raw -LiteralPath (Join-Path $Traites $Fichier.Name) | ConvertFrom-Json } catch { Refuser $null 'JSON illisible' $Id; return }
    $Relatif = [string]$Tache.script
    if (-not $Relatif -or $Relatif.Contains('..') -or [System.IO.Path]::IsPathRooted($Relatif)) { Refuser $Tache 'chemin de script refusé' $Id; return }
    $Script = [System.IO.Path]::GetFullPath((Join-Path $Racine $Relatif))
    $Interdits = @((Join-Path $Racine 'Tools\pont') + '\', (Join-Path $Racine 'Import') + '\')
    if (-not $Script.StartsWith($Racine + '\', [System.StringComparison]::OrdinalIgnoreCase)) { Refuser $Tache 'script hors du dépôt' $Id; return }
    foreach ($i in $Interdits) { if ($Script.StartsWith($i, [System.StringComparison]::OrdinalIgnoreCase)) { Refuser $Tache 'dossier interdit' $Id; return } }
    if ([System.IO.Path]::GetExtension($Script) -ne '.ps1' -or -not (Test-Path -LiteralPath $Script -PathType Leaf)) { Refuser $Tache 'script .ps1 introuvable' $Id; return }
    $Delai = 120
    if ($Tache.PSObject.Properties.Name -contains 'timeout_minutes') { $Delai = [int]$Tache.timeout_minutes }
    if ($Delai -lt 1 -or $Delai -gt 600) { Refuser $Tache 'délai hors bornes (1 à 600 min)' $Id; return }
    $Arguments = @()
    if ($Tache.PSObject.Properties.Name -contains 'arguments' -and $null -ne $Tache.arguments) { $Arguments = @($Tache.arguments | ForEach-Object { [string]$_ }) }
    try { $Ligne = '-NoProfile -ExecutionPolicy Bypass -File ' + (Quoter $Script) + ' ' + (($Arguments | ForEach-Object { Quoter $_ }) -join ' ') } catch { Refuser $Tache $_.Exception.Message $Id; return }

    $Sortie = Join-Path $Journaux "$Id.out.log"
    $Erreurs = Join-Path $Journaux "$Id.err.log"
    $Depart = Get-Date
    $script:EnCours = $Id
    Battement
    Write-Host ("[{0}] {1} {2}" -f $Depart.ToString('HH:mm:ss'), $Relatif, ($Arguments -join ' ')) -ForegroundColor Cyan
    $Proc = Start-Process -FilePath 'powershell.exe' -ArgumentList $Ligne -WorkingDirectory $Racine -NoNewWindow -PassThru -RedirectStandardOutput $Sortie -RedirectStandardError $Erreurs
    $null = $Proc.Handle
    $Statut = 'termine'
    while (-not $Proc.HasExited) {
        Start-Sleep -Seconds 2
        Battement
        if (((Get-Date) - $Depart).TotalMinutes -gt $Delai) {
            & taskkill.exe /T /F /PID $Proc.Id | Out-Null
            $Statut = 'delai_depasse'
            break
        }
    }
    $Proc.WaitForExit()
    $Code = $Proc.ExitCode
    $script:EnCours = $null
    Ecrire-Json (Join-Path $Resultats "$Id.json") ([ordered]@{
        id = $Id; statut = $Statut; script = $Relatif; arguments = $Arguments; code_sortie = $Code
        debut = $Depart.ToString('yyyy-MM-ddTHH:mm:ssK'); fin = (Horodatage); duree_s = [math]::Round(((Get-Date) - $Depart).TotalSeconds, 1)
    })
    $Couleur = 'Green'; if ($Statut -ne 'termine' -or $Code -ne 0) { $Couleur = 'Yellow' }
    Write-Host ("  -> {0}, code {1}, {2:N0} s" -f $Statut, $Code, ((Get-Date) - $Depart).TotalSeconds) -ForegroundColor $Couleur
}

Write-Host 'Pont Windows des Chemins d''Ibn Khaldoun ouvert.' -ForegroundColor Green
Write-Host "Dépôt : $Racine"
Write-Host 'Il exécute uniquement les scripts du dépôt déposés par l''agent. Fermer cette fenêtre l''arrête.'
try {
    while ($true) {
        Battement
        $Suivant = Get-ChildItem -LiteralPath $File -Filter '*.json' -File | Sort-Object Name | Select-Object -First 1
        if ($null -ne $Suivant) { Executer $Suivant } else { Start-Sleep -Seconds 2 }
    }
} finally {
    $Mutex.ReleaseMutex()
}
