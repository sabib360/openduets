#Requires -Version 5.1
<#
.SYNOPSIS
  Build the OpenDuets Ubuntu .AppImage and .deb inside WSL2 and drop them in release/.

.DESCRIPTION
  Syncs a clean copy of the checkout into the WSL distro (excluding node_modules,
  release and every generated build tree), installs the pinned Node/pnpm and the
  packaging tools there, runs `pnpm package:linux`, audits the packaged payload,
  then copies the installers and latest-linux.yml back to Windows.

  Requires a WSL2 distro running Ubuntu 24.04 (x64) and passwordless sudo inside
  it. Network access is needed on the first run for Node, pnpm and the pinned
  CUA/whisper/browser payloads.

.PARAMETER Distro
  WSL distro name (default: Ubuntu).

.PARAMETER BuildRoot
  Build directory inside the distro (default: ~/openduets-build).

.PARAMETER Destination
  Windows folder for the finished installers (default: <repo>\release).

.PARAMETER SkipPrerequisites
  Do not let the Linux script install apt packages (Node and pnpm are still
  provisioned when missing).

.PARAMETER SkipSync
  Reuse the existing build directory instead of syncing the checkout into it.

.PARAMETER DryRun
  Print the exact WSL command without building. Works even when the distro
  cannot start, in which case the paths are shown untranslated.

.EXAMPLE
  pwsh -File scripts/build-linux-wsl.ps1

.EXAMPLE
  pwsh -File scripts/build-linux-wsl.ps1 -DryRun
#>
[CmdletBinding()]
param(
  [string]$Distro = "Ubuntu",
  [string]$BuildRoot = "~/openduets-build",
  [string]$Destination,
  [switch]$SkipPrerequisites,
  [switch]$SkipSync,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$repo = Split-Path -Parent $PSScriptRoot
if (-not $Destination) { $Destination = Join-Path $repo "release" }

if (-not (Get-Command wsl.exe -ErrorAction SilentlyContinue)) {
  throw "wsl.exe is not on PATH. Install WSL2 with 'wsl --install -d Ubuntu-24.04', reboot, then rerun."
}

$probe = & wsl.exe -d $Distro -- bash -lc "uname -s -m" 2>&1
$wslReady = $LASTEXITCODE -eq 0
if (-not $wslReady) {
  if (-not $DryRun) {
    throw "WSL distro '$Distro' cannot start. Check 'wsl.exe -l -v' and 'wsl.exe --status'; recreate it with 'wsl --install -d Ubuntu-24.04' if its disk is missing.`n$probe"
  }
  Write-Warning "WSL distro '$Distro' cannot start, so only the command line below can be dry-run verified:`n$probe"
}

function ConvertTo-WslPath {
  param([Parameter(Mandatory = $true)][string]$Path)
  if (-not $wslReady) { return $Path }
  # wsl.exe drops backslashes from its arguments, so hand wslpath a forward-slash path.
  $normalized = $Path -replace "\\", "/"
  $raw = & wsl.exe -d $Distro -- wslpath -a $normalized 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "wslpath could not translate '$Path': $raw"
  }
  # wsl.exe writes UTF-16; drop the interleaved NUL bytes before trimming.
  return (($raw -join "") -replace "`0", "").Trim()
}

New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$sourcePath = (Resolve-Path $repo).Path
$destinationPath = (Resolve-Path $Destination).Path
$sourceWsl = ConvertTo-WslPath $sourcePath
$destinationWsl = ConvertTo-WslPath $destinationPath
$builder = "$sourceWsl/scripts/build-linux-wsl.sh"

$linuxArgs = @(
  "--source", $sourceWsl,
  "--build-root", $BuildRoot,
  "--dest", $destinationWsl
)
if ($SkipPrerequisites) { $linuxArgs += "--skip-apt" }
if ($SkipSync) { $linuxArgs += "--skip-sync" }

Write-Host "OpenDuets Linux packaging"
Write-Host "  distro:      $Distro"
Write-Host "  source:      $sourcePath -> $sourceWsl"
Write-Host "  build root:  $BuildRoot"
Write-Host "  installers:  $destinationPath <- $destinationWsl"

if ($DryRun) {
  $rendered = $linuxArgs | ForEach-Object {
    if ($_ -match "\s") { "'$_'" } else { $_ }
  }
  Write-Host ""
  Write-Host "Dry run. This is the command that would run:"
  Write-Host "  wsl.exe -d $Distro -- bash $builder $($rendered -join ' ')"
  exit 0
}

& wsl.exe -d $Distro -- bash $builder @linuxArgs
if ($LASTEXITCODE -ne 0) {
  throw "Linux packaging failed inside WSL (exit $LASTEXITCODE). Re-run with -SkipSync to reuse the existing build directory."
}

Write-Host ""
Write-Host "Installers copied to ${destinationPath}:"
Get-ChildItem -Path $destinationPath -File |
  Where-Object { $_.Name -match '^(OpenDuets.*|latest-linux\.yml|SHA256SUMS-ubuntu-x64\.txt)$' } |
  Sort-Object Name |
  Format-Table Name, Length, LastWriteTime -AutoSize
