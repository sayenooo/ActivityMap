import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const chat=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');

test('v192 Windows demo allows main, legacy organizer and exact unmerged chats branch only',()=>{
  assert.ok(launcher.includes("$preferredBranch = 'main'"));
  assert.ok(launcher.includes("$expectedBranch = 'feat/mobile-organizer-workflow-20261116'"));
  assert.ok(launcher.includes("$chatFeatureBranch192 = 'feat/telegram-inspired-chat-v178-20261122'"));
  assert.ok(launcher.includes('$allowedBranches175 = @($preferredBranch, $expectedBranch, $chatFeatureBranch192)'));
  assert.ok(launcher.includes("$actualBranchName175 -notin $allowedBranches175"));
  assert.ok(launcher.includes('WRONG ACTIVITYMAP BRANCH'));
  assert.ok(!launcher.includes('& git switch'));
  assert.ok(!launcher.includes('& git reset'));
});

test('v192 feature branch validates real v191 chat and private gallery code',()=>{
  for(const required of [
    'photoLoadSession191.ts',
    'groupPhotoGrid189.ts',
    'photoAlbum188.ts',
    'MessageActionPopover180.tsx',
    'tests/photoLoadSession191.test.mjs',
  ])assert.ok(launcher.includes("'"+required+"'"),required);
  assert.ok(launcher.includes("import {photoLoadIsCurrent191} from './photoLoadSession191';"));
  assert.ok(launcher.includes('photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current)'));
  assert.ok(launcher.includes('groupPhotoGrid189(photoIds124,BASE_URL,activityId,authToken)'));
  assert.ok(launcher.includes('accessibilityLabel="Browse shared group photos"'));
  assert.ok(chat.includes('photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current)'));
  assert.ok(dm.includes('beginDirectReply'));
});

test('v192 feature branch refuses automatic Expo upgrade or picker install',()=>{
  assert.ok(launcher.includes('if ($actualBranchName175 -eq $chatFeatureBranch192) {\n            throw "Expo SDK 58'));
  assert.ok(launcher.includes('if ($actualBranchName175 -eq $chatFeatureBranch192 -or $SkipInstall)'));
  assert.ok(launcher.includes("npm ci --no-audit --no-fund"));
  assert.ok(launcher.includes('Do not auto-upgrade the unmerged feature branch.'));
  assert.ok(launcher.includes('this demo script will not silently change the feature branch dependencies.'));
});

test('v192 launcher retains all quality gates before showing a phone QR code',()=>{
  const sdk=launcher.indexOf("if ($migrationNeeded)");
  const ts=launcher.indexOf('& npm run typecheck');
  const unit=launcher.indexOf('& npm test');
  const expo=launcher.indexOf('& npx expo install --check');
  const start=launcher.indexOf('& npx expo start --clear --port $Port');
  assert.ok(sdk>=0&&sdk<ts&&ts<unit&&unit<expo&&expo<start);
  assert.ok(launcher.includes("node (Join-Path $root 'scripts\\check_mobile_sdk.cjs')"));
  assert.ok(launcher.includes("scripts\\demo_readiness_v114.cjs"));
  assert.ok(launcher.includes('mobile/.env')===false||!launcher.includes('Write-Host $envValue'));
});

test('v192 script does not hide or print any actual JWT or environment secret',()=>{
  assert.ok(launcher.includes('Keeping existing mobile/.env'));
  assert.ok(launcher.includes('Never output .env values.'));
  assert.ok(!launcher.includes('Write-Host $authToken'));
  assert.ok(!launcher.includes('Get-Content .env | Write-Host'));
});

test('v192 branch labels distinguish draft Chats from merged main release',()=>{
  assert.ok(launcher.includes('if ($actualBranchName175 -eq $preferredBranch -and'));
  assert.ok(launcher.includes('chatTitleMatch173'));
  assert.ok(launcher.includes("if ($actualBranchName175 -eq $expectedBranch)"));
  assert.ok(launcher.includes('Legacy ActivityMap organizer branch selected'));
  assert.ok(launcher.includes('if ($actualBranchName175 -eq $chatFeatureBranch192)'));
});
