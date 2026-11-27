. (Join-Path $PSScriptRoot 'windows.ps1')
& (Get-SparkNode) (Join-Path $PSScriptRoot '..\plugin\scripts\configure.mjs')
Read-Host 'Press Enter to close'
