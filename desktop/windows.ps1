$ErrorActionPreference = 'Stop'

function Get-SparkNode {
    $preferred = 'E:\CodexTools\Apps\NodeJS\current\node.exe'
    if (Test-Path -LiteralPath $preferred) { return $preferred }
    $native = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($native) { return $native.Source }
    throw 'Node.js 22 or later is required. No runtime was installed automatically.'
}

function Get-SparkRuntimeRoot([string]$NodePath) {
    $output = & $NodePath (Join-Path $PSScriptRoot 'paths.mjs')
    if ($LASTEXITCODE -ne 0 -or -not $output) { throw 'Unable to resolve Prompt Spark data directory.' }
    return [IO.Path]::GetFullPath([string]$output)
}

function Get-SparkCodex {
    $package = Get-AppxPackage -Name 'OpenAI.Codex' -ErrorAction SilentlyContinue | Sort-Object Version -Descending | Select-Object -First 1
    if ($package) {
        $manifest = Get-AppxPackageManifest -Package $package.PackageFullName
        $application = @($manifest.Package.Applications.Application) | Where-Object { $_.Executable -match '(ChatGPT|Codex)\.exe$' } | Select-Object -First 1
        if ($application) {
            $binary = Join-Path $package.InstallLocation $application.Executable
            if (Test-Path -LiteralPath $binary) { return [pscustomobject]@{ Binary = $binary; AppId = ($package.PackageFamilyName + '!' + $application.Id) } }
        }
    }
    foreach ($candidate in @((Join-Path $env:LOCALAPPDATA 'Programs\Codex\Codex.exe'), (Join-Path $env:LOCALAPPDATA 'Programs\Codex\ChatGPT.exe'))) {
        if (Test-Path -LiteralPath $candidate) { return [pscustomobject]@{ Binary = $candidate; AppId = $null } }
    }
    throw 'Codex desktop app was not found. This launcher does not use the CLI as a desktop app.'
}

function Get-SparkMainProcesses([string]$Binary) {
    return @(Get-CimInstance Win32_Process | Where-Object {
        $_.ExecutablePath -eq $Binary -and $_.CommandLine -notmatch '(?:^|\s)--type='
    })
}

function Get-SparkDebugConnection($Processes) {
    foreach ($process in $Processes) {
        $match = [regex]::Match($process.CommandLine, '--remote-debugging-port(?:=|\s+)(\d+)')
        if (-not $match.Success) { continue }
        $port = [int]$match.Groups[1].Value
        if ($port -lt 1024 -or $port -gt 65535) { continue }
        $listeners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
        if (-not $listeners.Count) { continue }
        if (@($listeners | Where-Object { $_.OwningProcess -ne $process.ProcessId -or $_.LocalAddress -notin @('127.0.0.1','::1') }).Count) { throw 'The debugging port is not bound exclusively to the expected local Codex process. Close Codex normally and retry.' }
        return [pscustomobject]@{ Port = $port; ProcessId = [int]$process.ProcessId }
    }
    return $null
}

function Start-SparkPackagedApp($Codex, [int]$Port) {
    $arguments = '--remote-debugging-address=127.0.0.1 --remote-debugging-port=' + $Port
    if ($Codex.AppId) {
        if (-not ('PromptSpark.Windows.Activation' -as [type])) {
            Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace PromptSpark.Windows {
  [ComImport, Guid("2e941141-7f97-4756-ba1d-9decde894a3d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IActivationManager {
    [PreserveSig] int ActivateApplication([MarshalAs(UnmanagedType.LPWStr)] string id, [MarshalAs(UnmanagedType.LPWStr)] string args, uint options, out uint pid);
    [PreserveSig] int ActivateForFile(IntPtr items, string verb, out uint pid);
    [PreserveSig] int ActivateForProtocol(IntPtr items, out uint pid);
  }
  public static class Activation {
    public static uint Start(string id, string args) {
      var instance = Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C")));
      try { uint pid; int hr = ((IActivationManager)instance).ActivateApplication(id,args,0,out pid); Marshal.ThrowExceptionForHR(hr); return pid; }
      finally { Marshal.FinalReleaseComObject(instance); }
    }
  }
}
'@
        }
        return [int][PromptSpark.Windows.Activation]::Start($Codex.AppId, $arguments)
    }
    # Codex is the interactive app the user asked to open; only the helper stays hidden.
    $started = Start-Process -FilePath $Codex.Binary -ArgumentList $arguments -PassThru
    return $started.Id
}

function Test-SparkCompanion($State, [string]$CompanionPath) {
    if (-not $State -or -not $State.pid) { return $false }
    $process = Get-CimInstance Win32_Process -Filter ('ProcessId=' + [int]$State.pid) -ErrorAction SilentlyContinue
    return $process -and $process.Name -eq 'node.exe' -and $process.CommandLine.Contains($CompanionPath)
}

function Read-SparkState([string]$RuntimeRoot) {
    $file = Join-Path $RuntimeRoot 'state.json'
    if (Test-Path -LiteralPath $file) { try { return Get-Content -LiteralPath $file -Raw | ConvertFrom-Json } catch {} }
    return $null
}

function Show-SparkMessage([string]$Message, [bool]$NoDialog) {
    if ($NoDialog) { Write-Output $Message; return }
    Add-Type -AssemblyName PresentationFramework
    [void][System.Windows.MessageBox]::Show($Message, 'Prompt Spark', 'OK', 'Information')
}
