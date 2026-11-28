import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {compactInvitationSummary84} from '../invitationCompact84.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationCompact84.ts');
const summary=(query='',direction='all',sort='recent',window='all')=>
  compactInvitationSummary84(query,direction,sort,window);

test('v84 default summary is honest when no filter is active',()=>{
  assert.deepEqual(summary(),{count:0,summary:'All invitations'});
});

test('v84 search term alone counts one active filter',()=>{
  assert.deepEqual(summary('lacrosse'),{count:1,summary:'Search: lacrosse'});
});

test('v84 sender filters are reported in the collapsed toolbar',()=>{
  assert.deepEqual(summary('', 'received'),{count:1,summary:'Received'});
  assert.deepEqual(summary('', 'sent'),{count:1,summary:'Sent'});
});

test('v84 event-date sort remains visible when advanced controls fold',()=>{
  assert.deepEqual(summary('', 'all','event-soonest'),{count:1,summary:'Event date'});
});

test('v84 upcoming-only filter is visible even without sender or query',()=>{
  assert.deepEqual(summary('', 'all','recent','upcoming'),
    {count:1,summary:'Upcoming only'});
});

test('v84 multiple filters are combined in stable meaningful order',()=>{
  assert.deepEqual(summary('coffee', 'received','event-soonest','upcoming'),{
    count:4,summary:'Search: coffee · Received · Event date · Upcoming only',
  });
});

test('v84 summary folds spaces and line breaks without touching search state',()=>{
  assert.deepEqual(summary('   morning\n   run\t'),{
    count:1,summary:'Search: morning run',
  });
});

test('v84 long but allowed search is clipped in the toolbar',()=>{
  const term='a'.repeat(80),result=summary(term);
  assert.equal(result.count,1);
  assert.equal(result.summary,'Search: '+'a'.repeat(25)+'…');
  assert.ok(result.summary.length<40);
});

test('v84 invalid query values cannot appear as private summary text',()=>{
  assert.deepEqual(summary('b'.repeat(81)),{count:0,summary:'All invitations'});
  assert.deepEqual(summary(null),{count:0,summary:'All invitations'});
  assert.deepEqual(summary({secret:'private'}),{count:0,summary:'All invitations'});
});

test('v84 folding starts false and state is scoped to peer/account',()=>{
  assert.ok(chat.includes('const [invitationAdvanced84,setInvitationAdvanced84]=useState(false)'));
  assert.ok(chat.includes("setInvitationGroup83('all');setInvitationAdvanced84(false);"));
  assert.ok(chat.includes('},[peerId,userId,token]);'));
});

test('v84 advanced disclosure is a real accessible toggle, not just styling',()=>{
  assert.ok(chat.includes('accessibilityLabel="Show invitation search, filters and sort"'));
  assert.ok(chat.includes('accessibilityState={{expanded:invitationAdvanced84}}'));
  assert.ok(chat.includes('onPress={()=>setInvitationAdvanced84(open=>!open)}'));
  assert.ok(chat.includes('invitationAdvanced84&&<ScrollView nestedScrollEnabled'));
});

test('v84 summary always remains visible outside the folded controls',()=>{
  const toggle=chat.indexOf('accessibilityLabel="Show invitation search, filters and sort"');
  const folded=chat.indexOf('{invitationAdvanced84&&<ScrollView nestedScrollEnabled',toggle);
  assert.ok(toggle>0&&folded>toggle);
  assert.ok(chat.slice(toggle,folded).includes('invitationSummary84.summary'));
  assert.ok(chat.slice(toggle,folded).includes("invitationSummary84.count>0"));
});

test('v84 search, send direction, sort, and upcoming all live in the disclosure',()=>{
  const start=chat.indexOf('{invitationAdvanced84&&<ScrollView nestedScrollEnabled');
  const end=chat.indexOf('</ScrollView>}',start);
  const controls=chat.slice(start,end);
  assert.ok(controls.includes('Search activity invitations by title'));
  assert.ok(controls.includes("(['all','received','sent'] as const).map(mode=>"));
  assert.ok(controls.includes("(['recent','event-soonest'] as const).map(mode=>"));
  assert.ok(controls.includes('Show upcoming invitation dates only'));
  assert.ok(controls.includes('Dates come from shared invitation text'));
});

test('v84 quick date groups stay outside collapsed controls and are always accessible',()=>{
  const endAdvanced=chat.indexOf('</ScrollView>}',chat.indexOf('{invitationAdvanced84&&<ScrollView'));
  const groups=chat.indexOf('invitationGroups83.counts.map(group=>');
  const cards=chat.indexOf('invitationListSlice79.rows.map(item=>');
  assert.ok(endAdvanced>0&&groups>endAdvanced&&cards>groups);
  assert.ok(chat.includes('Browse by event date · week starts Monday'));
});

test('v84 list always keeps a capped height and smaller limit with advanced open',()=>{
  assert.ok(chat.includes('invitationListScrollCompact84:{maxHeight:204}'));
  assert.ok(chat.includes('invitationListScrollAdvanced84:{maxHeight:148}'));
  assert.ok(chat.includes('invitationAdvancedScroll84:{maxHeight:190}'));
  assert.ok(chat.includes('styles.invitationListScrollCompact84,'));
  assert.ok(chat.includes('invitationAdvanced84&&styles.invitationListScrollAdvanced84'));
  assert.ok(chat.includes('invitationAdvancedToggle84:{minHeight:48'));
});

test('v84 hides controls on drawer close without erasing selected server-backed records',()=>{
  const start=chat.indexOf('setInvitationListOpen79(open=>!open);');
  const block=chat.slice(start,start+180);
  assert.ok(block.includes('setInvitationAdvanced84(false);'));
  assert.ok(!block.includes("setInvitationSearch80('')"));
  assert.ok(!block.includes("setInvitationDirection80('all')"));
  assert.ok(!block.includes("setInvitationGroup83('all')"));
});

test('v84 all older invite actions and filters remain functional when expanded',()=>{
  assert.ok(chat.includes('filterChatInvitations80('));
  assert.ok(chat.includes('organizeChatInvitations82('));
  assert.ok(chat.includes('browseInvitationGroups83('));
  assert.ok(chat.includes('invitationPage79(invitationGroups83.rows,invitationListPage79)'));
  assert.ok(chat.includes('focusInvitation79(item);'));
  assert.ok(chat.includes('onOpenActivity74(current)'));
  assert.ok(chat.includes('onFindActivity72(current.title)'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});

test('v84 no new backend calls, persistence, permissions, or fake RSVP',()=>{
  for(const forbidden of ['fetch(', 'api(', 'AsyncStorage', 'SecureStore', '/join']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(chat.includes('Checks public Explore; does not reserve or join'));
});

test('v84 JSX still parses after adding the conditional disclosure',()=>{
  const source=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const diagnostics=source.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n'));
  assert.deepEqual(diagnostics,[]);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
});
