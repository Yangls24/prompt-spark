[CmdletBinding()]
param([switch]$Check, [switch]$NoDialog)
. (Join-Path $PSScriptRoot 'windows.ps1')

try {
    $node = Get-SparkNode
    $major = [int]((& $node --version).TrimStart('v').Split('.')[0])
    if ($major -lt 22) { throw 'The Windows companion requires Node.js 22 or later.' }
    $runtimeRoot = Get-SparkRuntimeRoot $node
    $companion = Join-Path $PSScriptRoot 'companion.mjs'
    $codex = Get-SparkCodex
    $processes = @(Get-SparkMainProcesses $codex.Binary)
    $connection = Get-SparkDebugConnection $processes
    $state = Read-SparkState $runtimeRoot
    $companionRunning = [bool](Test-SparkCompanion $state $companion)
    if ($Check) {
        [pscustomobject]@{ version = '0.4.0'; appRunning = [bool]$processes.Count; debugReady = [bool]$connection; companionRunning = $companionRunning; status = $(if ($companionRunning) { $state.status } else { 'not-running' }); runtimeRoot = $runtimeRoot } | ConvertTo-Json
        exit 0
    }
    if ($companionRunning) { Show-SparkMessage 'Prompt Spark is already running. The star button appears beside the active chat input.' $NoDialog; exit 0 }
    if ($processes.Count -and -not $connection) {
        Show-SparkMessage 'Codex is running in normal mode. Close Codex normally, then open the desktop shortcut "Prompt Spark - Codex". Your chats and settings stay in Codex. This launcher will not close or end your current task.' $NoDialog
        exit 2
    }
    if (-not $connection) {
        $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
        try { $listener.Start(); $port = ([Net.IPEndPoint]$listener.LocalEndpoint).Port } finally { $listener.Stop() }
        $startedPid = Start-SparkPackagedApp $codex $port
        $deadline = (Get-Date).AddSeconds(45)
        do {
            Start-Sleep -Milliseconds 500
            $connection = Get-SparkDebugConnection @(Get-SparkMainProcesses $codex.Binary)
        } while (-not $connection -and (Get-Date) -lt $deadline)
        if (-not $connection) { throw 'Codex opened but the local helper connection is not ready. Close Codex normally and retry. The app was not terminated.' }
    }
    New-Item -ItemType Directory -Path $runtimeRoot -Force | Out-Null
    $arguments = @(('"' + $companion + '"'), '--port', [string]$connection.Port, '--expected-pid', [string]$connection.ProcessId, '--binary', ('"' + $codex.Binary + '"'), '--runtime-root', ('"' + $runtimeRoot + '"'))
    $service = Start-Process -FilePath $node -ArgumentList $arguments -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtimeRoot 'service.log') -RedirectStandardError (Join-Path $runtimeRoot 'service-error.log')
    $deadline = (Get-Date).AddSeconds(20)
    do {
        Start-Sleep -Milliseconds 400
        $state = Read-SparkState $runtimeRoot
        if ($state -and $state.pid -eq $service.Id -and $state.status -eq 'connected') { Write-Output 'Prompt Spark is connected.'; exit 0 }
        $service.Refresh()
    } while (-not $service.HasExited -and (Get-Date) -lt $deadline)
    throw 'The helper could not attach to a supported Codex window. Use the Stop shortcut, then retry. No chat text was changed.'
} catch {
    Show-SparkMessage ('Prompt Spark: ' + $_.Exception.Message) $NoDialog
    exit 1
}
