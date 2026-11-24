# Run the ActivityMap checks on Windows when GitHub Actions runners are unavailable.
# From the repository root:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify_windows.ps1
# Faster Chats-only preflight (no Python/backend/database):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify_windows.ps1 -MobileOnly -SkipInstall
# For the v245 feature branch, -CheckRender REQUIRES the current quick-heart and
# legacy reaction routes. Never report success against an older staging backend.
# Requires Node.js 22 + npm. Full mode also requires Python 3.12/3.13.
# First npm ci / pip install needs network access; -SkipInstall uses current dependencies.
param([switch]$SkipInstall, [switch]$CheckSupabase, [switch]$CheckRender, [switch]$MobileOnly, [switch]$RequireQuickHeartV245, [switch]$RequireChatBranchV271, [switch]$CheckExpoBundle)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Split-Path -Parent $PSScriptRoot
$chatFeatureBranch192 = 'feat/telegram-inspired-chat-v178-20261122'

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
    # v271: reproduce the actual Draft chat PR locally, never a successful
    # but unrelated organizer/main checkout. No fetch, reset, or branch switch.
    if ($RequireChatBranchV271) {
        if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
            throw 'Git is required for -RequireChatBranchV271.'
        }
        $currentBranch271 = (& git -C $root branch --show-current) -join ''
        if ($LASTEXITCODE -ne 0 -or $currentBranch271.Trim() -ne $chatFeatureBranch192) {
            throw "WRONG CHAT BRANCH: expected $chatFeatureBranch192; found '$currentBranch271'. No files changed. Fetch and switch to the Draft PR feature branch safely before running chat acceptance."
        }
        $checkedCommit271 = (& git -C $root rev-parse --short=12 HEAD) -join ''
        if ($LASTEXITCODE -ne 0) { throw 'Cannot read local Git commit for chat milestone.' }
        Write-Host "ActivityMap chat milestone checkout: $currentBranch271 ($checkedCommit271)"
    }
    if ($MobileOnly -and ($CheckSupabase -or $CheckRender -or $RequireQuickHeartV245)) {
        throw "Live backend probes cannot run with -MobileOnly. Omit -MobileOnly for full verification."
    }
    if ($RequireQuickHeartV245 -and -not $CheckRender) {
        throw "-RequireQuickHeartV245 requires -CheckRender to verify the deployed backend."
    }
    $nodeVersion = (& node --version).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v22\.') {
        throw "Node.js 22 is required. Found: $nodeVersion"
    }
    if (-not $MobileOnly) {
        $python = Join-Path $root 'backend\.venv\Scripts\python.exe'
        if (-not (Test-Path $python)) {
            if ($SkipInstall) {
                throw "No backend virtual environment. Run without -SkipInstall once."
            }
            # Prefer the course baseline (3.12), but Python 3.13 is supported by
            # our dependency ranges. A launcher is not mandatory when python is on PATH.
            $launcherVersion = $null
            if (Get-Command py -ErrorAction SilentlyContinue) {
                foreach ($candidate in @('-3.12', '-3.13')) {
                    & py $candidate --version *> $null
                    if ($LASTEXITCODE -eq 0) { $launcherVersion = $candidate; break }
                }
            }
            if ($launcherVersion) {
                Invoke-Checked 'Create Python virtual environment' { & py $launcherVersion -m venv (Join-Path $root 'backend\.venv') }
            } elseif (Get-Command python -ErrorAction SilentlyContinue) {
                $versionText = (& python --version) -join ''
                if ($LASTEXITCODE -ne 0 -or $versionText -notmatch '^Python 3\.(12|13)\.') {
                    throw "Python 3.12 or 3.13 is required. Found: $versionText"
                }
                Invoke-Checked 'Create Python virtual environment' { & python -m venv (Join-Path $root 'backend\.venv') }
            } else {
                throw "Install Python 3.12 or 3.13 and ensure 'py' or 'python' is on PATH."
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

        if ($CheckSupabase) {
            Invoke-Checked 'Live Supabase staging Data API (read only)' {
                & $python (Join-Path $root 'scripts\check_supabase_connection.py')
            }
        }

        if ($CheckRender) {
            # The verify script is independent of the Expo launcher: inspect
            # the actual local branch here instead of assuming a launcher variable.
            if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
                throw "Git is required to verify the ActivityMap branch before checking Render."
            }
            $branch246 = & git -C $root branch --show-current
            if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace(($branch246 -join ''))) {
                throw "Cannot determine the local ActivityMap branch for the Render verification."
            }
            $branchName246 = ($branch246 -join '').Trim()
            # A healthy old API is NOT proof that the group quick-heart feature
            # is deployable. Keep legacy branch/main smoke behavior unchanged.
            $requireQuickHeart246 = $RequireQuickHeartV245 -or ($branchName246 -eq $chatFeatureBranch192)
            if ($requireQuickHeart246) {
                $backendMain246 = [System.IO.File]::ReadAllText((Join-Path $root 'backend\app\main.py'))
                $sql246 = Join-Path $root 'database\updates\20261123_group_quick_heart_add_only.sql'
                # Avoid nested method-call parens in the multi-line if condition.
                # A previous extra ')' made Windows PowerShell 5.1 reject the
                # entire script at parse time, including -MobileOnly mode.
                $hasQuickHeartSql246 = Test-Path $sql246
                $hasQuickHeartRpc246 = $backendMain246.Contains("rpc('ensure_message_heart'")
                $hasQuickHeartRoute246 = $backendMain246.Contains("/messages/reactions/quick-heart")
                if (-not $hasQuickHeartSql246 -or -not $hasQuickHeartRpc246 -or -not $hasQuickHeartRoute246) {
                    throw "STALE v245 BACKEND: missing add-only RPC/route/SQL in local checkout. Pull the feature branch before release verification."
                }
                Invoke-Checked 'Live Render v245 quick heart AND legacy toggle contract (GET only)' {
                    & $python (Join-Path $root 'scripts\check_deployed_api.py') --require-quick-heart-v245 --require-group-admin-v107
                }
            } else {
                Invoke-Checked 'Live Render FastAPI + Supabase readiness (read only)' {
                    & $python (Join-Path $root 'scripts\check_deployed_api.py')
                }
            }
        }

        Push-Location (Join-Path $root 'database')
        try {
            if (-not $SkipInstall) { Invoke-Checked 'Install database test dependencies' { & npm ci } }
            Invoke-Checked 'PostgreSQL / PGlite tests' { & npm test }
        } finally { Pop-Location }

    }
    Push-Location (Join-Path $root 'mobile')
    try {
        # This gate needs no node_modules: catch malformed .mjs before npm
        # install/typecheck and match the hosted Mobile checks workflow.
        Invoke-Checked 'Dependency-free syntax check for every mobile test' {
            & node (Join-Path $root 'scripts\check_mobile_test_syntax.cjs')
        }
        $sdkState = & node (Join-Path $root 'scripts\check_mobile_sdk.cjs') (Get-Location).Path
        if ($LASTEXITCODE -ne 0) { throw 'Expo SDK inspection failed' }
        # v289: a fresh worktree has no node_modules. Install the committed
        # lockfile in mobile-only mode; never regenerate or auto-upgrade it.
        if ($sdkState -eq 'UPGRADE') {
            if ($MobileOnly) {
                if ($SkipInstall) {
                    throw "Mobile-only verification will not mutate Expo SDK packages or the lockfile. Run without -SkipInstall to install the committed lockfile."
                }
                Invoke-Checked 'Validate committed lockfile before fresh mobile install' {
                    & node (Join-Path $root 'scripts\verify_mobile_lockfile_v120.cjs') --strict
                }
                Invoke-Checked 'Install locked Expo dependencies in fresh mobile checkout' {
                    & npm ci --no-audit --no-fund
                }
            } else {
                if ($SkipInstall) {
                    throw 'SDK 58 dependencies not installed yet. Run scripts\start_mobile_demo_windows.ps1 once to upgrade.'
                }
                Invoke-Checked 'Migrate Expo 58 package-lock and dependencies' { & npm install --no-audit --no-fund }
                Invoke-Checked 'Align Expo 58 native versions' { & npx expo install --fix --npm }
            }
        } elseif ($sdkState -eq 'READY') {
            if (-not $SkipInstall) {
                if ($MobileOnly) {
                    Invoke-Checked 'Validate committed lockfile before mobile reinstall' {
                        & node (Join-Path $root 'scripts\verify_mobile_lockfile_v120.cjs') --strict
                    }
                }
                Invoke-Checked 'Install Expo mobile dependencies' { & npm ci --no-audit --no-fund }
            }
        } else {
            throw "Unexpected Expo SDK inspection: $sdkState"
        }
        $verifiedSdk289 = & node (Join-Path $root 'scripts\check_mobile_sdk.cjs') (Get-Location).Path
        if ($LASTEXITCODE -ne 0 -or $verifiedSdk289 -ne 'READY') {
            throw 'Expo SDK remains incompatible after dependency preparation. No mobile PASS.'
        }
        Invoke-Checked 'Committed Expo lockfile integrity (strict)' {
            & node (Join-Path $root 'scripts\verify_mobile_lockfile_v120.cjs') --strict
        }
        Invoke-Checked 'Mobile TypeScript check' { & npm run typecheck }
        Invoke-Checked 'Mobile unit tests' { & npm test }
        Invoke-Checked 'Expo dependency validation' { & npx expo install --check }
        if ($CheckExpoBundle) {
            # Production Metro export verifies the JS/asset bundle, not native compilation
            # or an installed phone build. Never publish a QR for this verification.
            # Use an unpredictable dedicated temporary folder; do not write to mobile/dist
            # or delete an existing user's Expo export.
            $bundleOutput294 = Join-Path ([System.IO.Path]::GetTempPath()) (
                'activitymap-chat-metro-' + [System.Guid]::NewGuid().ToString('N'))
            try {
                Invoke-Checked 'Expo Android Metro export (no QR)' {
                    & npx --no-install expo export --platform android --output-dir $bundleOutput294
                }
                if (-not (Test-Path -LiteralPath $bundleOutput294 -PathType Container)) {
                    throw 'Metro export reported success without an output directory.'
                }
                $bundleFiles294 = @(Get-ChildItem -LiteralPath $bundleOutput294 -Recurse -File -ErrorAction Stop)
                if ($bundleFiles294.Count -eq 0) {
                    throw 'Metro export reported success without bundle or asset files.'
                }
                Write-Host "PASS: Metro produced $($bundleFiles294.Count) JS/asset output files (temporary, no QR)." -ForegroundColor Green
            } finally {
                if (Test-Path -LiteralPath $bundleOutput294) {
                    Remove-Item -LiteralPath $bundleOutput294 -Recurse -Force
                }
            }
        }
    } finally { Pop-Location }

    Write-Host ""
    if ($MobileOnly) {
        Write-Host 'PASS: local mobile lockfile, TypeScript, unit tests and Expo dependency alignment. Optional Android Metro export ran only with -CheckExpoBundle. Native iPhone acceptance and remote CI remain separate.' -ForegroundColor Green
    } else {
        Write-Host 'Checks passed. Live probes run only with -CheckSupabase/-CheckRender. Android and RFID need separate tests.' -ForegroundColor Green
    }
} finally {
    Pop-Location
}
