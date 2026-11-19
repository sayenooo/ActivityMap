import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {attachmentOptions122} from '../chatSurface122.ts';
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
 assert.ok(group.includes("style={styles.editInput} multiline autoFocus maxLength={2000}"));
 assert.ok(group.includes('if(mine&&canEditOwnText(item))beginGroupEdit(item)'));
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
 // A long press reveals actions; releasing it must not trigger the tap-to-edit handler.
 assert.ok(dm.includes('onLongPress={()=>{'));
 assert.ok(dm.includes('dmLongPressHandled.current=true;'));
 assert.ok(dm.includes('if(!message.deleted_at)setSelectedMessage(message);'));
 assert.ok(dm.includes('selectedMessage.sender_id===userId&&<Pressable'));
 assert.ok(dm.includes('accessibilityLabel="Forward private message"'));
 assert.ok(dm.includes('accessibilityLabel="Copy private message"'));
 // Both swipe-to-reply and long-press must suppress the release tap.
 assert.ok(dm.includes('if(dmSwipeHandled.current||dmLongPressHandled.current){'));
 assert.ok(dm.includes('dmSwipeHandled.current=false;dmLongPressHandled.current=false;return;'));
 assert.ok(dm.includes('if(dx>65&&Math.abs(dy)<45&&!message.deleted_at){'));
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

test('v122 suspended photo/video upload is not advertised as available',()=>{
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('attachmentOptions122(!!onSendMedia,!!onUploadMedia,MEDIA_UPLOADS_PAUSED)'));
 assert.ok(group.includes('attachments122.gallery && <Pressable'));
 assert.ok(group.includes('accessibilityLabel="Attach photo or video"'));
 assert.ok(group.includes('Photo/video sending is paused by default on iPhone. Beta testing is optional.'));
 assert.deepEqual(attachmentOptions122(true,true,true),
  {stickers:true,gif:true,gallery:false,available:true});
 assert.deepEqual(attachmentOptions122(false,true,true),
  {stickers:false,gif:false,gallery:false,available:false});
 assert.equal(attachmentOptions122(true,true,false).gallery,true,
  'gallery may become available only after the upload pause is lifted');
});



test('tapping your own group text starts editing immediately with a focused input',()=>{
 assert.ok(group.includes('function beginGroupEdit(message:ChatMessage)'));
 assert.ok(group.includes('if(mine&&canEditOwnText(item))beginGroupEdit(item)'));
 assert.ok(group.includes('onPress={()=>beginGroupEdit(item)}'));
 assert.ok(group.includes('style={styles.editInput} multiline autoFocus'));
 assert.ok(group.includes('Your group message. Tap to edit. Hold for more options'));
 assert.ok(group.includes('{groupHeader98.subtitle}'),
    'the group header displays live chat status instead of an obsolete version label');
 assert.ok(!group.includes('ownEditShortcut'));
 assert.ok(!group.includes('Message options: Edit or Delete'));
});

test('single-tap edits private text directly while long-press offers deletion',()=>{
 assert.ok(dm.includes('function beginDirectEdit(message:DirectMessage):boolean'));
 assert.ok(dm.includes('!beginDirectEdit(message)'));
 assert.ok(dm.includes('setEditingMessage(message);setEditingText(message.content)'));
 assert.ok(dm.includes('onPress={()=>beginDirectEdit(selectedMessage)}'));
 assert.ok(dm.includes('multiline autoFocus maxLength={2000}'));
 assert.ok(dm.includes('{privateChatSubtitle85(messages.length,loading)}'));
 assert.ok(!dm.includes('dmOptionsShortcut'));
 assert.ok(!dm.includes('Private message options: Edit or Delete'));
});

test('swipe reply and long-press actions never accidentally start Edit after release',()=>{
 assert.ok(group.includes('longPressHandled.current=true;'));
 assert.ok(group.includes('if(swipeHandled.current||longPressHandled.current)'));
 assert.ok(group.includes('swipeHandled.current=true;'));
 assert.ok(group.includes('onLongPress={() => {'));
 assert.ok(dm.includes('dmLongPressHandled.current=true;'));
 // Both swipe-to-reply and long-press must suppress the release tap.
 assert.ok(dm.includes('if(dmSwipeHandled.current||dmLongPressHandled.current){'));
 assert.ok(dm.includes('dmSwipeHandled.current=false;dmLongPressHandled.current=false;return;'));
 assert.ok(dm.includes('if(dx>65&&Math.abs(dy)<45&&!message.deleted_at){'));
 assert.ok(group.includes('accessibilityLabel="Delete own group message"'));
 assert.ok(dm.includes('accessibilityLabel="Delete own private message"'));
});
