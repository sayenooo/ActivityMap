import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sizeWithinLimit,isValidGroupMedia} from '../groupMediaValidation.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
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
 assert.ok(chat.includes("accessibilityLabel={groupSettings.pinned_message_id===item.id?'Unpin message':'Pin message'}"));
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
 assert.equal(sizeWithinLimit(3000001,'photo'),false);
 assert.equal(sizeWithinLimit(15000001,'video'),false);
 assert.equal(isValidGroupMedia({kind:'photo',status:'pending'}),true);
 assert.equal(isValidGroupMedia({kind:'video',status:'removed'}),true);
 assert.equal(isValidGroupMedia({kind:'svg',status:'visible'}),false);
});
test('Expo media picker only sends authenticated multipart through HTTPS API',()=>{
 const helper=read('../groupMedia.ts');
 assert.ok(helper.includes("ImagePickerAsset"));
 assert.ok(helper.includes("new FormData()"));
 assert.ok(helper.includes("new File(asset.uri)"));
 assert.ok(helper.includes("prepareGalleryPhoto(asset)"));
 assert.ok(helper.includes("ImageManipulator.SaveFormat.JPEG"));
 assert.ok(helper.includes("form.append('upload',nativeFile,filename)"));
 assert.ok(helper.includes("expoFetch(BASE_URL+"));
 assert.ok(!helper.includes('as unknown as Blob'));
 assert.ok(!helper.includes("form.append('upload',{"), 'never use unsupported RN URI multipart parts');
 assert.ok(helper.includes("Authorization:'Bearer '+token"));
 assert.ok(helper.includes("method:'POST'"));
 assert.ok(!helper.includes('SUPABASE_SERVICE_ROLE'));
 assert.ok(!helper.includes('getPublicUrl'));
});
test('both group routes share real photo/video uploads and actual media rendering',()=>{
 assert.ok(app.includes('onUploadMedia={uploadChatMedia}'));
 assert.ok(joined.includes('onUploadMedia={sendUploadedMedia}'));
 assert.ok(chat.includes('accessibilityLabel="Attach photo or video"'));
 assert.ok(chat.includes('accessibilityLabel="Shared group photo"'));
 assert.ok(chat.includes('accessibilityLabel="Open shared video"'));
 assert.ok(chat.includes('accessibilityLabel="Remove group media"'));
});
test('review toggle does NOT falsely claim automatic visual classification',()=>{
 assert.ok(chat.includes('It does not automatically detect inappropriate content.'));
 assert.ok(sql.includes("v_status:=case when v_chat.review_media then 'pending' else 'visible' end"));
 assert.ok(sql.includes("p_action='approve'"));
 assert.ok(chat.includes('accessibilityLabel="Approve group media"'));
 assert.ok(backend.includes("rpc('group_media_moderate'"));
});

test('iPhone MOV video is accepted only through a private authenticated upload',()=>{
 const helper=read('../groupMedia.ts');
 assert.ok(helper.includes("'video/quicktime'"));
 assert.ok(helper.includes("'activity-video.mov'"));
 assert.ok(!helper.includes("public/"));
});
