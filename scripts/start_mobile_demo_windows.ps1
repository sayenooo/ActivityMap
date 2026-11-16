# Launch ActivityMap in Expo Go on Android or iPhone from Windows.
# Run from repository root:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\start_mobile_demo_windows.ps1
# Add -Tunnel when the phone and PC are not on the same local network.
param(
    [switch]$Tunnel,
    [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = Split-Path -Parent $PSScriptRoot
$mobile = Join-Path $root 'mobile'
if (-not (Test-Path (Join-Path $mobile 'package.json'))) {
    throw 'ActivityMap mobile/package.json is missing; run from the project checkout.'
}
# A missing executable normally causes a confusing PowerShell CommandNotFoundException.
# Catch it early and explain the environment prerequisite.
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js is not installed or not in PATH. Install Node.js 22 (winget install --id OpenJS.NodeJS.22 --exact), close ALL CMD/PowerShell windows, reopen one, and verify node -v and npm -v."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm is not in PATH. Repair/reinstall Node.js 22 with npm and open a new terminal."
}
$version = (& node --version).Trim()
if ($LASTEXITCODE -ne 0 -or $version -notmatch '^v22\.') {
    throw "Node.js 22 is required for this project. Found: $version. Install Node.js 22, then restart the terminal."
}

Push-Location $mobile
try {
    if (-not (Test-Path '.env')) {
        Copy-Item '.env.example' '.env'
        Write-Host 'Created mobile/.env from safe staging example.'
    } else {
        Write-Host 'Keeping existing mobile/.env. Check it points to the correct HTTPS API.'
    }

    if (-not $SkipInstall) {
        & npm ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
    } elseif (-not (Test-Path 'node_modules')) {
        throw 'node_modules missing: rerun without -SkipInstall.'
    }

    & npm run typecheck
    if ($LASTEXITCODE -ne 0) { throw 'Mobile TypeScript check failed' }
    & npm test
    if ($LASTEXITCODE -ne 0) { throw 'Mobile unit tests failed' }
    & npx expo install --check
    if ($LASTEXITCODE -ne 0) { throw 'Expo dependency validation failed' }

    Write-Host ''
    Write-Host 'Open Expo Go on Android or iPhone and scan the Expo QR code.' -ForegroundColor Green
    Write-Host 'This starts a dev preview; it does not build an APK or prove a full user flow.'
    if ($Tunnel) {
        & npx expo start --tunnel
    } else {
        & npx expo start
    }
    if ($LASTEXITCODE -ne 0) { throw 'Expo server exited with an error' }
}
finally {
    Pop-Location
}
