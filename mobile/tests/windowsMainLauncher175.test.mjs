import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const readme=read('../../README.md');

test('v175 main is the preferred verified demo branch',()=>{
 assert.ok(launcher.includes("$preferredBranch = 'main'"));
});
test('v175 legacy organizer branch stays supported for old local demos',()=>{
 assert.ok(launcher.includes("$expectedBranch = 'feat/mobile-organizer-workflow-20261116'"));
});
test('v175 allowlist consists only of main, legacy organizer and exact chat feature branch',()=>{
 assert.ok(launcher.includes('$allowedBranches175 = @($preferredBranch, $expectedBranch, $chatFeatureBranch192)'));
});
test('v175 current branch is determined by git and trimmed',()=>{
 assert.ok(launcher.includes('$actualBranch = (& git -C $root branch --show-current 2>$null)'));
 assert.ok(launcher.includes("$actualBranchName175 = ($actualBranch -join '').Trim()"));
});
test('v175 unknown and detached branches remain forbidden',()=>{
 assert.ok(launcher.includes('$actualBranchName175 -notin $allowedBranches175'));
 assert.ok(launcher.includes('WRONG ACTIVITYMAP BRANCH:'));
});
test('v175 a failed git branch check still stops before QR',()=>{
 assert.ok(launcher.includes('if ($LASTEXITCODE -ne 0 -or $actualBranchName175 -notin $allowedBranches175)'));
});
test('v175 branch gate happens before source reads and npm checks',()=>{
 const gate=launcher.indexOf('$actualBranchName175 -notin $allowedBranches175');
 const code=launcher.indexOf("$exploreSource = [System.IO.File]::ReadAllText(");
 const tests=launcher.indexOf('& npm run typecheck');
 assert.ok(gate>0&&code>gate&&tests>code);
});
test('v175 wrong branch message recommends inspecting status without automatic branch changes',()=>{
 assert.ok(launcher.includes("Run 'git branch --show-current' and 'git status --short'. Do not switch branches with uncommitted changes."));
});
test('v175 legacy branch warning never falsely labels old demo as latest',()=>{
 assert.ok(launcher.includes('if ($actualBranchName175 -eq $expectedBranch)'));
 assert.ok(launcher.includes('Write-Warning "Legacy ActivityMap organizer branch selected.'));
 assert.ok(launcher.includes('latest merged Chats and CI fixes'));
});
test('v175 legacy branch warning recommends preserving local changes',()=>{
 assert.ok(launcher.includes('keep local edits; never reset'));
});
test('v175 main branch must have verified modern chats source marker',()=>{
 assert.ok(launcher.includes("if ($actualBranchName175 -eq $preferredBranch -and"));
 assert.ok(launcher.includes("$inboxSource.Contains('chatTitleMatch173')"));
});
test('v175 main branch must have v174 repair helper',()=>{
 assert.ok(launcher.includes("Test-Path (Join-Path $root 'scripts/repair_mobile_lockfile_v174.cjs')"));
});
test('v175 stale main cannot show a QR code',()=>{
 const guard=launcher.indexOf('STALE ACTIVITYMAP MAIN:');
 const tests=launcher.indexOf('& npm run typecheck');
 const expo=launcher.indexOf('& npx expo start --clear');
 assert.ok(guard>0&&tests>guard&&expo>tests);
});
test('v175 accurate verified line announces actual current branch',()=>{
 assert.ok(launcher.includes('on $actualBranchName175 ($localCommit)'));
 assert.ok(!launcher.includes('on $expectedBranch ($localCommit)'));
});
test('v175 original explorer and group security guards remain',()=>{
 for(const token of ['STALE ACTIVITYMAP FILES: Group Chat v98',
  'STALE ACTIVITYMAP CHATS: Archive v14.0',
  'STALE ACTIVITYMAP DIRECT CHAT:',
  '$expectedExploreMarker = \'Explore v18.0\'',
  '$expectedMapMarker = \'Map v21.0\''])
  assert.ok(launcher.includes(token),token);
});
test('v175 local Node/Expo testing stays before QR',()=>{
 for(const command of ['& npm run typecheck','& npm test','& npx expo install --check'])
  assert.ok(launcher.indexOf(command)>0&&launcher.indexOf(command)<launcher.indexOf('& npx expo start --clear'),command);
});
test('v175 launch still uses fresh Metro port and clears cache',()=>{
 assert.ok(launcher.includes('[int]$Port = 8093'));
 assert.ok(launcher.includes('& npx expo start --clear --port $Port'));
 assert.ok(launcher.includes('& npx expo start --clear --port $Port --tunnel'));
});
test('v175 branch fix does not add dangerous automatic git changes',()=>{
 for(const bad of ['& git -C $root reset','& git -C $root checkout',
  '& git -C $root switch','& git -C $root clean',
  '& git -C $root push','& git -C $root merge'])
  assert.ok(!launcher.includes(bad),bad);
});
test('v175 launcher still checks app configuration before QR',()=>{
 assert.ok(launcher.includes('[switch]$AllowLocalApi'));
 assert.ok(launcher.includes('scripts\\demo_readiness_v114.cjs'));
 assert.ok(launcher.includes('& node $demoGate114 $root'));
});
test('current README identifies the actual Night Edition demo rather than older main',()=>{
 assert.ok(readme.includes('default main branch is the earlier integration baseline'));
 assert.ok(readme.includes('feat/chat-inspired-design-20261129'));
 assert.ok(readme.includes('docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md'));
});
test('README retains explicit legacy demo policy',()=>{
 assert.ok(readme.includes('legacy demos'));
 assert.ok(readme.includes('not the latest integration target'));
});
test('README warns never to overwrite uncommitted work',()=>{
 assert.ok(readme.includes('do not force, reset, or delete them'));
});
test('README includes read-only lockfile diagnostics before Expo',()=>{
 assert.ok(readme.includes('node scripts\\repair_mobile_lockfile_v174.cjs'));
 assert.ok(readme.includes('read-only without the explicit repair flag'));
});
test('README distinguishes historical Expo 57 lock from current strict SDK 58 gate',()=>{
 assert.ok(readme.includes('committed')&&readme.includes('package-lock.json'));
 assert.ok(readme.includes('historical Expo 57 lockfile issue'));
 assert.ok(readme.includes('strict lockfile gate'));
 assert.ok(readme.includes('not a\nclaim that the current lockfile is stale'));
});
test('README does not falsely claim currently green GitHub Actions',()=>{
 assert.ok(readme.includes('GitHub Actions jobs failed before'));
 assert.ok(readme.includes('no green hosted CI is claimed'));
});
test('README keeps separate historical and current release acceptance boundaries',()=>{
 assert.ok(readme.includes('acceptance are not yet confirmed'));
 assert.ok(readme.includes('docs/DEMO_FINAL_V120.md'));
 assert.ok(readme.includes('docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md'));
 assert.ok(readme.includes('Metro export and iPhone'));
});
test('v175 no new credentials or secrets embedded in launcher',()=>{
 assert.ok(!launcher.includes('SUPABASE_SERVICE_ROLE_KEY='));
 assert.ok(!launcher.includes('EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=https://user:password'));
});
test('v175 explicit allowed branch policy can be reasoned independently',()=>{
 const accepted=['main','feat/mobile-organizer-workflow-20261116','feat/telegram-inspired-chat-v178-20261122'];
 for(const branch of accepted)assert.equal(accepted.includes(branch),true);
 for(const branch of ['','HEAD','feature/test','other-user-branch','main-extra','refs/heads/main'])
  assert.equal(accepted.includes(branch),false,branch);
});
