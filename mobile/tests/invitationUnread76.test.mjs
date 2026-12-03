import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {directUnreadInvitations76,totalUnreadInvitations76,directUnreadTotal} from '../directMessages.ts';
import {buildUnifiedChats,filterUnifiedChats} from '../unifiedChats.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const direct=read('../directMessages.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const inbox=read('../DirectInboxPanel.tsx');
const api=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261118_unread_dm_invitations_v76.sql');
const id='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const invitation=buildActivityInvitation({
  id,title:'Practice',location_name:'Campus field',
  start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
  status:'ACTIVE',registration_open:true,
},Date.parse('2026-11-18T09:00:00Z'));
const dm=(changes={})=>({
  user_id:id,display_name:'Mina',last_message:invitation,
  last_sent_at:'2026-11-18T10:00:00Z',unread_count:2,
  unread_invitation_count:1,...changes
});

test('v76 server reports only confirmed unread invitation count',()=>{
  assert.equal(directUnreadInvitations76(dm()),1);
  assert.equal(directUnreadTotal([dm()]),2);
  assert.equal(totalUnreadInvitations76([dm()]),1);
});

test('v76 old backend omission means unknown, NEVER one new invitation',()=>{
  const row=dm({unread_invitation_count:undefined});
  assert.equal(directUnreadInvitations76(row),0);
  assert.equal(totalUnreadInvitations76([row]),0);
  assert.equal(filterUnifiedChats(buildUnifiedChats([],[row],[]),'','invitations').length,1);
});

test('v76 empty, malformed and excessive counts cannot forge an unread invitation',()=>{
  for(const value of [-1,1.4,'2',NaN,Infinity,null,{},1000]){
    assert.equal(directUnreadInvitations76(dm({unread_invitation_count:value})),0);
  }
  assert.equal(directUnreadInvitations76(dm({unread_count:1,unread_invitation_count:2})),0);
  assert.equal(directUnreadInvitations76(dm({unread_count:0,unread_invitation_count:1})),0);
});

test('v76 unread from an invitation does not depend on the latest message preview',()=>{
  const rows=buildUnifiedChats([],[dm({last_message:'ordinary reply'})],[]);
  assert.equal(rows[0].unreadInvitations,1);
  assert.equal(filterUnifiedChats(rows,'','invitations').length,1);
});

test('v76 read message is no longer new even if latest preview stays an invite',()=>{
  const row=dm({unread_count:0,unread_invitation_count:0});
  assert.equal(directUnreadInvitations76(row),0);
  assert.equal(filterUnifiedChats(buildUnifiedChats([],[row],[]),'','invitations').length,1);
});

test('v76 multiple friends count only their own authenticated unread invites',()=>{
  const rows=[
    dm({unread_count:4,unread_invitation_count:3}),
    dm({user_id:other,unread_count:1,unread_invitation_count:1}),
  ];
  assert.equal(totalUnreadInvitations76(rows),4);
  assert.equal(directUnreadTotal(rows),5);
  assert.deepEqual(buildUnifiedChats([],[...rows],[]).map(x=>x.unreadInvitations).sort(),[1,3]);
});

test('v76 group chats never gain imaginary invitation counts',()=>{
  const group={activity:{id:other,title:'Hiking',start_at:'2026-12-01T10:00:00Z',
      end_at:'2026-12-01T12:00:00Z',status:'ACTIVE'},role:'Joined',unread:5,
      lastIncomingAt:'2026-11-18T10:00:00Z'};
  const rows=buildUnifiedChats([group],[dm()],[]);
  assert.equal(rows.find(x=>x.kind==='group').unreadInvitations,0);
  assert.equal(filterUnifiedChats(rows,'','invitations').length,1);
});

test('v76 archived invitation remains archived and keeps real unread badge',()=>{
  const rows=buildUnifiedChats([],[dm()],[]);
  assert.equal(filterUnifiedChats(rows,'','invitations',['private:'+id]).length,0);
  const archived=filterUnifiedChats(rows,'','archived',['private:'+id]);
  assert.equal(archived[0].unreadInvitations,1);
  assert.equal(archived[0].unread,2);
});

test('v76 unified Chats shows exact unread count, not inferred from text preview',()=>{
  assert.ok(panel.includes('row.unreadInvitations>0||isInvitationPreview75(row.preview)'));
  assert.ok(panel.includes('const unreadInvitationCount76=activeRows.reduce('));
  assert.ok(panel.includes('sum+row.unreadInvitations'));
  assert.ok(panel.includes('row.unreadInvitations>0'));
  assert.ok(panel.includes('new invitation'));
  assert.ok(panel.includes("row.kind==='private'&&row.unreadInvitations>0"));
  assert.ok(panel.includes('${row.unreadInvitations} new invitation'));
  assert.ok(panel.includes('unreadInvitationCount76>0?`${unreadInvitationCount76} new · `'));
  assert.ok(panel.includes('Invitations shows')===false);
});

test('v76 private inbox uses same server count for its preview',()=>{
  assert.ok(inbox.includes('directUnreadInvitations76(row)>0'));
  assert.ok(inbox.includes('new invitation'));
  assert.ok(inbox.includes('isInvitationPreview75(row.last_message)'));
  assert.ok(inbox.includes('INVITATION_PREVIEW_LABEL75'));
});

test('v76 backend DM inbox whitelists optional count, safely retaining older SQL behavior',()=>{
  assert.ok(api.includes("'unread_invitation_count': max(0, min(999, row['unread_invitation_count']))"));
  assert.ok(api.includes("if type(row.get('unread_invitation_count')) is int"));
  assert.ok(api.includes("and row['unread_invitation_count'] >= 0 else {}"));
  assert.ok(api.includes("'Cache-Control'"));
  assert.ok(api.includes("rpc('dm_inbox', {}, user.token)"));
});

test('v76 SQL counts only incoming, unread, nondeleted invitation-shaped messages',()=>{
  assert.ok(sql.includes('and m.sender_id=v.peer and m.read_at is null'));
  assert.ok(sql.includes('m.deleted_at is null'));
  assert.ok(sql.includes("'✨ ActivityMap invitation'"));
  assert.ok(sql.includes("'📅 '"));
  assert.ok(sql.includes("'📍 '"));
  assert.ok(sql.includes("'Open ActivityMap → Explore and search for \"'"));
  assert.ok(sql.includes("'unread_invitation_count',coalesce(unread.invitation_total,0)"));
});

test('v76 SQL preserves friend access and correct data API privileges',()=>{
  assert.ok(sql.includes("c.status='ACCEPTED'"));
  assert.ok(sql.includes('and not private.blocked_pair('));
  assert.ok(sql.includes('join auth.users u on u.id=v.peer'));
  assert.ok(sql.includes('v_self uuid := (select auth.uid())'));
  assert.ok(sql.includes("set search_path = ''"));
  assert.ok(sql.includes('revoke all on function public.dm_inbox() from public,anon,authenticated'));
  assert.ok(sql.includes('grant execute on function public.dm_inbox() to authenticated'));
  assert.ok(!sql.includes('grant select on public.direct_messages'));
});

test('v76 no new API requests, chat content persistence or invented push notifications',()=>{
  assert.ok(!direct.includes('api('));
  assert.ok(!direct.includes('expo-notifications'));
  assert.ok(!panel.includes('setUnreadInvitations76('));
  assert.ok(app.includes("api<unknown>('/me/direct-messages', token)"));
  assert.ok(app.includes('onRead={() => setDirectInboxRefreshTick(value => value + 1)}'));
});
