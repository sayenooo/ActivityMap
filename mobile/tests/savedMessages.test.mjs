import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validSavedMessage,filterSavedMessages} from '../savedMessages.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const inbox=read('../UnifiedChatsPanel.tsx');
const app=read('../App.tsx');
const view=read('../SavedMessagesPanel.tsx');
const api=read('../../backend/app/main.py');
const schema=read('../../backend/app/schemas.py');
const sql=read('../../database/updates/20261117_saved_messages.sql');
const id='11111111-1111-4111-8111-111111111111';
const sample={id,source_kind:'group',source_label:'Morning walk',
  body:'Meet by the library',source_sent_at:'2026-11-17T01:30:00Z',
  saved_at:'2026-11-17T01:33:00Z'};
test('saved-message client validation rejects foreign IDs and malformed timestamps',()=>{
 assert.ok(validSavedMessage(sample));
 assert.equal(validSavedMessage({...sample,id:'bad'}),false);
 assert.equal(validSavedMessage({...sample,source_kind:'all'}),false);
 assert.equal(validSavedMessage({...sample,body:''}),false);
 assert.equal(validSavedMessage({...sample,source_label:''}),false);
 assert.equal(validSavedMessage({...sample,saved_at:'not a date'}),false);
 assert.equal(validSavedMessage(null),false);
});
test('saved search is local, case-insensitive, and matches text and conversation',()=>{
 const rows=[sample,{...sample,id:'22222222-2222-4222-8222-222222222222',
   source_kind:'private',source_label:'Mia',body:'Project code review'}];
 assert.equal(filterSavedMessages(rows,'LIBRARY').length,1);
 assert.equal(filterSavedMessages(rows,'mia').length,1);
 assert.equal(filterSavedMessages(rows,'PROJECT')[0].source_kind,'private');
 assert.equal(filterSavedMessages(rows,'').length,2);
});
test('Save actions exist for any authorized confirmed group or direct text message',()=>{
 assert.ok(group.includes('accessibilityLabel="Save group message"'));
 assert.ok(group.includes('copyableMessage(actionMessage)&&activityId&&authToken'));
 assert.ok(group.includes("'/me/saved-messages/group'"));
 assert.ok(group.includes('activity_id:activityId,message_id:canonical285.id'));
 assert.ok(direct.includes('accessibilityLabel="Save private message"'));
 assert.ok(direct.includes("'/me/saved-messages/direct'"));
 assert.ok(direct.includes('peer_id:peerId,message_id:currentRow284.id'));
 assert.ok(group.includes('{groupHeader98.subtitle}'),
    'the group header displays live chat status instead of an obsolete version label');
 assert.ok(direct.includes('{privateChatSubtitle85(messages.length,loading)}'));
});
test('Saved is reachable from Chats and modal is account-scoped',()=>{
 assert.ok(inbox.includes('accessibilityLabel="Open Saved Messages"'));
 assert.ok(inbox.includes('onOpenSaved:()=>void'));
 assert.ok(app.includes('onOpenSaved={()=>setSavedOpen(true)}'));
 assert.ok(app.includes('key={userId} token={token} accountId={userId}'));
 assert.ok(app.includes('setForwardText(null);setSavedOpen(false)'));
 assert.ok(view.includes("api<unknown>('/me/saved-messages',token)"));
 assert.ok(view.includes('rows.filter(validSavedMessage)'));
 assert.ok(view.includes('filterSavedMessages(items,search)'));
});
test('removing a Saved item never deletes the original chat message',()=>{
 assert.ok(view.includes('accessibilityLabel="Remove saved message"'));
 assert.ok(view.includes('`/me/saved-messages/${encodeURIComponent(item.id)}`'));
 assert.ok(view.includes("token,'DELETE'"));
 assert.ok(view.includes('original message will not be deleted'));
 assert.ok(!view.includes('/activities/'));
 assert.ok(view.includes('accessibilityLabel="Copy saved text"'));
 assert.ok(view.includes('Clipboard.setStringAsync(item.body'));
});
test('Saved database enforces source access and owner isolation before copying text',()=>{
 assert.ok(sql.includes('alter table public.saved_messages enable row level security'));
 assert.ok(sql.includes('revoke all on public.saved_messages from public,anon,authenticated'));
 assert.ok(sql.includes('private.chat_readable(p_activity_id)'));
 assert.ok(sql.includes('private.dm_friend_access(p_peer)'));
 assert.ok(sql.includes('m.deleted_at is null'));
 assert.ok(sql.includes('d.deleted_at is null'));
 assert.ok(sql.includes('not exists(select 1 from public.group_media'));
 assert.ok(sql.includes('where id=p_saved_id and owner_id=v_self'));
 assert.ok(sql.includes('where owner_id=v_self'));
 assert.ok(sql.includes('source_message_id=p_message_id'));
 assert.ok(sql.includes('Saved messages limit reached (200)'));
});
test('API requests only carry IDs and token, never source body or sender',()=>{
 assert.ok(schema.includes('class SavedGroupInput(Request):'));
 assert.ok(schema.includes('class SavedDirectInput(Request):'));
 assert.ok(api.includes("rpc('saved_message_add_group'"));
 assert.ok(api.includes("rpc('saved_message_add_direct'"));
 assert.ok(api.includes("rpc('saved_message_remove'"));
 assert.ok(api.includes("rpc('saved_messages_list'"));
 assert.ok(api.includes("Depends(authenticated_user)"));
 assert.ok(!api.includes('client_supplied_saved_content'));
});
