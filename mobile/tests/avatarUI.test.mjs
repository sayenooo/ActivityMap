import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasAvatar } from '../socialProfile.ts';

const profile=readFileSync(new URL('../ProfilePanel.tsx',import.meta.url),'utf8');
const card=readFileSync(new URL('../MemberProfileCard.tsx',import.meta.url),'utf8');
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const chat=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const joined=readFileSync(new URL('../JoinedChatPanel.tsx',import.meta.url),'utf8');
const backend=readFileSync(new URL('../../backend/app/main.py',import.meta.url),'utf8');
const sql=readFileSync(new URL('../../database/updates/20261117_private_profile_avatars.sql',import.meta.url),'utf8');

test('only a positive safe server version displays a private photo',()=>{
 assert.equal(hasAvatar(undefined),false);
 assert.equal(hasAvatar(null),false);
 assert.equal(hasAvatar(0),false);
 assert.equal(hasAvatar(-1),false);
 assert.equal(hasAvatar(Infinity),false);
 assert.equal(hasAvatar(42),true);
});

test('Expo photo picker uses scoped gallery selection and removes EXIF upstream',()=>{
 assert.ok(profile.includes("import * as ImagePicker from 'expo-image-picker'"));
 assert.ok(profile.includes("ImagePicker.launchImageLibraryAsync({"));
 assert.ok(profile.includes("mediaTypes: ['images']"));
 assert.ok(profile.includes("allowsEditing: true"));
 assert.ok(profile.includes("base64: true, exif: false"));
 assert.ok(profile.includes("onUploadAvatar(asset.base64)"));
 assert.ok(profile.includes("accessibilityLabel=\"Choose profile photo\""));
 assert.ok(profile.includes("accessibilityLabel=\"Remove profile photo\""));
 assert.ok(backend.includes("ImageOps.exif_transpose(source).convert('RGB')"));
 assert.ok(backend.includes("cleaned.save(out, format='JPEG'"));
});

test('owner image URL and member image URL require a bearer header',()=>{
 assert.ok(profile.includes("uri: `${BASE_URL}/api/v1/me/avatar?uid=${encodeURIComponent(userId ?? '')}&v=${socialProfile?.avatar_version}`"));
 assert.ok(profile.includes("headers: { Authorization: `Bearer ${authToken}` }"));
 assert.ok(card.includes("headers: {Authorization: `Bearer ${avatarToken}`}"));
 assert.ok(chat.includes('hasAvatar(sharedSocial?.avatar_version)'));
 assert.ok(chat.includes('authToken={token}')===false);
 assert.ok(joined.includes('authToken={token}'));
 assert.ok(app.includes('authToken={token}'));
 assert.ok(card.includes('Member initials avatar'));
});

test('photo sharing requires independent explicit opt-in and cannot change a foreign owner id',()=>{
 assert.ok(profile.includes('accessibilityLabel="Share profile photo with activity members"'));
 assert.ok(profile.includes('avatar_is_shared: value'));
 const ownerUpload = backend.slice(
   backend.indexOf("def upload_own_avatar("), backend.indexOf("@app.delete('/api/v1/me/avatar')")
 );
 const ownerDelete = backend.slice(
   backend.indexOf("def delete_own_avatar("), backend.indexOf("@app.get('/api/v1/me/avatar')")
 );
 assert.ok(ownerUpload.includes("'user_id': user.id"));
 assert.ok(ownerDelete.includes("'user_id': user.id"));
 assert.ok(!ownerUpload.includes('payload.user_id'));
 assert.ok(!ownerDelete.includes('payload.user_id'));
 // Other features (e.g. NFC enrollment) legitimately accept a target user ID.
 assert.ok(backend.includes("rpc('activity_member_social_profile'"));
 assert.ok(backend.includes("avatar_version"));
 assert.ok(sql.includes('avatar_is_shared boolean not null default false'));
 assert.ok(sql.includes('sp.avatar_is_shared = true'));
 assert.ok(sql.includes('sp.avatar_version > 0'));
});

test('bucket is private and file permissions remain owner scoped',()=>{
 assert.ok(sql.includes("values ('activitymap-private-avatars', 'activitymap-private-avatars', false, 1000000"));
 assert.ok(sql.includes("activitymap_avatar_upload_own"));
 assert.ok(sql.includes("activitymap_avatar_delete_own"));
 assert.ok(sql.includes("activitymap_avatar_update_own"));
 assert.ok(sql.includes("activitymap_avatar_read_authorized"));
 assert.ok(sql.includes("private.chat_readable(a.id)"));
 assert.ok(sql.includes("p.left_at is null"));
 assert.ok(sql.includes("revoke all on function private.activity_avatar_readable(text)"));
 assert.ok(!sql.includes("to anon;"));
 assert.ok(!sql.includes("create policy public_photo"));
});

test('photo operations do not expose Supabase keys or public URLs to the client',()=>{
 assert.ok(backend.includes("new_client(user.token)"));
 assert.ok(backend.includes("'Authorization': 'Bearer ' + jwt"));
 assert.ok(backend.includes("'Cache-Control': 'private, no-store'"));
 assert.ok(backend.includes("'X-Content-Type-Options': 'nosniff'"));
 assert.ok(!profile.includes('SUPABASE_ANON_KEY'));
 assert.ok(!card.includes('SUPABASE_ANON_KEY'));
});

test('profile photo upload is visible immediately instead of falsely marked coming soon',()=>{
 const hero=profile.slice(profile.indexOf('<View style={styles.profileHero}>'),
   profile.indexOf('<View style={styles.stats}>'));
 assert.ok(hero.includes('accessibilityLabel="Add or change profile photo"'),
   'add or change photo button must be visible at the top of Profile');
 assert.ok(hero.includes("onPress={() => void chooseProfilePhoto()}"));
 assert.ok(hero.includes("'+ Add profile photo'"));
 assert.ok(profile.includes('accessibilityLabel="Choose profile photo"'),
   'full photo controls remain below the header');
 assert.ok(!profile.includes('Profile photos are planned for a later version.'),
   'never display outdated coming-soon copy for shipped functionality');
});
