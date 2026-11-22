import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sizeWithinLimit,isValidGroupMedia,galleryVideoMime} from '../groupMediaValidation.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const mediaBubble=read('../GroupMediaBubble186.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const backend=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_group_media_moderation.sql');
const friendFix=read('../../database/updates/20261117_chat_pins_and_friend_recovery.sql');

test('friend request can restart after unblock without weakening decline or cancel cooldown',()=>{
 assert.ok(friendFix.includes("v_existing.status in ('DECLINED','CANCELLED')"));
 assert.ok(friendFix.includes("v_existing.status in ('DECLINED','CANCELLED','REMOVED')"));
 assert.ok(friendFix.includes('private.blocked_pair(p_peer)'));
 assert.ok(friendFix.includes('private.chat_readable(p_activity_id)'));
});
test('server-owned pinned messages require organizer and same-chat message',()=>{
 assert.ok(friendFix.includes('a.organizer_id=v_actor'));
 assert.ok(friendFix.includes('m.id=p_message_id and m.chat_id=v_chat_id'));
 assert.ok(friendFix.includes("grant execute on function public.chat_pin_message(uuid,uuid) to authenticated"));
 assert.ok(!friendFix.includes("to anon;"));
 assert.ok(backend.includes("rpc('chat_pin_message'"));
 assert.ok(chat.includes("accessibilityLabel=\"Jump to pinned message\""));
 assert.ok(chat.includes("accessibilityLabel={groupSettings.pinned_message_id===actionMessage.id?'Unpin message':'Pin message'}"));
});
test('new storage bucket stays private and each asset has authenticated per-activity permissions',()=>{
 assert.ok(sql.includes("'activitymap-chat-media','activitymap-chat-media',false"));
 assert.ok(sql.includes('enable row level security'));
 assert.ok(sql.includes('revoke all on public.group_media from public,anon,authenticated'));
 assert.ok(sql.includes('private.chat_readable'));
 assert.ok(sql.includes('private.chat_media_upload_allowed'));
 assert.ok(sql.includes("m.status='removed'"));
 assert.ok(!sql.includes("public=true"));
});
test('unsafe fake or oversized media types cannot pass client validation',()=>{
 assert.equal(sizeWithinLimit(299, 'photo'),true);
 assert.equal(sizeWithinLimit(3000001,'photo'),true);
 assert.equal(sizeWithinLimit(15000001,'video'),false);
 assert.equal(isValidGroupMedia({kind:'photo',status:'pending'}),true);
 assert.equal(isValidGroupMedia({kind:'video',status:'removed'}),true);
 assert.equal(isValidGroupMedia({kind:'svg',status:'visible'}),false);
});
test('Expo gallery uploads authenticated native File directly, not multipart',()=>{
 const helper=read('../groupMedia.ts');
 assert.ok(helper.includes('ImagePickerAsset'));
 assert.ok(helper.includes("new File(asset.uri)"));
 assert.ok(helper.includes("format:SaveFormat.JPEG"));
 assert.ok(helper.includes("body:media.file,signal:controller.signal"));
 assert.ok(helper.includes("/media/raw"));
 assert.ok(helper.includes("expoFetch(BASE_URL+"));
 assert.ok(!helper.includes("new FormData()"));
 assert.ok(!helper.includes("as unknown as Blob"));
 assert.ok(helper.includes("Authorization:'Bearer '+token"));
 assert.ok(helper.includes("method:'POST'"));
 assert.ok(!helper.includes('SUPABASE_SERVICE_ROLE'));
 assert.ok(!helper.includes('getPublicUrl'));
});
test('both group routes share real photo/video uploads and actual media rendering',()=>{
 assert.ok(app.includes('onUploadMedia={uploadChatMedia}'));
 assert.ok(joined.includes('onUploadMedia={sendUploadedMedia}'));
 assert.ok(chat.includes('accessibilityLabel="Attach photo or video"'));
 assert.ok(chat.includes('<GroupMediaBubble186 messageId={item.id}'));
 assert.ok(mediaBubble.includes('accessibilityLabel="Shared group photo"'));
 assert.ok(mediaBubble.includes('accessibilityLabel="Open shared video"'));
 assert.ok(chat.includes('accessibilityLabel="Remove group media"'));
});
test('review toggle does NOT falsely claim automatic visual classification',()=>{
 assert.ok(chat.includes('It does not automatically detect inappropriate content.'));
 assert.ok(sql.includes("v_status:=case when v_chat.review_media then 'pending' else 'visible' end"));
 assert.ok(sql.includes("p_action='approve'"));
 assert.ok(chat.includes('accessibilityLabel="Approve group media"'));
 assert.ok(backend.includes("rpc('group_media_moderate'"));
});

test('iPhone MOV video resolves QuickTime MIME and uses private raw upload',()=>{
 const helper=read('../groupMedia.ts');
 // v123 resolves MIME in groupMediaValidation rather than hardcoding MOV
 // in the upload transport; test the actual resolver and its wiring.
 assert.equal(galleryVideoMime(null,'clip.MOV','file:///tmp/clip.mov'),'video/quicktime');
 assert.equal(galleryVideoMime('video/quicktime','old.MOV','file:///tmp/cache'),'video/quicktime');
 assert.equal(galleryVideoMime('video/quicktime','old.MOV','file:///export.mp4'),'video/mp4');
 assert.ok(helper.includes('galleryVideoMime(asset.mimeType,asset.fileName,asset.uri)'));
 assert.ok(helper.includes("'Content-Type':media.mime"));
 assert.ok(helper.includes("/media/raw"));
 assert.ok(helper.includes("Authorization:'Bearer '+token"));
 assert.ok(!helper.includes("public/"));
});
