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

    # An SDK upgrade changes package.json before a new lockfile can be
    # generated on the developer's Windows machine. In that case npm ci
    # would fail (stale lock) and -SkipInstall would retain SDK 57 in
    # node_modules. Detect both cases and migrate with npm install.
    $manifest = Get-Content 'package.json' -Raw | ConvertFrom-Json
    if ($manifest.dependencies.expo -notmatch '^~58\\.') {
        throw "Expected Expo SDK 58 in mobile/package.json; update the feature branch with git pull."
    }
    $lockMatches = $false
    if (Test-Path 'package-lock.json') {
        $lockData = Get-Content 'package-lock.json' -Raw | ConvertFrom-Json
        $lockRootProperty = $lockData.packages.PSObject.Properties['']
        if ($null -ne $lockRootProperty) {
            $locked = $lockRootProperty.Value.dependencies
            $lockMatches = (
                $locked.expo -eq $manifest.dependencies.expo -and
                $locked.react -eq $manifest.dependencies.react -and
                $locked.'react-native' -eq $manifest.dependencies.'react-native' -and
                $locked.'react-native-maps' -eq $manifest.dependencies.'react-native-maps'
            )
        }
    }
    $installedExpo = ''
    if (Test-Path 'node_modules/expo/package.json') {
        $installedExpo = (Get-Content 'node_modules/expo/package.json' -Raw | ConvertFrom-Json).version
    }
    $migrationNeeded = -not $lockMatches -or $installedExpo -notmatch '^58\\.'
    if ($migrationNeeded) {
        Write-Host 'Expo SDK 58 upgrade: synchronizing stale lockfile and dependencies...' -ForegroundColor Yellow
        Write-Host 'Even with -SkipInstall, this one-time migration is required to open the app in iPhone Expo Go.'
        & npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Expo 58 npm install failed' }
        & npx expo install --fix --npm
        if ($LASTEXITCODE -ne 0) { throw 'Expo 58 dependency alignment failed' }
    } elseif (-not $SkipInstall) {
        & npm ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
    } else {
        Write-Host "SDK $installedExpo is already installed with a synchronized lockfile."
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
