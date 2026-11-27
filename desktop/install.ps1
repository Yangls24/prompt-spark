[CmdletBinding()]
param([string]$InstallRoot, [switch]$NoShortcuts)
$ErrorActionPreference = 'Stop'
$sourceRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $InstallRoot) {
    if (Test-Path -LiteralPath 'E:\CodexTools') { $InstallRoot = 'E:\CodexTools\Apps\PromptSpark\desktop-0.3.1' }
    else { $InstallRoot = Join-Path $env:LOCALAPPDATA 'PromptSpark\desktop-0.3.1' }
}
$InstallRoot = [IO.Path]::GetFullPath($InstallRoot)
if ($InstallRoot -eq [IO.Path]::GetPathRoot($InstallRoot) -or $InstallRoot -match '["\r\n]') { throw 'Choose a dedicated installation folder.' }
New-Item -ItemType Directory -Path $InstallRoot -Force | Out-Null
foreach ($directory in @('desktop','plugin')) {
    $sourceDirectory = Join-Path $sourceRoot $directory
    foreach ($file in Get-ChildItem -LiteralPath $sourceDirectory -File -Recurse -Force) {
        $relative = $file.FullName.Substring($sourceDirectory.Length).TrimStart('\','/')
        $target = [IO.Path]::GetFullPath((Join-Path (Join-Path $InstallRoot $directory) $relative))
        if (-not $target.StartsWith($InstallRoot + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Install target escaped the selected folder.' }
        New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $target -Force
    }
}
Copy-Item -LiteralPath (Join-Path $sourceRoot 'package.json') -Destination (Join-Path $InstallRoot 'package.json') -Force
if (-not $NoShortcuts) {
    $shell = New-Object -ComObject WScript.Shell
    $desktopPath = [Environment]::GetFolderPath('Desktop')
    $powershellPath = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
    foreach ($entry in @(@{ Name='Prompt Spark - Codex'; File='launch.ps1'; Hidden=$true }, @{ Name='Prompt Spark - Stop'; File='stop.ps1'; Hidden=$true }, @{ Name='Prompt Spark - Configure'; File='configure.ps1'; Hidden=$false })) {
        $shortcut = $shell.CreateShortcut((Join-Path $desktopPath ($entry.Name + '.lnk')))
        $shortcut.TargetPath = $powershellPath
        $shortcut.Arguments = '-NoLogo -NoProfile -ExecutionPolicy Bypass ' + $(if ($entry.Hidden) { '-WindowStyle Hidden ' } else { '' }) + '-File "' + (Join-Path (Join-Path $InstallRoot 'desktop') $entry.File) + '"'
        $shortcut.WorkingDirectory = $InstallRoot
        $shortcut.Description = 'Prompt Spark - prompt enhancement for the Codex draft'
        $shortcut.Save()
    }
}
Write-Output ('Installed Prompt Spark Windows companion: ' + $InstallRoot)
Write-Output 'Use Prompt Spark - Codex after closing Codex normally. Existing API configuration is reused and was not modified.'
