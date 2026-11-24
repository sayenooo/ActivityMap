import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {safeDirectReactions,mergeDirectMessages} from '../directMessages.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const dm=read('../DirectChatPanel.tsx');
const api=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_direct_message_reactions.sql');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const id='11111111-1111-4111-8111-111111111111';
const msg={id,sender_id:'22222222-2222-4222-8222-222222222222',
  content:'Hello',sent_at:'2026-11-17T00:00:00Z'};

test('reaction summaries sanitize emoji, duplicates, counts and private actor IDs',()=>{
 const result=safeDirectReactions([
  {emoji:'❤️',count:2,mine:true,user_id:'secret'},
  {emoji:'😂',count:1,mine:false},
  {emoji:'❤️',count:1,mine:false},
  {emoji:'❌',count:1,mine:true},
  {emoji:'👍',count:3,mine:true},
  {emoji:'🔥',count:'1',mine:true},
  {emoji:'😮',count:1,mine:'yes'},
 ]);
 assert.deepEqual(result,[{emoji:'❤️',count:2,mine:true},
  {emoji:'😂',count:1,mine:false}]);
 assert.deepEqual(safeDirectReactions(null),[]);
});

test('thread refresh and legacy edit preserve or overwrite real reaction counts',()=>{
 const before={...msg,reactions:[{emoji:'❤️',count:1,mine:true}]};
 const changed={...msg,content:'edited'};
 assert.deepEqual(mergeDirectMessages([before],[changed])[0].reactions,before.reactions);
 assert.deepEqual(mergeDirectMessages([before],[{...msg,reactions:[]}])[0].reactions,[]);
 assert.deepEqual(mergeDirectMessages([before],[{...msg,deleted_at:'2026-11-17T02:00:00Z'}])[0].reactions,[]);
});

test('server reaction table is private and RPC enforces message scope, block and deletion rules',()=>{
 assert.ok(sql.includes('alter table public.dm_message_reactions enable row level security'));
 assert.ok(sql.includes('revoke all on public.dm_message_reactions from public,anon,authenticated'));
 assert.ok(sql.includes('private.dm_friend_access(p_peer)'));
 assert.ok(sql.includes('where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)'));
 assert.ok(sql.includes('user_low=least(v_self,p_peer)'));
 assert.ok(sql.includes('user_high=greatest(v_self,p_peer) and deleted_at is null'));
 assert.ok(sql.includes('for update'));
 assert.ok(sql.includes("not in ('❤️','😂','👍','🔥','😮','😢')"));
 assert.ok(sql.includes('revoke all on function public.dm_toggle_reaction'));
 assert.ok(sql.includes('grant execute on function public.dm_toggle_reaction'));
 assert.ok(sql.includes("'mine',summary.mine"));
 assert.ok(!sql.includes('grant execute on function public.dm_toggle_reaction(uuid,uuid,text) to anon'));
});

test('private reaction API whitelists aggregate counts, never membership or private IDs',()=>{
 assert.ok(api.includes("rpc('dm_toggle_reaction'"));
 assert.ok(api.includes("'p_peer':str(peer_id)"));
 assert.ok(api.includes("'p_message_id':str(payload.message_id)"));
 assert.ok(api.includes("'p_emoji':payload.emoji"));
 assert.ok(api.includes("Depends(authenticated_user)"));
 assert.ok(api.includes('_private_reaction_summary'));
 assert.ok(api.includes("response.headers['Cache-Control']='private, no-store'"));
 assert.ok(!api.includes('send_dm_reaction_to_all_users'));
});

test('private chat offers six emoji choices and counts without hijacking edit or replies',()=>{
 assert.ok(dm.includes('import {REACTION_EMOJIS}'));
 assert.ok(dm.includes('REACTION_EMOJIS.map(emoji=>'));
 assert.ok(dm.includes('accessibilityLabel={option139.label}'));
 assert.ok(dm.includes("reactionChoice139(selectedMessage.reactions,emoji,'private')"));
 assert.ok(dm.includes('accessibilityState={{selected:reaction.mine,disabled}}'));
 assert.ok(dm.includes('disabled={disabled} onPress={()=>void reactToDirectMessage(message,reaction.emoji)}'));
 assert.ok(dm.includes('message={message} mine={mine} disabled={!!reactionBusyId}'));
 assert.ok(dm.includes('reactToDirectMessage(selectedMessage,emoji)'));
 assert.ok(dm.includes('reactToDirectMessage(message,reaction.emoji)'));
 assert.ok(dm.includes('const target282=currentDirectReaction282('));
 assert.ok(dm.includes('if(!target282||reactionLock.current||'));
 assert.ok(dm.includes('reactionLock.current=true'));
 assert.ok(dm.includes('reactionLock.current=false;'));
 assert.ok(dm.includes('reactionLock.current=false;setReactionBusyId(null)'));
 assert.ok(dm.includes('saved?.message_id!==target282.id'));
 assert.ok(dm.includes('safeDirectReactions(saved.reactions)'));
 assert.ok(dm.includes('setMessages(rows=>rows.map(row=>'));
 assert.ok(dm.includes('row.id===target282.id&&row.sender_id===target282.sender_id&&'));
 assert.ok(dm.includes('onPress={()=>void reactToDirectMessage'));
 assert.ok(dm.includes('onLongPress={event=>{'));
 assert.ok(dm.includes('action.reply(message)'));
});

test('launcher checks real DM reactions and v85 header while retaining release guards',()=>{
 assert.ok(dm.includes('REACTION_EMOJIS.map(emoji=>'));
 assert.ok(dm.includes('reactToDirectMessage(selectedMessage,emoji)'));
 assert.ok(dm.includes('{privateChatSubtitle85(messages.length,loading)}'));
 assert.ok(!dm.includes('v17.0 · reactions & replies'));
 assert.ok(launcher.includes("$dmSource.Contains('REACTION_EMOJIS.map(emoji=>'"));
 assert.ok(launcher.includes("$dmSource.Contains('privateChatSubtitle85(messages.length,loading)'"));
 assert.ok(launcher.includes("$expectedDmMarker = 'v17.0'"));
 assert.ok(launcher.includes("$expectedMarker = 'v98'"));
 assert.ok(launcher.includes("groupChatHeader98.ts"));
 assert.ok(launcher.includes("groupChatHeader98(chat.status,membersOpen,membersLoading,"));
 assert.ok(launcher.includes("STALE ACTIVITYMAP FILES: Group Chat v98 header or participant shortcut missing"));
 assert.ok(launcher.includes("$expectedInboxMarker = 'v15.0'"));
});
