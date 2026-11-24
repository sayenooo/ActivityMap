import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {MAX_INBOX_PREVIEW262,compactInboxPreview262,inboxPreviewTone262}
 from '../chatInboxPreview262.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../chatInboxPreview262.ts');
const panel=read('../UnifiedChatsPanel.tsx');

test('v262 multiline server preview becomes one readable line',()=>{
 assert.equal(compactInboxPreview262('Hello\nAre you coming?\r\nYes'),
  'Hello Are you coming? Yes');
});
test('v262 whitespace is collapsed without changing real message source',()=>{
 const text='  Hey  \t\t team  \u00a0  meetup  ';
 assert.equal(compactInboxPreview262(text),'Hey team meetup');
 assert.equal(text.startsWith('  Hey'),true);
});
test('v262 directional override controls cannot impersonate surrounding label',()=>{
 assert.equal(compactInboxPreview262('abc\u202e123\u202c\u2067 hi\u2069'),
  'abc123 hi');
});
test('v262 hidden control bytes do not appear in the line',()=>{
 assert.equal(compactInboxPreview262('A\u0000B\u0007C\u009fD'),'A B C D');
});
test('v262 normal emoji, Korean, Kazakh and punctuation survive',()=>{
 const v='안녕 🙂 Сәлем! Let us meet.';
 assert.equal(compactInboxPreview262(v),v);
});
test('v262 long content is bounded with a single ellipsis',()=>{
 const text='x'.repeat(MAX_INBOX_PREVIEW262+30);
 assert.equal(compactInboxPreview262(text).length,MAX_INBOX_PREVIEW262);
 assert.ok(compactInboxPreview262(text).endsWith('…'));
});
test('v262 truncation does not split an emoji surrogate pair',()=>{
 const v='🫶'.repeat(MAX_INBOX_PREVIEW262+3);
 const result=compactInboxPreview262(v);
 assert.equal(Array.from(result).length,MAX_INBOX_PREVIEW262);
 assert.equal(result,('🫶'.repeat(MAX_INBOX_PREVIEW262-1))+'…');
});
test('v262 exact-limit source is not falsely marked truncated',()=>{
 const text='m'.repeat(MAX_INBOX_PREVIEW262);
 assert.equal(compactInboxPreview262(text),text);
});
test('v262 empty and malformed inputs yield empty, never fabricated Sent status',()=>{
 for(const value of ['',null,undefined,{},false,3,[]])
  assert.equal(compactInboxPreview262(value),'');
});
test('v262 preview status prioritizes private hiding even over Drafts and unread',()=>{
 assert.equal(inboxPreviewTone262(true,true,true,true),'hidden');
 assert.equal(inboxPreviewTone262(true,false,true,false),'hidden');
});
test('v262 Draft and Invitations use only source-backed presentation state',()=>{
 assert.equal(inboxPreviewTone262(false,true,true,true),'draft');
 assert.equal(inboxPreviewTone262(false,false,true,true),'invitation');
 assert.equal(inboxPreviewTone262(false,false,false,true),'unread');
 assert.equal(inboxPreviewTone262(false,false,false,false),'normal');
});
test('v262 Direct inbox keeps real server preview and private mode precedence',()=>{
 assert.ok(panel.includes("import {compactInboxPreview262,inboxPreviewTone262} from './chatInboxPreview262';"));
 assert.ok(panel.includes('compactInboxPreview262(row.preview)'));
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes("draftSet106.has(row.key)?'Draft · Continue writing'"));
 assert.ok(panel.includes('row.unreadInvitations>0'));
 assert.ok(panel.includes('previewTone262(row)===\'draft\'&&styles.draftPreview262'));
 assert.ok(panel.includes('previewTone262(row)===\'hidden\'&&styles.hiddenPreview262'));
 assert.ok(panel.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
});
test('v262 helper adds no network, delivery state, read receipts or message storage',()=>{
 for(const token of ['fetch(', 'api(', 'isOnline', 'delivered_at', 'read_at',
    'SecureStore','AsyncStorage','setTimeout(', 'console.log']){
  assert.ok(!helper.includes(token),token);
 }
});
test('v262 source and UI parse cleanly with TypeScript',()=>{
 for(const [file,code,kind] of [
  ['chatInboxPreview262.ts',helper,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
