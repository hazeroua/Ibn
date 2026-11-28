function Invoke-U1Process {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$FilePath,
        [Parameter(Mandatory)][string[]]$Arguments,
        [Parameter(Mandatory)][string]$LogPath,
        [string]$WorkingDirectory = (Get-Location).Path,
        [ValidateRange(1, 86400)][int]$TimeoutSeconds = 7200
    )
    $parent = Split-Path -Parent $LogPath
    if ($parent) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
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
    if ($timedOut)
    {
        $process.Kill($true)
        $process.WaitForExit()
    }
    $combined = ($stdout.Result, $stderr.Result) -join "`n"
    [System.IO.File]::WriteAllText($LogPath, $combined, [System.Text.UTF8Encoding]::new($false))
    if ($timedOut) { throw "Délai de $TimeoutSeconds secondes dépassé pour $FilePath. Journal : $LogPath" }
    if ($process.ExitCode -ne 0) { throw "Échec de $FilePath (code $($process.ExitCode)). Journal : $LogPath" }
    if ($combined -match '(?im)(^|\s)(Error:|Fatal error:|ensure condition failed|Assertion failed|check failed)') {
        throw "Erreur Unreal détectée malgré le code nul. Journal : $LogPath"
    }
    return $combined
}
