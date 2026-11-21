import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {privateChatSubtitle85,invitationEmptyHint85,
  canClearMessageSearch85} from '../chatPolish85.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../chatPolish85.ts');

test('v85 loaded private chat header no longer advertises an obsolete version',()=>{
  assert.equal(privateChatSubtitle85(0,false),'Private conversation');
  assert.equal(privateChatSubtitle85(1,false),'1 recent message · Private chat');
  assert.equal(privateChatSubtitle85(7,false),'7 recent messages · Private chat');
  assert.equal(privateChatSubtitle85(100,false),'100 recent messages · Private chat');
});

test('v85 loading is described as loading, never an invented unread count',()=>{
  assert.equal(privateChatSubtitle85(0,true),'Loading private conversation…');
  assert.equal(privateChatSubtitle85(95,true),'Loading private conversation…');
});

test('v85 header safely rejects invalid or unbounded message counts',()=>{
  for(const value of [-1,101,1000,1.5,Infinity,NaN,'five',null]){
    assert.equal(privateChatSubtitle85(value,false),'Private conversation');
  }
});

test('v85 empty All search explains latest local message window',()=>{
  assert.equal(invitationEmptyHint85('all',0),
    'Only the latest 100 loaded messages are searched.');
});

test('v85 Today empty state gives a useful path back to All',()=>{
  assert.equal(invitationEmptyHint85('today',0),
    'No matching invitations in Today. Try All dates or clear filters.');
});

test('v85 all dated groups give the right no-results explanation',()=>{
  assert.equal(invitationEmptyHint85('week',0),
    'No matching invitations in This week. Try All dates or clear filters.');
  assert.equal(invitationEmptyHint85('later',0),
    'No matching invitations in Later. Try All dates or clear filters.');
  assert.equal(invitationEmptyHint85('older',0),
    'No matching invitations in Past / unclear. Try All dates or clear filters.');
});

test('v85 empty label never claims a confirmed booking or live event availability',()=>{
  const outputs=['all','today','week','later','older']
    .map(group=>invitationEmptyHint85(group,0));
  for(const output of outputs){
    assert.ok(!/booking confirmed|joined|available now|registered/i.test(output));
  }
});

test('v85 untrusted group, bogus input and oversized counts fail without private text',()=>{
  for(const group of ['secrets',null,'',{},0]){
    assert.equal(invitationEmptyHint85(group,0),'');
  }
  for(const count of [NaN,Infinity,-2,1.5,101,'10']){
    assert.equal(invitationEmptyHint85('today',count),'');
  }
});

test('v85 Clear search appears for any actual typed text including whitespace',()=>{
  assert.equal(canClearMessageSearch85(''),false);
  assert.equal(canClearMessageSearch85('hello'),true);
  assert.equal(canClearMessageSearch85('   '),true);
  assert.equal(canClearMessageSearch85('a'.repeat(100)),true);
});

test('v85 Clear search is absent for unsupported, oversized and missing inputs',()=>{
  for(const text of [undefined,null,{},1,'a'.repeat(101)]){
    assert.equal(canClearMessageSearch85(text),false);
  }
});

test('v85 private header renders truthful state from loaded authorized messages',()=>{
  assert.ok(chat.includes('{privateChatSubtitle85(messages.length,loading)}'));
  assert.ok(!chat.includes('v17.0 · reactions & replies'));
  assert.ok(chat.includes('{peer.display_name}'));
});

test('v85 header retains accessible Back, Search and Refresh actions',()=>{
  for(const name of ['Back to conversations','Search private messages','Refresh private chat']){
    assert.ok(chat.includes('accessibilityLabel="'+name+'"'),name);
  }
  assert.ok(chat.includes('onPress={onBack}'));
  assert.ok(chat.includes('onPress={()=>setRefresh(n=>n+1)}'));
});

