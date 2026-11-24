import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const path=fileURLToPath(new URL('../../scripts/verify_windows.ps1',import.meta.url));
const source=readFileSync(path,'utf8');

test('v295 Render preflight retains all required presence checks without nested closing-paren bug',()=>{
 assert.ok(source.includes('$hasQuickHeartSql246 = Test-Path $sql246'));
 assert.ok(source.includes('$hasQuickHeartRpc246 = $backendMain246.Contains("rpc(\'ensure_message_heart\'")'));
 assert.ok(source.includes('$hasQuickHeartRoute246 = $backendMain246.Contains("/messages/reactions/quick-heart")'));
 assert.ok(source.includes('if (-not $hasQuickHeartSql246 -or -not $hasQuickHeartRpc246 -or -not $hasQuickHeartRoute246) {'));
 assert.ok(!source.includes('-not $backendMain246.Contains("rpc(\'ensure_message_heart\'")) -or'));
});

test('v295 Windows PowerShell 5.1 parses the whole verification script before any dependency check',{
 skip:process.platform!=='win32'?'Windows-only parser':false,
},()=>{
 // Using the built-in parser avoids executing the script or requiring npm,
 // Python, network, GitHub runners, a device or an Expo checkout.
 const quoted=path.replace(/'/g,"''");
 const command=[
  '$tokens=$null; $errorsFound=$null;',
  `[System.Management.Automation.Language.Parser]::ParseFile('${quoted}',[ref]$tokens,[ref]$errorsFound) | Out-Null;`,
  'if($errorsFound.Count -gt 0){',
  'foreach($item in $errorsFound){[Console]::Error.WriteLine($item.ToString())}',
  'exit 1',
  '}',
 ].join(' ');
 const encoded=Buffer.from(command,'utf16le').toString('base64');
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',encoded],{
  encoding:'utf8',timeout:30000,maxBuffer:2*1024*1024,
 });
 assert.ifError(result.error);
 assert.equal(result.status,0,result.stderr||result.stdout||'PowerShell AST parse failed');
});
