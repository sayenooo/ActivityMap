import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canShowChat,isJoinedToActivity} from '../activityDetails.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const detail=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx');
const screen=read('../ChatScreen.tsx');
const memberCard=read('../MemberProfileCard.tsx');
const directory=screen.slice(screen.indexOf('  async function openMembers('),
  screen.indexOf('  function backFromMemberProfile()'));
const whenFromDetails=(member,organizer,ready,chatExists,token,busy)=>
  !!token&&ready&&!busy&&canShowChat(member,organizer,chatExists);

test('v67 People is only available to signed-in, ready, verified members',()=>{
  assert.equal(whenFromDetails(true,false,true,true,'jwt',false),true);
  assert.equal(whenFromDetails(true,false,false,true,'jwt',false),false);
  assert.equal(whenFromDetails(true,false,true,false,'jwt',false),false);
  assert.equal(whenFromDetails(true,false,true,true,'',false),false);
  assert.equal(whenFromDetails(true,false,true,true,'jwt',true),false);
});
test('v67 verified organizer can view own group without joining',()=>{
  assert.equal(whenFromDetails(false,true,true,true,'jwt',false),true);
});
test('v67 guest and unrelated visitor cannot see participant directory',()=>{
  assert.equal(whenFromDetails(false,false,true,true,'jwt',false),false);
  assert.equal(whenFromDetails(false,false,false,true,null,false),false);
  assert.equal(canShowChat(false,false,true),false);
});
test('v67 left participation never qualifies as active membership',()=>{
  assert.equal(isJoinedToActivity(null),false);
  assert.equal(isJoinedToActivity({activity_id:'e',left_at:'2026-11-18T09:00:00Z',
    attendance_status:'JOINED',checked_in_at:null,check_in_method:null}),false);
  assert.equal(isJoinedToActivity({activity_id:'e',left_at:null,
    attendance_status:'JOINED',checked_in_at:null,check_in_method:null}),true);
});
test('v67 Details button is an independent accessible 44-point People shortcut',()=>{
  assert.ok(detail.includes('onOpenMembers67?: () => void'));
  assert.ok(detail.includes('accessibilityLabel="View event participants"'));
  assert.ok(detail.includes('accessibilityHint="Opens the server-authorized group member directory"'));
  assert.ok(detail.includes('onPress={onOpenMembers67}'));
  assert.ok(detail.includes('peopleShortcut67:{minHeight:44'));
  assert.ok(detail.includes('styles.peopleShortcut67'));
});
test('v67 Details uses verified chat access rather than capacity or registration flag',()=>{
  assert.ok(detail.includes('chatAvailable = canShowChat(joined, organizer, chat?.status===\'ACTIVE\') && chatWindowOpen300'));
  assert.ok(detail.includes('!!token && !!userId && membershipReady && chatAvailable &&'));
  assert.ok(!detail.includes('activity.capacity > 0 &&'));
  assert.ok(!detail.includes("activity.registration_open && onOpenMembers67"));
});
test('v67 direct People tap double-checks account and current selected activity',()=>{
  const flow=app.slice(app.indexOf('onOpenMembers67={() => {'),
    app.indexOf('onInviteFriend70={peer=>',app.indexOf('onOpenMembers67={() => {')));
  assert.ok(flow.includes('if(!selected||!token||!userId||busy||!membershipReady||!chat||!isForeground||!chatWindowOpen119(selected,Date.now()))return'));
  assert.ok(flow.includes('membership!==null&&membership.activity_id===selected.id&&membership.left_at===null'));
  assert.ok(flow.includes('selected.organizer_id===userId'));
  assert.ok(flow.includes('if(!isMember&&!isOrganizer)return'));
  assert.ok(flow.includes('setChatMembersIntent67(true)'));
});
test('v67 group chat honors a one-shot deep link, never reopens after close',()=>{
  assert.ok(screen.includes('initialMembersOpen67?: boolean'));
  assert.ok(screen.includes('initialMembersOpen67 = false'));
  assert.ok(screen.includes('if(initialMembersOpen67 && onLoadMembers && activityId && authToken)'));
  assert.ok(screen.includes('void openMembers()'));
  assert.ok(screen.includes('}, []);'));
  assert.ok(screen.includes('membersRequest.current += 1'));
  assert.ok(screen.includes('if (membersOpen) closeMembers(); else { closeSearch(); void openMembers(); }'));
});
test('v67 People fetch uses same authenticated group members route, not public user search',()=>{
  assert.ok(app.includes('initialMembersOpen67={chatMembersIntent67}'));
  assert.ok(app.includes('onLoadMembers={() => api<ChatMember[]>(`/activities/${selected.id}/members`, token)}'));
  assert.ok(directory.includes('const result = await onLoadMembers()'));
  assert.ok(directory.includes('if (membersRequest.current === generation&&'));
  assert.ok(directory.includes('currentGroupSend202(startedRevision214,memberOwner214.current)'));
  assert.ok(directory.includes('setMembers(result);'));
  assert.ok(!directory.includes('/users/search'));
  assert.ok(!directory.includes('contact'));
});
test('v67 loading, denied lookup and stale response keep directory safe',()=>{
  assert.ok(directory.includes('setMembersLoading(true)'));
  assert.ok(directory.includes('setMembers([])'));
  assert.ok(directory.includes("setMembersError('Unable to load members. Try again later.')"));
  assert.ok(directory.includes('membersRequest.current += 1'));
});
test('v67 People opens real verified profile and retains opt-in friend actions',()=>{
  assert.ok(screen.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
  assert.ok(screen.includes('<MemberProfileCard member={selectedMember}'));
  assert.ok(screen.includes('onFriendAction={onFriendAction ? changeFriendship : undefined}'));
  assert.ok(screen.includes('onMessageFriend={onOpenDirectMessage'));
  assert.ok(memberCard.includes('onReportMember'));
});
test('v67 Chat and Members remain independently reachable',()=>{
  assert.ok(detail.includes('onOpenChat: () => void'));
  assert.ok(detail.includes('onPress={openCurrentChat307}'));
  assert.ok(app.includes('onOpenChat={openExploreChat227}'));
  assert.ok(screen.includes("accessibilityLabel={membersOpen ? 'Back to messages' : 'View group members'}"));
  assert.ok(screen.includes("{membersOpen?'Back to chat':'Members'}"));
});
test('v67 Back and event switch restore original chat screen behavior',()=>{
  assert.ok(app.includes('onBack={() => setChatOpen(false)}'));
  assert.ok(app.includes('if(!chatOpen) setChatMembersIntent67(false)'));
  assert.ok(app.includes('}, [chatOpen,selected?.id]);'));
  assert.ok(app.includes('setMembership(null); setMembershipReady(false); setChat(null)'));
  assert.ok(app.includes("detailsOrigin === 'calendar' ? 'Back to Calendar'"));
});
test('v67 existing account session and logout rules remain unchanged',()=>{
  assert.ok(app.includes('setChatOpen(false)'));
  assert.ok(app.includes('setUserId(undefined)'));
  assert.ok(app.includes('sessionEpoch.current'));
  assert.ok(app.includes('selectedEventId.current'));
});
test('v67 shortcut introduces no new endpoints, public member listing or permissions',()=>{
  for(const forbidden of ['expo-contacts','expo-location','requestContactsPermissions',
    '/people/all','/users/search','Array.from({length:activity.capacity']) {
    assert.ok(!detail.includes(forbidden),forbidden);
  }
  assert.ok(!screen.includes('initialMembersOpen67 = true'));
});
