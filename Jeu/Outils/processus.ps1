function Invoke-IbnProcess {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$FilePath,
        [Parameter(Mandatory)][string[]]$Arguments,
        [Parameter(Mandatory)][string]$LogPath,
        [Parameter(Mandatory)][string]$WorkingDirectory,
        [int[]]$AllowedExitCodes = @(0),
        [ValidateRange(1, 86400)][int]$TimeoutSeconds = 7200
    )
    New-Item -ItemType Directory -Path (Split-Path -Parent $LogPath) -Force | Out-Null
    $start = [System.Diagnostics.ProcessStartInfo]::new()
    $start.FileName = $FilePath
    $start.WorkingDirectory = $WorkingDirectory
    $start.UseShellExecute = $false
    $start.RedirectStandardOutput = $true
    $start.RedirectStandardError = $true
    foreach ($argument in $Arguments) { [void]$start.ArgumentList.Add($argument) }
    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $start
    if (-not $process.Start()) { throw "Impossible de lancer $FilePath" }
    $stdout = $process.StandardOutput.ReadToEndAsync()
    $stderr = $process.StandardError.ReadToEndAsync()
    $timedOut = -not $process.WaitForExit($TimeoutSeconds * 1000)
    if ($timedOut) { $process.Kill($true); $process.WaitForExit() }
    $combined = ($stdout.Result, $stderr.Result) -join "`n"
    [System.IO.File]::WriteAllText($LogPath, $combined, [System.Text.UTF8Encoding]::new($false))
    if ($timedOut) { throw "Délai dépassé pour $FilePath ; journal : $LogPath" }
    if ($AllowedExitCodes -notcontains $process.ExitCode) { throw "Échec de $FilePath (code $($process.ExitCode)) ; journal : $LogPath" }
    if ($combined -match '(?im)\bError:|\bFatal error:|ensure condition failed|Assertion failed|check failed') {
        throw "Erreur ou assertion dans le journal : $LogPath"
    }
    return $process.ExitCode
}
