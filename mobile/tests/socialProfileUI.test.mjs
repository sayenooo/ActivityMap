import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const profile=readFileSync(new URL('../ProfilePanel.tsx',import.meta.url),'utf8');
const card=readFileSync(new URL('../MemberProfileCard.tsx',import.meta.url),'utf8');
const chat=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const joined=readFileSync(new URL('../JoinedChatPanel.tsx',import.meta.url),'utf8');
const api=readFileSync(new URL('../../backend/app/main.py',import.meta.url),'utf8');
const schema=readFileSync(new URL('../../backend/app/schemas.py',import.meta.url),'utf8');
const sql=readFileSync(new URL('../../database/updates/20261117_social_profiles.sql',import.meta.url),'utf8');

test('bio editing requires an explicit user opt-in with private default',()=>{
 assert.ok(profile.includes('Edit About me'));
 assert.ok(profile.includes('Save About me'));
 assert.ok(profile.includes('Switch accessibilityLabel="Share About me with activity members"'));
 assert.ok(profile.includes('value={shareDraft} onValueChange={setShareDraft}'));
 assert.ok(profile.includes('socialProfile.is_shared'));
 assert.ok(profile.includes('Private · only you can see your bio'));
 assert.ok(profile.includes('onSaveSocial({ bio: normalizeBio(bioDraft), is_shared: shareDraft })'));
 assert.ok(profile.includes('onSaveUsername(value)'));
 assert.ok(profile.includes('onSaveName(value)'));
});

test('private social profile data belongs to the currently authenticated account',()=>{
 assert.ok(app.includes("api<SocialProfile>('/me/social-profile', token)"));
 assert.ok(app.includes("api<SocialProfile>('/me/social-profile', token, 'PUT', value)"));
 assert.ok(app.includes('setSocialProfile(null)'));
 assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
 assert.ok(app.includes('socialProfile={socialProfile} onSaveSocial={saveSocialProfile}'));
 assert.ok(api.includes("response.headers['Cache-Control'] = 'no-store'"));
 assert.ok(api.includes("'user_id': user.id"));
 assert.ok(schema.includes('class SocialProfileUpdate(Request)'));
 assert.ok(!profile.includes('AsyncStorage'));
});

test('chat fetches social information only after checking the member directory',()=>{
 assert.ok(chat.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
 assert.ok(chat.includes('const verifiedId = membersOpen ? selectedMember?.user_id : null;'));
 assert.ok(chat.includes('socialLoader.current(verifiedId)'));
 assert.ok(chat.includes('<MemberProfileCard member={selectedMember}'));
 assert.ok(chat.includes('socialProfile={sharedSocial} loadingBio={sharedBioLoading}'));
 assert.ok(joined.includes('onLoadSocialProfile={memberId => request<SharedSocialProfile>'));
 assert.ok(app.includes('onLoadSocialProfile={memberId => api<SharedSocialProfile>'));
 assert.ok(card.includes('visibleMemberBio(socialProfile)'));
 assert.ok(card.includes('No shared introduction yet.'));
 assert.ok(!card.includes('member.email'));
 assert.ok(!card.includes('member.phone'));
});

test('SQL grants no anonymous social-profile reads and limits member bio to same-chat authorization',()=>{
 assert.ok(sql.includes('default false'));
 assert.ok(sql.includes('enable row level security'));
 assert.ok(sql.includes('revoke all on table public.social_profiles from public, anon, authenticated'));
 assert.ok(sql.includes('social_profiles_read_self'));
 assert.ok(sql.includes('social_profiles_insert_self'));
 assert.ok(sql.includes('social_profiles_update_self'));
 assert.ok(sql.includes('not private.chat_readable(p_activity_id)'));
 assert.ok(sql.includes('p.left_at is null'));
 assert.ok(sql.includes('sp.is_shared = true'));
 assert.ok(sql.includes('revoke all on function public.activity_member_social_profile(uuid,uuid)'));
 assert.ok(sql.includes('grant execute on function public.activity_member_social_profile(uuid,uuid)'));
 assert.ok(!sql.includes('raw_user_meta_data'));
 assert.ok(!sql.includes('service_role'));
});

test('social endpoints contain no public global browse or arbitrary UUID edits',()=>{
 assert.ok(api.includes("@app.get('/api/v1/me/social-profile')"));
 assert.ok(api.includes("@app.put('/api/v1/me/social-profile')"));
 assert.ok(api.includes("@app.get('/api/v1/activities/{activity_id}/members/{member_id}/social-profile')"));
 assert.ok(api.includes("rpc('activity_member_social_profile'"));
 assert.ok(!api.includes("@app.get('/api/v1/social/people')"));
});
