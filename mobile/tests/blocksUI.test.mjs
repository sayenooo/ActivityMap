import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isBlockedMember} from '../blocks.ts';
import {friendActions,isFriendStatus,friendStatusCopy} from '../friends.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const sql=read('../../database/updates/20261117_user_blocks.sql');
const api=read('../../backend/app/main.py');
const schemas=read('../../backend/app/schemas.py');
const card=read('../MemberProfileCard.tsx');
const chat=read('../ChatScreen.tsx');
const friends=read('../FriendsPanel.tsx');

test('blocks are never treated as friends or shown as incoming requests',()=>{
 assert.equal(isFriendStatus('blocked'),true);
 assert.deepEqual(friendActions('blocked'),[]);
 assert.match(friendStatusCopy('blocked'),/blocked this member/);
 assert.equal(isBlockedMember({user_id:'abc',display_name:'Alex',blocked_at:'2026-11-17T00:00:00Z'}),true);
 for(const row of [null,{},[],{user_id:'',display_name:'A',blocked_at:'now'},
    {user_id:'a',display_name:null,blocked_at:'now'},
    {user_id:'a',display_name:'A',blocked_at:null}])
   assert.equal(isBlockedMember(row),false);
});

test('member card offers explicit confirmed Block and Unblock controls',()=>{
 assert.ok(card.includes("accessibilityLabel={friendship.status === 'blocked' ? 'Unblock member' : 'Block member'}"));
 assert.ok(card.includes("Alert.alert('Block this member?'"));
 assert.ok(card.includes("void onBlockMember('block')"));
 assert.ok(card.includes("void onBlockMember('unblock')"));
 assert.ok(chat.includes("api<Friendship>('/me/blocks/action',authToken,'POST'"));
 assert.ok(chat.includes('target_id:verifiedId,action,activity_id:activityId'));
 assert.ok(chat.includes('profileCurrent219(revision,verifiedId)&&friendTargetRef.current === verifiedId'));
 assert.ok(chat.includes('!beginProfileAction219(revision,verifiedId))return;'));
 assert.ok(chat.includes('onBlockMember={authToken && activityId ? changeBlock : undefined}'));
});

test('own Profile lists only user-created blocks and supports Unblock',()=>{
 assert.ok(friends.includes("api<unknown>('/me/blocks', token)"));
 assert.ok(friends.includes("result.filter(isBlockedMember)"));
 assert.ok(friends.includes('accessibilityLabel="Toggle blocked users"'));
 assert.ok(friends.includes('accessibilityState={{ expanded: showBlocked }}'));
 assert.ok(friends.includes('onPress={() => setShowBlocked(open => !open)}'));
 assert.ok(friends.includes("const [showBlocked, setShowBlocked] = useState(false)"));
 assert.ok(friends.includes("blockedLoaded ? `(${blocked.length})` : '(loading)'"));
 assert.ok(friends.includes('showBlocked && currentList317&&blockedLoaded && !blockedLoadFailed'));
 assert.ok(friends.includes('view.loadedGeneration317===ticket'));
 assert.ok(friends.includes("onPress={() => { void performBlock(member.user_id,'unblock'); }}"));
 assert.ok(friends.includes('Unblock'));
 assert.ok(friends.includes("api<{status: 'blocked' | 'none'}>('/me/blocks/action', token, 'POST'"));
 assert.ok(friends.includes("Alert.alert('Block this person?'"));
 assert.ok(!friends.includes('AsyncStorage'));
});

test('database stops friend actions and DM access for either participant',()=>{
 assert.ok(sql.includes('alter table public.user_blocks enable row level security'));
 assert.ok(sql.includes('revoke all on public.user_blocks from public,anon,authenticated'));
 assert.ok(sql.includes('create or replace function private.blocked_pair(p_peer uuid)'));
 assert.ok(sql.includes('or (b.blocker_id=p_peer and b.blocked_id=(select auth.uid()))'));
 assert.ok(sql.includes("status='REMOVED'"));
 assert.ok(sql.includes("if private.blocked_pair(p_peer) then"));
 assert.ok(sql.includes("and not private.blocked_pair(p_peer)"));
 assert.ok(sql.includes("where not private.blocked_pair(m.peer_id)"));
 assert.ok(sql.includes("and not private.blocked_pair(case when c.user_low=v_self"));
 assert.ok(sql.includes("grant execute on function public.block_command(text,uuid,uuid) to authenticated"));
 assert.ok(!sql.includes('grant execute on function public.block_command(text,uuid,uuid) to anon'));
 assert.ok(sql.includes("delete from public.user_blocks"));
 assert.ok(!sql.includes("delete from public.direct_messages"));
});

test('API requires JWT and whitelists block status and members without contacts',()=>{
 assert.ok(api.includes("@app.get('/api/v1/me/blocks')"));
 assert.ok(api.includes("@app.post('/api/v1/me/blocks/action')"));
 assert.ok(api.includes("rpc('block_overview'"));
 assert.ok(api.includes("rpc('block_command'"));
 assert.ok(api.includes("'user_id': row['user_id']"));
 assert.ok(api.includes("'display_name': row['display_name']"));
 assert.ok(api.includes("'blocked_at': row['blocked_at']"));
 assert.ok(api.includes("return {'status': result['status']}"));
 assert.ok(schemas.includes("class BlockAction(Request):"));
 assert.ok(schemas.includes("Literal['block', 'unblock']"));
 assert.ok(!schemas.includes("class BlockAction(Request):\n    blocker_id:"));
});
