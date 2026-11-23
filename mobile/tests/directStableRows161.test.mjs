import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const source=read('../DirectChatPanel.tsx');
const begin=source.indexOf('const renderDirectMessage161=React.useCallback(');
const end=source.indexOf('  return <KeyboardAvoidingView',begin);
const renderer=source.slice(begin,end);
const flat=source.slice(source.indexOf('<FlatList<DirectMessage> ref={scroll}'),
  source.indexOf('ListFooterComponent={<'));
const depsStart=renderer.lastIndexOf('    [');
const depsEnd=renderer.indexOf('    ],',depsStart);
const deps=depsStart<0||depsEnd<0?[]:renderer.slice(depsStart+5,depsEnd).split(',')
  .map(value=>value.trim()).filter(Boolean);
const has=(text,fragment)=>assert.ok(text.includes(fragment),fragment);

test('v161 memoized row renderer exists inside the DM component',()=>{
 assert.ok(begin>source.indexOf('export default function DirectChatPanel('));
 assert.ok(end>begin);
 has(renderer,'React.useCallback(');
});
test('v161 FlatList uses stable renderItem rather than an inline closure',()=>{
 has(flat,'renderItem={renderDirectMessage161}');
 assert.ok(!flat.includes('renderItem={({item:message,index})=>{'));
});
test('v161 rows stay server-authenticated rather than using optimistic outbox',()=>{
 has(flat,'data={messages} keyExtractor={message=>message.id}');
 has(source,'ListFooterComponent={<');
 has(source,'optimisticVisible131.map(message=>');
});
test('v161 handler scope includes current owner, friend, and token',()=>{
 has(source,"const directScope156=userId+'|'+peerId+'|'+token;");
 has(source,'scope:directScope156,reply:beginDirectReply,');
 has(source,'react:reactToDirectMessage,jumpReply:jumpToPrivateReply127,');
});
test('v161 module uses the current React function hook, not dynamic row hook calls',()=>{
 has(renderer,'const renderDirectMessage161=React.useCallback(');
 assert.equal(renderer.includes('useState('),false);
 assert.equal(renderer.includes('useEffect('),false);
});
test('v161 draft changes are not row renderer dependencies',()=>{
 for(const forbidden of ['draft','composerValue131','setDraft','latestDraft130',
  'hiddenSubmittedDraft131','pendingDirect131','pendingSequence131','inputFocused135',
  'failedPending130','newIncoming137','atBottom','sending','mutating'])
  assert.ok(!deps.includes(forbidden),forbidden);
});
test('v161 row data and presentation changes trigger fresh row rendering',()=>{
 for(const required of ['messageChrome132','bubblePositions134','userId',
  'messageById','currentMatch?.id','focusedInvitationId77',
  'replyHighlight127','reactionBusyId'])
  assert.ok(deps.includes(required),required);
});
test('v161 search and invitations invalidate row renderer when needed',()=>{
 for(const required of ['searchOpen','searchText','onFindActivity72',
  'onOpenActivity74','peer.display_name'])
  assert.ok(deps.includes(required),required);
});
test('v161 scrolling/account/permission scope still invalidates row renderer',()=>{
 for(const required of ['isForeground','stableReactionPress150','directScope156'])
  assert.ok(deps.includes(required),required);
});
test('v161 row callbacks are always looked up at tap time',()=>{
 has(renderer,'directRowActions161.current');
 has(source,'directRowActions161.current={');
});
test('v161 Reply swipe is scoped to currently authorized conversation',()=>{
 has(renderer,"if(gesture==='reply'){");
 has(renderer,'if(action?.scope===directScope156)action.reply(message);');
});
test('v161 quick heart uses current token-scoped reaction handler',()=>{
 has(renderer,"if(gesture==='heart'){");
 has(renderer,"if(action?.scope===directScope156)void action.react(message,'❤️');");
});
test('v161 swipe still ignores diagonal/vertical gestures using v128 guard',()=>{
 has(renderer,'messageSwipe128(dx,dy,!message.deleted_at,');
 has(renderer,'isForeground&&!reactionLock.current&&quickHeartAllowed128(message)');
});
test('v180 tapping a private bubble no longer triggers edit after typing',()=>{
 has(renderer,'onPress={()=>{');
 assert.ok(!renderer.includes('action.edit(message)'));
 has(source,'onPress={()=>beginDirectEdit(selectedMessage)}');
});
test('v161 other-person tap does not force edit or reveal message actions',()=>{
 has(renderer,'onPress={()=>{');
 has(renderer,'onLongPress={event=>{');
 has(renderer,'if(!message.deleted_at&&isForeground&&');
 has(renderer,'latestDirectScope167.current===directScope156');
});
test('v161 reply-to-quote routes through current scope checked handler',()=>{
 has(renderer,'action?.scope===directScope156)action.jumpReply(message.id);');
 has(renderer,'event.stopPropagation();');
 has(renderer,'disabled={!replyPlan127}');
});
test('v161 quote author and body remain backed by server message-by-ID map',()=>{
 has(renderer,'messageById.get(message.reply_to_id)');
 has(renderer,"'Original message deleted'");
});
test('v161 row still uses cached chrome, day chips and grouping metadata',()=>{
 has(renderer,'const rowChrome132=messageChrome132[index];');
 has(renderer,'const bubblePosition134=bubblePositions134[index];');
 has(renderer,'day121!==previousDay121');
 has(renderer,'bubblePosition134?.joinedBefore');
});
test('v161 render stays bounded by verified FlatList virtualization settings',()=>{
 for(const flag of ['initialNumToRender={16}','maxToRenderPerBatch={12}',
  'windowSize={7}','removeClippedSubviews={Platform.OS'])
  has(flat,flag);
});
test('v161 original per-message text content remains memoized',()=>{
 has(source,'const DirectMessageBody148=React.memo(');
 has(renderer,'<DirectMessageBody148');
 has(renderer,'content={message.content} mine={mine}');
});
test('v161 message timestamp retains independent read/edit/delete flags',()=>{
 has(renderer,'<DirectMessageTime148');
 has(renderer,'read={confirmedDirectRead194(message.read_at)} edited={!!message.edited_at}');
 has(renderer,'deleted={!!message.deleted_at}');
});
test('v161 reactions remain independently memoized but become disabled on busy',()=>{
 has(renderer,'<DirectReactionBadges150');
 has(renderer,'disabled={!!reactionBusyId}');
 has(renderer,'reactToDirectMessage={stableReactionPress150}');
});
test('v161 all current active match and Reply highlight styles remain',()=>{
 has(renderer,'currentMatch?.id===message.id&&styles.activeMatch');
 has(renderer,'focusedInvitationId77===message.id&&styles.activeInvitation77');
 has(renderer,'replyHighlight127===message.id&&styles.replyTargetHighlight127');
});
test('v161 event invitation remains preview only and calls existing routes',()=>{
 has(renderer,'if(invitation72.activityId&&onOpenActivity74)onOpenActivity74(invitation72)');
 has(renderer,'else onFindActivity72(invitation72.title)');
 has(renderer,'Searches current public activities; does not reserve or join');
});
test('v161 optimistic pending actions remain inside footer, not confirmed rows',()=>{
 const footer=source.slice(source.indexOf('ListFooterComponent={<'),source.indexOf('/>\n    <MessageActionPopover180',source.indexOf('ListFooterComponent={<')));
 has(footer,'Restore failed private draft');
 has(footer,'Copy failed private message');
 has(footer,'Dismiss failed private message');
 assert.ok(!renderer.includes('Restore failed private draft'));
});
test('v161 message send is unchanged and uses optimistic outbox safely',()=>{
 has(source,'sendLock.current=true;setSending(true)');
 has(source,'setPendingDirect131(rows=>[...rows,optimistic131].slice(-20))');
 has(source,'setMessages(old=>mergeDirectMessages(old,[saved]))');
});
test('v161 latest still cancels stale jump before scrolling',()=>{
 has(source,'cancelPendingVirtualJump159();');
 has(source,'scroll.current?.scrollToEnd({animated:true})');
});
test('v161 stable renderer does not own network, storage or timers',()=>{
 for(const forbidden of ['fetch(', 'api(', 'AsyncStorage',
  'SecureStore','setTimeout(', 'setInterval(', 'setMessages('])
  assert.ok(!renderer.includes(forbidden),forbidden);
});
test('v161 there is one producer and one list consumer of renderer',()=>{
 assert.equal(source.split('const renderDirectMessage161=React.useCallback(').length-1,1);
 assert.equal(source.split('renderItem={renderDirectMessage161}').length-1,1);
});
test('v161 DirectChatPanel syntax and callback types parse as TypeScript JSX',()=>{
 const parsed=ts.createSourceFile('DirectChatPanel.tsx',source,
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(parsed.parseDiagnostics.map(d=>
  ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
