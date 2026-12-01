import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const profile=read('../ProfilePanel.tsx');
const friends=read('../FriendsPanel.tsx');
const card=read('../MemberProfileCard.tsx');
const joined=read('../JoinedChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const inbox=read('../DirectInboxPanel.tsx');
const backend=read('../../backend/app/main.py');
const schema=read('../../backend/app/schemas.py');
const sql=read('../../database/updates/20261117_direct_messages.sql');

test('direct inbox is separate from existing expiring activity group chats',()=>{
 assert.ok(app.includes("<UnifiedChatsPanel key={userId}"));
 assert.ok(app.includes("groups={inboxRows} directs={directInboxRows}"));
 assert.ok(app.includes("<DirectChatPanel key={userId + ':' + directPeer.user_id}"));
 const dmBack=app.slice(app.indexOf('onBack={() => {',app.indexOf('<DirectChatPanel')),
   app.indexOf('onRead=',app.indexOf('<DirectChatPanel')));
 assert.ok(dmBack.includes('setDirectPeer(null);'));
 assert.ok(dmBack.includes("setScreen(returnToMyEvents?'joined':returnToDetails?'explore':profileBack);"),
   'Ordinary Back returns to Chats; invites return to their source, Details or My Events');
 assert.ok(dmBack.includes("returnToDetails=returningInvite&&inviteIntent70?.origin!=='my-events'"));
 assert.ok(dmBack.includes("returnToMyEvents=returningInvite&&inviteIntent70?.origin==='my-events'"));
 assert.ok(dmBack.includes('const profileBack=profileChatBack329(profileChatOrigin329.current,userId,directPeer.user_id);'));
 assert.ok(dmBack.includes('profileChatOrigin329.current=null;'));
 assert.ok(dmBack.includes('setInviteIntent70(null);'));
 assert.ok(dmBack.includes('setDirectInboxRefreshTick(value => value + 1);'),
   'Back must refresh unread counts after returning to the inbox');
 // Switching accounts must close the DM AND discard any pending forward.
 // Switching accounts clears DM, pending Forward and Saved Messages together.
 // Validate the cleanup behavior, not a brittle exact source line.
 const accountCleanup=app.match(/useEffect\(\(\) => \{([^}]*)\}, \[userId\]\);/);
 assert.ok(accountCleanup,'account switch must run a userId-scoped cleanup');
 assert.ok(accountCleanup[1].includes('setDirectPeer(null)'));
 assert.ok(accountCleanup[1].includes('setForwardText(null)'));
 assert.ok(accountCleanup[1].includes('setSavedOpen(false)'));
 assert.ok(app.includes("const [forwardText,setForwardText]=useState<string|null>(null)"));
 assert.ok(joined.includes('backAccessibilityLabel={backAccessibilityLabel}'));
 assert.ok(!sql.includes('activity_id'));
 assert.ok(!sql.includes('chat_readable'));
 assert.ok(!direct.includes('/activities/'));
});

test('message button only appears for an accepted friend',()=>{
 assert.ok(friends.includes("entry.status === 'friends' && <Pressable"));
 assert.ok(friends.includes('onMessage({user_id:entry.user_id,display_name:entry.display_name})'));
 assert.ok(profile.includes('onMessage={onOpenDirectMessage}'));
 assert.ok(card.includes("friendship.status === 'friends' && onMessageFriend"));
 assert.ok(group.includes("friendForId === selectedMember.user_id && friendship?.status === 'friends'"));
 assert.ok(group.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
 assert.ok(joined.includes('onOpenDirectMessage={onOpenDirectMessage}'));
 assert.ok(app.includes('onOpenDirectMessage={peer => {'));
});

test('direct message API only uses the caller token and never accepts a sender ID',()=>{
 for(const route of ["@app.get('/api/v1/me/direct-messages')",
   "@app.get('/api/v1/me/direct-messages/{peer_id}')",
   "@app.post('/api/v1/me/direct-messages/{peer_id}', status_code=201)",
   "@app.post('/api/v1/me/direct-messages/{peer_id}/read')"])
   assert.ok(backend.includes(route));
 assert.ok(backend.includes("rpc('dm_send'"));
 assert.ok(backend.includes("rpc('dm_thread'"));
 assert.ok(backend.includes("rpc('dm_mark_read'"));
 assert.ok(backend.includes("rpc('dm_inbox'"));
 assert.ok(schema.includes('class DirectMessageInput(Request):'));
 assert.ok(!schema.includes('class DirectMessageInput(Request):\n    sender_id:'));
 assert.ok(!direct.includes('SUPABASE_SERVICE_ROLE'));
});

test('read receipts and network failures do not silently resend drafts',()=>{
 assert.ok(direct.includes("mergeDirectMessages(old,[saved])"));
 assert.ok(direct.includes("sendLock.current=true"));
 assert.ok(direct.includes("setDraft('');"));
 assert.ok(direct.includes("if(!validDirectMessage(saved))"));
 assert.ok(direct.includes("'/read'") || direct.includes("}/read"));
 assert.ok(direct.includes("if(rows.some(row=>row.sender_id!==userId&&!row.read_at))"));
 assert.ok(direct.includes('onContentSizeChange'));
 assert.ok(inbox.includes('row.unread_count>0'));
 assert.ok(app.includes('result.filter(validDirectInbox)'));
 assert.ok(inbox.includes('filterDirectInbox(rows,search,unreadOnly)'));
 assert.ok(inbox.includes('directUnreadTotal(rows)'));
 assert.ok(inbox.includes('isForeground'));
});

test('Postgres blocks direct table access, anon RPCs and non-friend messages',()=>{
 assert.ok(sql.includes('alter table public.direct_messages enable row level security'));
 assert.ok(sql.includes('revoke all on public.direct_messages from public,anon,authenticated'));
 assert.ok(sql.includes("c.status='ACCEPTED'"));
 assert.ok(sql.includes('private.dm_friend_access(p_peer)'));
 assert.ok(sql.includes('p_peer'));
 assert.ok(sql.includes('sender_id=v_self'));
 assert.ok(sql.includes('sender_id=p_peer and read_at is null'));
 assert.ok(sql.includes("interval '1 minute'"));
 assert.ok(sql.includes('grant execute on function public.dm_send(uuid,text) to authenticated'));
 assert.ok(!sql.includes('to anon;'));
});
