import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const script=read('../../scripts/verify_windows.ps1');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');

test('v192 mobile-only quality gate is an explicit opt-in without backend prerequisites',()=>{
  assert.ok(script.includes('[switch]$MobileOnly'));
  assert.ok(script.includes('if (-not $MobileOnly) {'));
  assert.ok(script.includes("$python = Join-Path $root 'backend\\.venv\\Scripts\\python.exe'"));
  assert.ok(script.includes('if ($MobileOnly -and ($CheckSupabase -or $CheckRender))'));
  assert.ok(script.includes('No Python/backend/database'));
});

test('v192 strict mobile sequence checks lockfile before TypeScript and tests',()=>{
  const lock=script.indexOf("Committed Expo lockfile integrity (strict)");
  const tsc=script.indexOf("Mobile TypeScript check");
  const tests=script.indexOf("Mobile unit tests");
  const expo=script.indexOf("Expo dependency validation");
  assert.ok(lock>0&&tsc>lock&&tests>tsc&&expo>tests);
  assert.ok(script.includes("verify_mobile_lockfile_v120.cjs') --strict"));
  assert.ok(script.includes('& npm run typecheck'));
  assert.ok(script.includes('& npm test'));
  assert.ok(script.includes('& npx expo install --check'));
});

test('v192 quality checks cannot report PASS on failed subprocess exit codes',()=>{
  assert.ok(script.includes('function Invoke-Checked('));
  assert.ok(script.includes('if ($LASTEXITCODE -ne 0)'));
  assert.ok(script.includes('throw "$label failed with exit code $LASTEXITCODE"'));
  assert.ok(script.includes('if ($MobileOnly)'));
  assert.ok(script.includes('PASS: local mobile lockfile, TypeScript, unit tests'));
});

test('v192 mobile-only check refuses implicit lockfile and SDK mutation',()=>{
  assert.ok(script.includes("if ($sdkState -eq 'UPGRADE')"));
  assert.ok(script.includes('if ($MobileOnly) {'));
  assert.ok(script.includes('Mobile-only verification will not mutate Expo SDK'));
  assert.ok(script.includes("if (-not $SkipInstall)"));
  assert.ok(script.includes('npm ci --no-audit --no-fund'));
  assert.ok(launcher.includes('Do not auto-upgrade the unmerged feature branch.'));
});

test('v192 optional server and database checks are still available in full mode',()=>{
  assert.ok(script.includes('FastAPI pytest'));
  assert.ok(script.includes('Offline staging and credential-safety tests'));
  assert.ok(script.includes('PostgreSQL / PGlite tests'));
  assert.ok(script.includes('if ($CheckSupabase)'));
  assert.ok(script.includes('if ($CheckRender)'));
  assert.ok(script.includes("nodeVersion -notmatch '^v22\\.'"));
});

test('v192 validation is local unless read-only remote probes are explicitly selected',()=>{
  assert.ok(script.includes("Live Supabase staging Data API (read only)"));
  assert.ok(script.includes("Live Render FastAPI + Supabase readiness (read only)"));
  assert.ok(script.includes("Native iPhone acceptance and remote CI remain separate."));
  assert.ok(!script.includes('git push'));
  assert.ok(!script.includes('git reset --hard'));
});
