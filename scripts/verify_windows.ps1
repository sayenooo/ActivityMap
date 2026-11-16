# Run the ActivityMap checks on Windows when GitHub Actions runners are unavailable.
# From the repository root:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify_windows.ps1
# Requires Node.js 22, npm, Python 3.12, network access for first install.
param([switch]$SkipInstall)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Split-Path -Parent $PSScriptRoot

function Invoke-Checked([string]$label, [scriptblock]$command) {
    Write-Host ""
    Write-Host "=== $label ==="
    & $command
    if ($LASTEXITCODE -ne 0) {
        throw "$label failed with exit code $LASTEXITCODE"
    }
}

Push-Location $root
try {
    $nodeVersion = (& node --version).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v22\.') {
        throw "Node.js 22 is required. Found: $nodeVersion"
    }
    $python = Join-Path $root 'backend\.venv\Scripts\python.exe'
    if (-not (Test-Path $python)) {
        if ($SkipInstall) {
            throw "No backend virtual environment. Run without -SkipInstall once."
        }
        if (Get-Command py -ErrorAction SilentlyContinue) {
            Invoke-Checked 'Create Python 3.12 virtual environment' { & py -3.12 -m venv (Join-Path $root 'backend\.venv') }
        } else {
            throw "Python 3.12 launcher not found. Install Python 3.12 with the Windows py launcher."
        }
    }

    if (-not $SkipInstall) {
        Invoke-Checked 'Install backend dependencies' { & $python -m pip install -r (Join-Path $root 'backend\requirements-dev.txt') }
    }
    Push-Location (Join-Path $root 'backend')
    try { Invoke-Checked 'FastAPI pytest' { & $python -m pytest -q } }
    finally { Pop-Location }

    Invoke-Checked 'Offline staging and credential-safety tests' {
        & $python -m unittest discover -s scripts/tests -v
    }

    Push-Location (Join-Path $root 'database')
    try {
        if (-not $SkipInstall) { Invoke-Checked 'Install database test dependencies' { & npm ci } }
        Invoke-Checked 'PostgreSQL / PGlite tests' { & npm test }
    } finally { Pop-Location }

    Push-Location (Join-Path $root 'mobile')
    try {
        if (-not $SkipInstall) { Invoke-Checked 'Install Expo mobile dependencies' { & npm ci } }
        Invoke-Checked 'Mobile TypeScript check' { & npm run typecheck }
        Invoke-Checked 'Mobile unit tests' { & npm test }
        Invoke-Checked 'Expo dependency validation' { & npx expo install --check }
    } finally { Pop-Location }

    Write-Host ""
    Write-Host 'All local checks passed. Android, Supabase staging, and real RFID still require separate tests.' -ForegroundColor Green
} finally {
    Pop-Location
}
