import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inviteFriends70} from '../inviteFriends70.ts';
import {buildActivityInvitation,canShareActivity} from '../activityShare.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const picker=read('../ActivityInvitePicker70.tsx');
const details=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx');
const direct=read('../DirectChatPanel.tsx');
const hook=read('../useChatDraft.ts');
const helper=read('../inviteFriends70.ts');
const friend=(id,name,status='friends',extras={})=>({
  user_id:id,display_name:name,status,updated_at:'2026-11-18T09:00:00Z',...extras
});
const graph=[friend('a','Zoë'),friend('b','Mina'),friend('c','Alex','incoming'),
 friend('d','Lee','outgoing'),friend('e','Mia')];

test('v70 only accepted friends can be invited',()=>{
  assert.deepEqual(inviteFriends70(graph,'').map(x=>x.user_id),['e','b','a']);
});
test('v70 unaccepted requests and blocked people cannot become recipients',()=>{
  const r=[friend('a','One','incoming'),friend('b','Two','outgoing'),
    friend('c','Three','blocked'),friend('d','Four','none')];
  assert.deepEqual(inviteFriends70(r,''),[]);
});
test('v70 search supports accents and case but never hidden IDs',()=>{
  assert.deepEqual(inviteFriends70(graph,'zoe').map(x=>x.user_id),['a']);
  assert.deepEqual(inviteFriends70(graph,'MIA').map(x=>x.user_id),['e']);
  assert.deepEqual(inviteFriends70(graph,'secret-id').map(x=>x.user_id),[]);
});
test('v70 malformed server output never pretends there are friends',()=>{
  for(const value of [undefined,null,{},'wrong']){
    assert.deepEqual(inviteFriends70(value,''),[]);
  }
});
test('v70 rejects long search instead of unbounded scanning',()=>{
  assert.deepEqual(inviteFriends70(graph,'z'.repeat(81)),[]);
});
test('v70 duplicate friends show only once',()=>{
  const r=inviteFriends70([friend('a','Zoe'),friend('a','Again'),friend('b','Bob')],'');
  assert.deepEqual(r.map(x=>x.user_id),['b','a']);
});
test('v70 private server metadata is stripped from picker choices',()=>{
  const r=inviteFriends70([friend('a','Anna','friends',{
    email:'private@example.com',access_token:'secret',phone:'000'})],'');
  assert.deepEqual(r,[friend('a','Anna')]);
  assert.ok(!JSON.stringify(r).includes('secret'));
});
test('v70 blank names and invalid IDs cannot be offered',()=>{
  assert.deepEqual(inviteFriends70([
    friend(' ','A'),friend('x'.repeat(129),'B'),friend('valid','  '),
    friend('good','Mia')],'').map(x=>x.user_id),['good']);
});
test('v70 input graph is not mutated',()=>{
  const before=JSON.stringify(graph);
  inviteFriends70(graph,'');
  assert.equal(JSON.stringify(graph),before);
});
test('v70 names are capped at 80 and results at 100',()=>{
  const r=inviteFriends70(Array.from({length:140},(_,i)=>
    friend(String(i),'Z'.repeat(130))), '');
  assert.equal(r.length,100);
  assert.equal(r[0].display_name.length,80);
});
test('v70 unavailable events cannot create invitations',()=>{
  const event={title:'Practice',location_name:'Field',
    start_at:'2026-11-18T11:00:00Z',end_at:'2026-11-18T12:00:00Z',
    status:'ACTIVE',registration_open:true};
  const now=Date.parse('2026-11-18T10:00:00Z');
  assert.equal(canShareActivity(event,now),true);
  assert.match(buildActivityInvitation(event,now),/Practice/);
  assert.equal(canShareActivity({...event,status:'CANCELLED'},now),false);
  assert.throws(()=>buildActivityInvitation({...event,status:'CANCELLED'},now));
});
test('v70 chooser fetches authenticated friends, not a global directory',()=>{
  assert.ok(picker.includes("api<unknown>('/me/friends',token)"));
  assert.ok(picker.includes("setRows(inviteFriends70(result,''))"));
  assert.ok(picker.includes('return()=>{active=false;}'));
  assert.ok(picker.includes('[token,refresh]'));
});
test('v70 picker cannot select a stale unfiltered friend',()=>{
  assert.ok(picker.includes('if(loading||error||!friends.some(row=>row.user_id===friend.user_id))return'));
  assert.ok(picker.includes('onChoose({user_id:friend.user_id,display_name:friend.display_name})'));
  assert.ok(picker.includes('inviteFriends70(rows,query)'));
});
test('v70 picker never sends messages, only returns a chosen peer',()=>{
  assert.ok(!picker.includes('/me/direct-messages/'));
  assert.ok(!picker.includes(",'POST'"));
  assert.ok(picker.includes('Nothing is sent automatically.'));
});
test('v70 picker has accessible Cancel, search and retry controls',()=>{
  assert.ok(picker.includes('accessibilityLabel="Cancel friend invitation"'));
  assert.ok(picker.includes('accessibilityLabel="Find a friend to invite"'));
  assert.ok(picker.includes('accessibilityLabel="Retry loading invitation friends"'));
  assert.ok(picker.includes('maxLength={80}'));
});
test('v70 Details retains legacy native sharing for guests',()=>{
  assert.ok(details.includes('Share.share({ title:'));
  assert.ok(details.includes('accessibilityLabel="Share activity invitation"'));
  assert.ok(details.includes('onPress={() => void shareInvitation()}'));
  assert.ok(details.includes('Do not claim an invitation was sent.'));
});
test('v70 signed-in users get a separate friend picker',()=>{
  assert.ok(details.includes('accessibilityLabel="Invite an ActivityMap friend"'));
  assert.ok(details.includes('canShareActivity(activity,Date.now()) && !!token && !!userId &&'));
  assert.ok(details.includes('setInvitePicker70(true)'));
  assert.ok(details.includes('ActivityInvitePicker70 key={userId+'));
});
test('v70 taps recheck event expiration before preparing invite',()=>{
  assert.ok(details.includes('if(!canShareActivity(activity,Date.now()))'));
  assert.ok(app.includes('!canShareActivity(selected,Date.now())'));
  assert.ok(app.includes('buildActivityInvitation(selected,Date.now())'));
});
test('v70 preview is scoped to signed-in account, friend and event',()=>{
  assert.ok(app.includes('accountId:string;peerId:string;activityId:string;text:string'));
  assert.ok(app.includes('inviteIntent70?.accountId===userId'));
  assert.ok(app.includes('inviteIntent70.peerId===directPeer.user_id'));
  assert.ok(app.includes("inviteIntent70?.activityId===selected?.id"));
  assert.ok(app.includes("inviteIntent70?.origin!=='my-events'"));
  assert.ok(app.includes("inviteIntent70.peerId===directPeer.user_id?inviteIntent70.text:undefined"));
});
test('v70 App opens existing private chat rather than another messenger',()=>{
  assert.ok(app.includes('setDirectPeer(peer)'));
  assert.ok(app.includes("setScreen('chats');"));
  assert.ok(app.includes('invitationDraft70={inviteIntent70?.accountId===userId'));
  assert.ok(app.includes('onInviteFriend70={peer=>'));
});
test('v70 Back from invite returns to Details and clears context',()=>{
  assert.ok(app.includes("setScreen(returnToMyEvents?'joined':returnToDetails?'explore':profileBack)"));
  assert.ok(app.includes("inviteIntent70?.origin==='my-events'"));
  assert.ok(app.includes('setInviteIntent70(null)'));
  assert.ok(app.includes('setDirectInboxRefreshTick(value => value + 1)'));
});
test('v70 account switch discards transient invitation state',()=>{
  assert.ok(app.includes('setInviteIntent70(null);'));
  assert.ok(app.includes('}, [userId]);'));
});
test('v70 text never posts without a separate Send tap',()=>{
  assert.ok(direct.includes('invitationDraft70?:string'));
  assert.ok(direct.includes('Activity invitation · preview only'));
  assert.ok(direct.includes('accessibilityLabel="Insert activity invitation into empty draft"'));
  assert.ok(direct.includes('accessibilityLabel="Send private message"'));
  assert.ok(direct.includes('onPress={()=>void send()}'));
  assert.ok(!direct.includes('useEffect(()=>{void send()}'));
});
test('v70 encrypted DM drafts are never automatically overwritten',()=>{
  assert.ok(direct.includes("useChatDraft(userId,'private',peer.user_id)"));
  assert.ok(direct.includes('disabled={!draftReady70||!!draft.trim()||sending||invitationDraft70.length>2000}'));
  assert.ok(direct.includes('if(!draftReady70||draft.trim()||sending||invitationDraft70.length>2000)return'));
  assert.ok(hook.includes('if(editorCurrent249()&&applyLoadedDraft205(active,scope,scopeOwner205.current,'));
  assert.ok(hook.includes('touched.current.scope===scope&&touched.current.dirty'));
  assert.ok(hook.includes('!draftReady70||draftLoadError70)return;'));
  assert.ok(hook.includes('setLoadStatus205({scope,revision:editorRevision249,ready:true,error:false})'));
  assert.ok(hook.includes('setLoadStatus205({scope,revision:editorRevision249,ready:false,error:true})'));
  assert.ok(hook.includes('return [draft,setDraft,draftReady70,draftLoadError70,retryDraft250] as const;'));
});
test('v70 Copy works even if a private draft already exists',()=>{
  assert.ok(direct.includes('accessibilityLabel="Copy activity invitation"'));
  assert.ok(direct.includes('Clipboard.setStringAsync(invitationDraft70)'));
  assert.ok(direct.includes("draft.trim()?'Draft already exists':'Insert invitation'"));
});
test('v70 original DM delivery validation and reply lifecycle remain',()=>{
  // v130: a confirmed send cannot erase newer typing or a changed reply.
  assert.ok(direct.includes('if(directDraftMayClear251(submittedDraft130,latestDraft130.current,'));
  assert.ok(direct.includes('submittedDraftEpoch251,draftEditEpoch251.current))'));
  assert.ok(direct.includes('chatDraftVault106.confirmSent252(draftTicket252)'));
  assert.ok(direct.includes("setDraft('');"));
  assert.ok(direct.includes('if(latestReplyId130.current===replyId)setReplyTo(null);'));
  assert.ok(direct.includes('if(!validDirectMessage(saved))throw'));
  assert.ok(direct.includes('sendLock.current=true'));
  assert.ok(direct.includes('/me/direct-messages/'));
});
test('v70 no new backend endpoints or device permissions',()=>{
  for(const forbidden of ['/users/search','/people/all','expo-contacts',
    'expo-location','AsyncStorage','SecureStore','fetch(','setInterval(']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(!picker.includes('requestPermissionsAsync'));
});

test('v70 unavailable encrypted storage never enables invitation insertion',()=>{
  assert.ok(hook.includes('setLoadStatus205({scope,revision:editorRevision249,ready:false,error:false})'));
  assert.ok(hook.includes('scopedDraftStatus205(scope,loadStatus205,editorRevision249)'));
  assert.ok(hook.includes('setLoadStatus205({scope,revision:editorRevision249,ready:false,error:true})'));
  assert.ok(!hook.includes('.finally(()=>{\n      // Never insert an invitation'));
  assert.ok(direct.includes("draftLoadError70?'Draft unavailable'"));
  assert.ok(direct.includes('disabled={!draftReady70||!!draft.trim()||sending||invitationDraft70.length>2000}'));
});
