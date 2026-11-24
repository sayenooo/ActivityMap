import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const inbox=read('../UnifiedChatsPanel.tsx');
const group=read('../ChatScreen.tsx');

test('v196 feature branch uses authenticated inbox + current group UI, not the removed release text',()=>{
  assert.ok(launcher.includes("if ($actualBranchName175 -eq $chatFeatureBranch192) {"));
  for(const marker of [
    'style={styles.title}>Messages</Text>',
    'directQuickPeople193(rows,archivedSet)',
    'groupOptionsOpen195&&(onLoadMembers||!!activityId)',
    "ownBubble:{backgroundColor:'#5754D9'",
  ]){
    assert.ok(inbox.includes(marker)||group.includes(marker),marker);
    assert.ok(launcher.includes(marker),marker);
  }
  assert.ok(!inbox.includes('v15.0'),'old marker was not in the feature inbox');
  assert.ok(launcher.includes('STALE ACTIVITYMAP DIRECT PREVIEW'));
});

test('v196 main and organizer branches still use the original inbox gate',()=>{
  assert.ok(launcher.includes("} elseif (-not $inboxSource.Contains($expectedInboxMarker)) {"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP CHATS: Archive v14.0 is missing.'));
  assert.ok(launcher.includes("$preferredBranch = 'main'"));
  assert.ok(launcher.includes("$expectedBranch = 'feat/mobile-organizer-workflow-20261116'"));
});

test('v196 early fail guards, SDK checks and green tests still precede QR',()=>{
  const branch=launcher.indexOf('$actualBranchName175 -notin $allowedBranches175');
  const direct=launcher.indexOf('STALE ACTIVITYMAP DIRECT PREVIEW');
  const sdk=launcher.indexOf("if ($migrationNeeded)");
  const typecheck=launcher.indexOf('& npm run typecheck');
  const testRun=launcher.indexOf('& npm test');
  const qr=launcher.indexOf('& npx expo start --clear --port $Port');
  assert.ok(branch>0&&direct>branch&&sdk>direct&&typecheck>sdk&&testRun>typecheck&&qr>testRun);
  assert.ok(!launcher.includes('& git reset --hard'));
  assert.ok(!launcher.includes('& git switch'));
});

test('v196 group and inbox are syntactically valid TSX',()=>{
  for(const [name,source] of [['ChatScreen.tsx',group],['UnifiedChatsPanel.tsx',inbox]]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