test('v85 opening message search collapses invitations rather than duplicating overlays',()=>{
  assert.ok(chat.includes('setInvitationListOpen79(false);setInvitationAdvanced84(false);'));
  assert.ok(chat.includes('setSearchOpen(value=>!value);setSearchText'));
  assert.ok(chat.includes('!searchOpen&&invitationCards78.length>1&&invitationListOpen79'));
});

test('v85 Clear search is accessible, local and retains the existing message list',()=>{
  assert.ok(chat.includes('canClearMessageSearch85(searchText)&&'));
  assert.ok(chat.includes('accessibilityLabel="Clear private message search"'));
  assert.ok(chat.includes("onPress={()=>{setSearchText('');setActiveMatchId(null);}}"));
  assert.ok(chat.includes('highlightSegments(content,searchText)'));
});

test('v85 search navigation has minimum 44-point touch targets',()=>{
  assert.ok(chat.includes("searchAction:{backgroundColor:'#e8f2ff',borderRadius:8,minWidth:44,"));
  assert.ok(chat.includes('minHeight:44,alignItems:'));
  assert.ok(chat.includes('searchClear85:{minHeight:44,minWidth:52'));
  assert.ok(chat.includes('Previous private message match'));
  assert.ok(chat.includes('Next private message match'));
});

test('v85 empty DM has clear actionable wording without fake content',()=>{
  assert.ok(chat.includes('ListEmptyComponent={messages.length===0&&!loading&&pendingDirect131.length===0?<View style={styles.emptyChat85}>'));
  assert.ok(chat.includes('</View>:undefined}'));
  assert.ok(chat.includes('renderItem={({item:message,index})=>{'));
  assert.ok(chat.includes('No messages yet'));
  assert.ok(chat.includes('Say hello! Only you and your friend can read this conversation.'));
  assert.ok(chat.includes('Write a message below to get started.'));
  assert.ok(chat.includes('accessibilityLabel="Private message"'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});

test('v85 empty invitation group offers a scoped reset AND original Clear filters',()=>{
  assert.ok(chat.includes('invitationEmptyHint85(invitationGroup83,invitationGroups83.counts[0]?.count??0)'));
  assert.ok(chat.includes("invitationGroup83!=='all'&&"));
  assert.ok(chat.includes('accessibilityLabel="Show all invitation date groups"'));
  assert.ok(chat.includes("onPress={()=>{setInvitationGroup83('all');setInvitationListPage79(0);}}"));
  assert.ok(chat.includes('accessibilityLabel="Clear invitation filters"'));
});

test('v85 group reset does not erase title search, sender filter or sort selection',()=>{
  const begin=chat.indexOf('accessibilityLabel="Show all invitation date groups"');
  const end=chat.indexOf('</Pressable>',begin);
  const reset=chat.slice(begin,end);
  assert.ok(reset.includes("setInvitationGroup83('all')"));
  assert.ok(!reset.includes("setInvitationSearch80('')"));
  assert.ok(!reset.includes("setInvitationDirection80('all')"));
  assert.ok(!reset.includes("setInvitationSort82('recent')"));
});

test('v85 compact invitation and v81 separate event actions remain unchanged',()=>{
  assert.ok(chat.includes('invitationAdvanced84&&<ScrollView nestedScrollEnabled'));
  assert.ok(chat.includes('invitationGroups83.counts.map(group=>'));
  assert.ok(chat.includes('invitationListSlice79.rows.map(item=>'));
  assert.ok(chat.includes('focusInvitation79(item);'));
  assert.ok(chat.includes('onOpenActivity74(current)'));
  assert.ok(chat.includes('Checks public Explore; does not reserve or join'));
});

test('v85 helper is purely presentational and cannot make a private API call',()=>{
  for(const forbidden of ['api(', 'fetch(', 'AsyncStorage','SecureStore', '/join',
    'read_at','unread_count','setInterval(']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(helper.includes('latest 100 loaded messages'));
});

test('v85 chat TSX parses after adding empty-state and Clear buttons',()=>{
  const ast=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const errors=ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n'));
  assert.deepEqual(errors,[]);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
});
