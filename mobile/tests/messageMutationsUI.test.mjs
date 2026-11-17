import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const joined=read('../JoinedChatPanel.tsx');
const app=read('../App.tsx');
const dm=read('../DirectChatPanel.tsx');
const types=read('../directMessages.ts');
const api=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_message_edit_delete.sql');
const fix=read('../../database/updates/20261117_message_edit_pg_text_validation.sql');

test('group edits can only target the author text and never failed or uploaded media bubbles',()=>{
 assert.ok(group.includes('message.sender_id===userId&&!message.deleted_at&&!message.media'));
 assert.ok(group.includes("!message.id.startsWith('local-')"));
 assert.ok(group.includes("chat.status==='ACTIVE'"));
 assert.ok(group.includes('48*60*60*1000'));
 assert.ok(group.includes('accessibilityLabel="Edit own group message"'));
 assert.ok(group.includes('accessibilityLabel="Delete own group message"'));
 assert.ok(group.includes('accessibilityLabel="Save group message edit"'));
 assert.ok(group.includes("style={styles.editInput} multiline maxLength={2000}"));
});

test('group mutation actions are wired from both independent entry routes',()=>{
 assert.ok(joined.includes('onEditMessage={editMessage} onDeleteMessage={deleteMessage}'));
 assert.ok(app.includes('onEditMessage={editChatMessage} onDeleteMessage={deleteChatMessage}'));
 assert.ok(joined.includes("token,'PATCH',{content}"));
 assert.ok(joined.includes("token,'DELETE'"));
 assert.ok(app.includes("token,'PATCH',{content}"));
 assert.ok(app.includes("token,'DELETE'"));
 assert.ok(app.includes('sessionEpoch.current.isCurrent(epoch)'));
 assert.ok(app.includes('selectedEventId.current===activityId'));
});

test('DM long-press edit and delete provide confirmations and preserve history order',()=>{
 assert.ok(dm.includes('onLongPress={()=>{if(mine&&!message.deleted_at)setSelectedMessage(message);}'));
 assert.ok(dm.includes('accessibilityLabel="Edit own private message"'));
 assert.ok(dm.includes('accessibilityLabel="Delete own private message"'));
 assert.ok(dm.includes('accessibilityLabel="Save private message edit"'));
 assert.ok(dm.includes("setMessages(before=>mergeDirectMessages(before,[saved]))"));
 assert.ok(dm.includes("token,'PATCH',{content:editingText.trim()}"));
 assert.ok(dm.includes("token,'DELETE'"));
 assert.ok(types.includes('edited_at?: string | null'));
 assert.ok(types.includes('deleted_at?: string | null'));
});

test('SQL enforces caller identity, chat scope, deletion tombstones and attachments ban',()=>{
 assert.ok(sql.includes('v_msg.sender_id<>v_actor'));
 assert.ok(sql.includes('private.chat_readable(p_activity_id)'));
 assert.ok(sql.includes('private.dm_friend_access(p_peer)'));
 assert.ok(sql.includes("m.id=p_message_id for update of m"));
 assert.ok(sql.includes('user_low=least(v_actor,p_peer)'));
 assert.ok(sql.includes('user_high=greatest(v_actor,p_peer)'));
 assert.ok(sql.includes("'Message deleted'"));
 assert.ok(sql.includes('update public.chats set pinned_message_id=null'));
 assert.ok(sql.includes('public.group_media gm where gm.message_id=p_message_id'));
 assert.ok(sql.includes("v_msg.sent_at<now()-interval '48 hours'"));
 assert.ok(sql.includes('revoke all on function public.dm_message_delete(uuid,uuid)'));
 assert.ok(!fix.includes('position(chr(0) in v_text)>0'));
});

test('all four endpoints use backend authorization, whitelist edit content and identity',()=>{
 assert.ok(api.includes("@app.patch('/api/v1/me/direct-messages/{peer_id}/{message_id}')"));
 assert.ok(api.includes("@app.delete('/api/v1/me/direct-messages/{peer_id}/{message_id}')"));
 assert.ok(api.includes("@app.patch('/api/v1/activities/{activity_id}/messages/{message_id}')"));
 assert.ok(api.includes("@app.delete('/api/v1/activities/{activity_id}/messages/{message_id}')"));
 assert.ok(api.includes("rpc('chat_message_edit'"));
 assert.ok(api.includes("rpc('dm_message_edit'"));
 assert.ok(api.includes("rpc('dm_message_delete'"));
 assert.ok(api.includes("rpc('chat_message_delete'"));
 assert.ok(api.includes("Depends(authenticated_user)"));
 assert.ok(!api.includes('SUPABASE_SERVICE_ROLE'));
});

test('broken photo/video button is hidden while upload is deliberately deferred',()=>{
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('!!onUploadMedia && !MEDIA_UPLOADS_PAUSED'));
 assert.ok(group.includes('accessibilityLabel="Attach photo or video"'));
});


test('own group and DM message options are visible and support a single tap',()=>{
 assert.ok(group.includes("Tap for Edit or Delete options"));
 assert.ok(group.includes("if(mine&&canDeleteOwnText(item))setActionMessage(item)"));
 assert.ok(group.includes("if(swipeHandled.current){swipeHandled.current=false;return;}"));
 assert.ok(group.includes("swipeHandled.current=true;"));
 assert.ok(group.includes("mine&&canDeleteOwnText(item)&&<Text"));
 assert.ok(dm.includes("Your private message. Tap for Edit or Delete options"));
 assert.ok(dm.includes("if(mine&&!message.deleted_at)setSelectedMessage(message)"));
 assert.ok(dm.includes("mine&&!message.deleted_at?'  ⋯':''"));
});

test('release is visible and Edit/Delete has a dedicated pressable on both chat surfaces',()=>{
 assert.ok(group.includes('v11.2 · Tap your message to Edit / Delete'));
 assert.ok(dm.includes('v11.2 · Tap your message to Edit / Delete'));
 assert.ok(group.includes('accessibilityLabel="Message options: Edit or Delete"'));
 assert.ok(group.includes('onPress={()=>setActionMessage(item)} style={styles.ownEditShortcut}'));
 assert.ok(dm.includes('accessibilityLabel="Private message options: Edit or Delete"'));
 assert.ok(dm.includes('onPress={()=>setSelectedMessage(message)} style={styles.dmOptionsShortcut}'));
});
