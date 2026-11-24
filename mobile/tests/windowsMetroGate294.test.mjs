import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=relative=>readFileSync(new URL(relative,import.meta.url),'utf8');
const script=read('../../scripts/verify_windows.ps1');
const docs=read('../../docs/CHAT_MILESTONE_ACCEPTANCE_V275.md');

test('v294 Metro export is explicit opt-in and does not change the default mobile gate',()=>{
 assert.ok(script.includes('[switch]$CheckExpoBundle'));
 assert.ok(script.includes('if ($CheckExpoBundle) {'));
 assert.ok(!script.includes('if (-not $CheckExpoBundle)'));
});
test('v294 successful no-QR Metro export is checked for output files',()=>{
 assert.ok(script.includes("Invoke-Checked 'Expo Android Metro export (no QR)'"));
 assert.ok(script.includes('npx --no-install expo export --platform android --output-dir $bundleOutput294'));
 assert.ok(script.includes('Test-Path -LiteralPath $bundleOutput294 -PathType Container'));
 assert.ok(script.includes('Get-ChildItem -LiteralPath $bundleOutput294 -Recurse -File'));
 assert.ok(script.includes('if ($bundleFiles294.Count -eq 0)'));
});
test('v294 temporary output has a unique path and cannot delete project dist or source',()=>{
 assert.ok(script.includes('[System.IO.Path]::GetTempPath()'));
 assert.ok(script.includes('[System.Guid]::NewGuid().ToString(\'N\')'));
 assert.ok(script.includes("Remove-Item -LiteralPath $bundleOutput294 -Recurse -Force"));
 assert.ok(script.includes('if (Test-Path -LiteralPath $bundleOutput294)'));
 assert.ok(!script.includes('Remove-Item -LiteralPath $root -Recurse'));
 assert.ok(!script.includes('Remove-Item -LiteralPath $mobile -Recurse'));
});
test('v294 full preflight still checks the actual feature branch and mobile dependencies',()=>{
 for(const required of [
  'if ($RequireChatBranchV271)',
  "Invoke-Checked 'Dependency-free syntax check for every mobile test'",
  "Invoke-Checked 'Committed Expo lockfile integrity (strict)'",
  "Invoke-Checked 'Mobile TypeScript check'",
  "Invoke-Checked 'Mobile unit tests'",
  "Invoke-Checked 'Expo dependency validation'",
 ])assert.ok(script.includes(required),required);
});
test('v294 release checklist distinguishes Metro JS bundle from actual phone acceptance',()=>{
 assert.ok(docs.includes('-CheckExpoBundle'));
 assert.ok(docs.includes('Android Metro export is **not** a native binary build or iPhone QA.'));
 assert.ok(docs.includes('**No QR is generated.**'));
 assert.ok(docs.includes('do not merge/deploy'));
 assert.ok(docs.includes('GitHub Actions Mobile'));
});
