import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validDirectMessage,mergeDirectMessages} from '../directMessages.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const dm=read('../DirectChatPanel.tsx');
const schema=read('../../backend/app/schemas.py');
const api=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_direct_message_replies.sql');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const uuid='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const base={id:uuid,sender_id:other,content:'Hello',sent_at:'2026-11-17T01:00:00Z'};

test('DM message validator only accepts a valid optional UUID reply reference',()=>{
 assert.ok(validDirectMessage(base));
 assert.ok(validDirectMessage({...base,reply_to_id:other}));
 assert.ok(validDirectMessage({...base,reply_to_id:null}));
 assert.equal(validDirectMessage({...base,reply_to_id:'../../other-user'}),false);
 assert.equal(validDirectMessage({...base,reply_to_id:'invalid'}),false);
 assert.equal(validDirectMessage({...base,reply_to_id:{secret:'a'}}),false);
});

test('DM edit/delete replies retain their references until thread refresh',()=>{
 const original={...base,reply_to_id:other};
 const update={...base,content:'Edited'};
 assert.equal(mergeDirectMessages([original],[update])[0].reply_to_id,other);
 assert.equal(mergeDirectMessages([original],[{...update,deleted_at:'2026-11-17T02:00:00Z'}])[0].reply_to_id,other);
 assert.equal(mergeDirectMessages([original],[{...update,reply_to_id:null}])[0].reply_to_id,null);
});

test('real DM reply is server-authorized, rate-limited and same-conversation',()=>{
 assert.ok(sql.includes('add column if not exists reply_to_id uuid'));
 assert.ok(sql.includes('private.dm_friend_access(p_peer)'));
 assert.ok(sql.includes('m.user_low=least(v_self,p_peer) and m.user_high=greatest(v_self,p_peer)'));
 assert.ok(sql.includes('m.deleted_at is null'));
 assert.ok(sql.includes("interval '1 second'"));
 assert.ok(sql.includes("interval '1 minute'"));
 assert.ok(sql.includes("v_self,v_text,p_reply_to_id"));
 assert.ok(sql.includes('revoke all on function public.dm_send_reply'));
 assert.ok(sql.includes('grant execute on function public.dm_send_reply'));
 assert.ok(!sql.includes('grant execute on function public.dm_send_reply(uuid,text,uuid) to anon'));
});

test('authenticated backend accepts reply_to_id but never user-supplied sender',()=>{
 assert.ok(schema.includes('reply_to_id: UUID | None = None'));
 assert.ok(schema.includes("model_config = ConfigDict(extra='forbid')"));
 assert.ok(api.includes("if payload.reply_to_id is not None:"));
 assert.ok(api.includes("rpc('dm_send_reply'"));
 assert.ok(api.includes("'p_reply_to_id': str(payload.reply_to_id)"));
 assert.ok(api.includes("rpc('dm_send'"));
 assert.ok(api.includes("'reply_to_id': row['reply_to_id']"));
});

test('DM swipe and long press reply use the same draft and real UUID, not quoted text',()=>{
 assert.ok(dm.includes('const [replyTo,setReplyTo]=useState<DirectMessage|null>(null)'));
 assert.ok(dm.includes('function beginDirectReply(message:DirectMessage,fromContextMenu=false)'));
 assert.ok(dm.includes('const replyId=replyTo?.id'));
 assert.ok(dm.includes('replyId?{content,reply_to_id:replyId}:{content}'));
  // v130: a confirmed send cannot erase newer typing or a changed reply.
  assert.match(dm,/if\(directDraftMayClear251\(submittedDraft130,latestDraft130\.current,\s*submittedDraftEpoch251,draftEditEpoch251\.current\)\)\{/);
  assert.ok(dm.includes("setDraft('');"));
  assert.ok(dm.includes('if(latestReplyId130.current===replyId)setReplyTo(null);'));
 assert.ok(dm.includes('onTouchStart={event=>'));
 assert.ok(dm.includes('onTouchEnd={event=>'));
 assert.ok(dm.includes("const gesture=messageSwipe128(dx,dy,!message.deleted_at,"));
 assert.ok(dm.includes('dmSwipeHandled.current=true'));
 assert.ok(dm.includes('if(dmSwipeHandled.current||dmLongPressHandled.current)'));
 assert.ok(dm.includes('accessibilityLabel="Reply to private message"'));
 assert.ok(dm.includes('accessibilityLabel="Cancel private reply"'));
 // v127 disables the jump when the original is deleted, missing or outside loaded DMs.
 assert.ok(dm.includes("accessibilityLabel={replyPlan127?'Jump to replied private message':'Original private message unavailable'}"));
 assert.ok(dm.includes('accessibilityState={{disabled:!replyPlan127}}'));
 assert.ok(dm.includes('disabled={!replyPlan127}'));
 assert.ok(dm.includes('if(action?.scope===directScope156)action.jumpReply(message.id);'));
});

test('DM source quote is guarded for deleted and unavailable message',()=>{
 assert.ok(dm.includes('Original message was deleted. Cancel Reply and try again.'));
 assert.ok(dm.includes('Original message deleted'));
 assert.ok(dm.includes('Original message unavailable'));
 assert.ok(dm.includes('messageById.get(message.reply_to_id)'));
 assert.ok(dm.includes('setReplyTo(null)'));
 assert.ok(dm.includes('setReplyTo(original286);setSelectedMessage(null);setEditingMessage(null)'));
 assert.ok(dm.includes('setReplyTo(null);setEditingMessage(null)'));
});

test('DM replies survive v85 header polish with real reaction and launcher guards',()=>{
 assert.ok(dm.includes('function beginDirectReply(message:DirectMessage,fromContextMenu=false)'));
 assert.ok(dm.includes('REACTION_EMOJIS.map(emoji=>'));
 assert.ok(dm.includes('{privateChatSubtitle85(messages.length,loading)}'));
 assert.ok(launcher.includes("$dmSource.Contains('reactToDirectMessage(selectedMessage,emoji)'"));
 assert.ok(launcher.includes("$expectedDmMarker = 'v17.0'"));
 assert.ok(launcher.includes("$expectedMarker = 'v98'"));
 assert.ok(launcher.includes("groupChatHeader98.ts"));
 assert.ok(launcher.includes("groupChatHeader98(chat.status,membersOpen,membersLoading,"));
 assert.ok(launcher.includes("STALE ACTIVITYMAP FILES: Group Chat v98 header or participant shortcut missing"));
 assert.ok(launcher.includes("$expectedInboxMarker = 'v15.0'"));
 assert.ok(launcher.includes('STALE ACTIVITYMAP DIRECT CHAT'));
});
