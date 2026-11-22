import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directVisibleIndex156} from '../privateVirtualJump156.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const screen=read('../DirectChatPanel.tsx');
const row=(id,deleted_at=null)=>({id,deleted_at});
const rows=Array.from({length:100},(_,i)=>row('real-'+i));
const validOriginal=(items,id)=>directVisibleIndex156(items,id)>=0;
const start=screen.indexOf('    {!editingMessage&&!!replyTo&&<View style={styles.replyComposer}>');
const end=screen.indexOf('    <View style={styles.composer}>',start);
const bar=screen.slice(start,end);
const preview=bar.slice(0,bar.indexOf('accessibilityLabel="Cancel private reply"'));

test('v163 first verified original can be revisited',()=>assert.ok(validOriginal(rows,'real-0')));
test('v163 last verified original can be revisited',()=>assert.ok(validOriginal(rows,'real-99')));
test('v163 unknown original cannot produce a phantom scroll',()=>assert.equal(validOriginal(rows,'absent'),false));
test('v163 deleted original has no navigation target',()=>assert.equal(validOriginal([row('x','date')],'x'),false));
test('v163 local optimistic original has no navigation target',()=>assert.equal(validOriginal([row('local-direct-1')],'local-direct-1'),false));
test('v163 invalid IDs are never accepted',()=>{
 for(const id of [undefined,null,'',{},123,false,'a'.repeat(129)])
  assert.equal(validOriginal(rows,id),false,String(id));
});
test('v163 overlarge history fails closed',()=>{
 assert.equal(validOriginal(Array.from({length:201},(_,i)=>row('m'+i)),'m200'),false);
});
test('v163 a deleted original stops being navigable',()=>{
 assert.ok(validOriginal([row('x')],'x'));
 assert.equal(validOriginal([row('x','date')],'x'),false);
});
test('v163 first undeleted duplicate can be safely found',()=>{
 assert.equal(directVisibleIndex156([row('x','date'),row('x')],'x'),1);
});
test('v163 preview state memoizes loaded-message validation',()=>{
 assert.ok(screen.includes('const replyPreviewTarget163=useMemo(()=>'));
 assert.ok(screen.includes('replyTo&&directVisibleIndex156(messages,replyTo.id)>=0?replyTo.id:null'));
 assert.ok(screen.includes('[messages,replyTo?.id]'));
});
test('v163 preview is an independent accessible button',()=>{
 assert.ok(start>=0&&end>start);
 assert.ok(bar.includes('<Pressable accessibilityRole="button"'));
 assert.ok(bar.includes('accessibilityLabel="Jump to original private reply message"'));
 assert.ok(bar.includes('Shows the original loaded message without sending your reply'));
});
test('v163 missing original disables the preview',()=>{
 assert.ok(bar.includes('accessibilityState={{disabled:!replyPreviewTarget163}}'));
 assert.ok(bar.includes('disabled={!replyPreviewTarget163}'));
 assert.ok(bar.includes('replyComposerUnavailable163'));
});
test('v163 tap-time original verification prevents stale jumps',()=>{
 assert.ok(preview.includes('directVisibleIndex156(messages,replyPreviewTarget163)<0)return;'));
});
test('v163 account/peer/token change blocks old navigation',()=>{
 assert.ok(preview.includes('committedHistory159.current.scope!==directScope156'));
 assert.ok(screen.includes("const directScope156=userId+'|'+peerId+'|'+token;"));
});
test('v163 tap highlights and jumps only to the verified message',()=>{
 assert.ok(preview.includes('setReplyHighlight127(replyPreviewTarget163);'));
 assert.ok(preview.includes('scrollToPrivateReply127(replyPreviewTarget163);'));
});
test('v163 Reply preview preserves the draft and never sends',()=>{
 assert.ok(preview.includes('Reply to {replyTo.sender_id===userId?'));
 for(const unsafe of ['setReplyTo(null)','void send()','api(', 'setDraft(', 'setMessages('])
  assert.ok(!preview.includes(unsafe),unsafe);
});
test('v163 removed originals show unavailable instead of stale body',()=>{
 assert.ok(preview.includes("!replyPreviewTarget163?'Original message unavailable · Cancel Reply to send':"));
 assert.ok(preview.includes("messageById.get(replyTo.id)?.content??'Original message unavailable'"));
});
test('v163 Cancel Reply remains independent',()=>{
 assert.ok(bar.includes('accessibilityLabel="Cancel private reply"'));
 assert.ok(bar.includes('onPress={()=>setReplyTo(null)}'));
});
test('v163 both new targets are at least 44 points',()=>{
 assert.ok(screen.includes('replyComposerText:{flex:1,minHeight:44'));
 assert.ok(screen.includes('replyCancel:{minWidth:44,minHeight:44'));
});
test('v163 existing Reply bar visual hierarchy remains',()=>{
 for(const key of ['styles.replyComposer','styles.replyComposerText','styles.replyComposerTitle',
  'styles.replyComposerBody','styles.replyCancel','styles.replyCancelText'])
  assert.ok(bar.includes(key),key);
});
test('v163 tap reuses verified virtual Reply navigation',()=>{
 assert.ok(screen.includes('function scrollToPrivateReply127(messageId:string){'));
 assert.ok(screen.includes('jumpToVerifiedDirect156(messageId,0.3);'));
 assert.ok(screen.includes('const index=directVisibleIndex156(messages,messageId);'));
});
test('v163 tapping the preview never does network or persistent writes',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setInterval('])
  assert.ok(!preview.includes(forbidden),forbidden);
});
test('v163 tapping the preview cannot delete, mutate or send',()=>{
 for(const forbidden of ['DELETE','POST','PATCH','Alert.alert','setSelectedMessage('])
  assert.ok(!preview.includes(forbidden),forbidden);
});
test('v164 Reply JSX conditional closes before the message composer',()=>{
 // The v163 malformed `</View>` passed standalone assertions but made
 // TypeScript emit TS2657 + TS1005 before Expo could start.
 assert.ok(start>=0&&end>start);
 assert.ok(bar.trimEnd().endsWith('</View>}'));
 assert.ok(screen.slice(end).startsWith('    <View style={styles.composer}>'));
});
test('v163 JSX source parses without syntax diagnostics',()=>{
 const parsed=ts.createSourceFile('DirectChatPanel.tsx',screen,
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
