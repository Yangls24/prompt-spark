[CmdletBinding()]
param([switch]$NoDialog)
. (Join-Path $PSScriptRoot 'windows.ps1')
try {
    $node = Get-SparkNode
    $runtimeRoot = Get-SparkRuntimeRoot $node
    $state = Read-SparkState $runtimeRoot
    if (Test-SparkCompanion $state (Join-Path $PSScriptRoot 'companion.mjs')) {
        $payload = @{ runId = $state.runId } | ConvertTo-Json -Compress
        [IO.File]::WriteAllText((Join-Path $runtimeRoot 'stop.json'), $payload, (New-Object Text.UTF8Encoding($false)))
        $deadline = (Get-Date).AddSeconds(12)
        while ((Test-SparkCompanion $state (Join-Path $PSScriptRoot 'companion.mjs')) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 300 }
        if (Test-SparkCompanion $state (Join-Path $PSScriptRoot 'companion.mjs')) { throw 'The helper has not stopped yet. It will retry cleanup; Codex was not terminated.' }
    }
    Show-SparkMessage 'Prompt Spark is stopped. To also close the local debugging port, close Codex normally and reopen it using its original shortcut.' $NoDialog
} catch { Show-SparkMessage ('Prompt Spark: ' + $_.Exception.Message) $NoDialog; exit 1 }
