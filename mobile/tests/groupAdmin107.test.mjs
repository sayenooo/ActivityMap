import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canAssignGroupAdmin107,canRemoveGroupMember107,groupRoleLabel107}
 from '../groupAdmin107.ts';
import {verifiedMemberFromDirectory} from '../memberProfile.ts';
import {filterActivityPeople68} from '../activityPeopleSearch68.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx'),main=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261119_group_admin_moderation_v107.sql');
const helper=read('../groupAdmin107.ts');
const organizer={user_id:'owner',display_name:'Owner',role:'Organizer'};
const admin={user_id:'admin',display_name:'Delegate',role:'Admin'};
const member={user_id:'member',display_name:'Participant',role:'Participant'};

test('v107 organizer is always admin; owner can promote eligible members',()=>{
 assert.equal(canAssignGroupAdmin107(true,'owner',member),true);
 assert.equal(canAssignGroupAdmin107(true,'owner',admin),true);
 assert.equal(canAssignGroupAdmin107(false,'admin',member),false);
 assert.equal(canAssignGroupAdmin107(true,'owner',organizer),false);
 assert.equal(canAssignGroupAdmin107(true,'owner',{...member,user_id:'owner'}),false);
});
test('v107 delegated admins can remove members but never other admins or organizer',()=>{
 assert.equal(canRemoveGroupMember107(true,false,'admin',member),true);
 assert.equal(canRemoveGroupMember107(true,false,'admin',admin),false);
 assert.equal(canRemoveGroupMember107(true,false,'admin',organizer),false);
 assert.equal(canRemoveGroupMember107(true,false,'admin',{...member,user_id:'admin'}),false);
});
test('v107 organizer can remove delegated admin, not self or organizer',()=>{
 assert.equal(canRemoveGroupMember107(true,true,'owner',admin),true);
 assert.equal(canRemoveGroupMember107(true,true,'owner',member),true);
 assert.equal(canRemoveGroupMember107(true,true,'owner',organizer),false);
 assert.equal(canRemoveGroupMember107(false,true,'owner',member),false);
});
test('v107 role names are safe and member profiles accept Admin',()=>{
 assert.equal(groupRoleLabel107('Organizer'),'Organizer · Owner');
 assert.equal(groupRoleLabel107('Admin'),'Group admin');
 assert.equal(groupRoleLabel107('Participant'),'Member');
 assert.equal(verifiedMemberFromDirectory([admin],'admin')?.role,'Admin');
 assert.equal(verifiedMemberFromDirectory([{...admin,role:'Superuser'}],'admin'),null);
});
test('v107 Admin people tab is restricted to verified role',()=>{
 const rows=[organizer,admin,member,{...member,user_id:'fake',role:'Hacker'}];
 assert.deepEqual(filterActivityPeople68(rows,'','Admin').map(x=>x.user_id),['admin']);
 assert.deepEqual(filterActivityPeople68(rows,'','Organizer').map(x=>x.user_id),['owner']);
});
test('v107 UI assigns roles only with organizer flag from trusted settings RPC',()=>{
 assert.ok(screen.includes('groupSettings?.is_organizer'));
 assert.ok(screen.includes('canAssignGroupAdmin107'));
 assert.ok(screen.includes("'/admin'"));
 assert.ok(screen.includes("authToken,'PUT',{admin}"));
 assert.ok(screen.includes('Make group admin'));
 assert.ok(screen.includes('Remove admin role'));
});
test('v107 UI only removes verified selected member with confirmation',()=>{
 assert.ok(screen.includes('canRemoveGroupMember107'));
 assert.ok(screen.includes("Alert.alert('Remove member?'"));
 assert.ok(screen.includes("authToken,'DELETE'"));
 assert.ok(screen.includes('setMembers(old=>old.filter'));
 assert.ok(screen.includes('Remove from group'));
});
test('v107 admin-only settings have read-only state for ordinary participants',()=>{
 assert.ok(screen.includes('disabled={!groupSettings.can_manage||groupBusy}'));
 assert.ok(screen.includes('groupSettings.can_manage && <Pressable'));
 assert.ok(screen.includes('Member · View group rules'));
 assert.ok(screen.includes('Manage roles from Members'));
});
test('v107 any server-confirmed nondeleted message can be pinned by a moderator',()=>{
 // v181 shows Pin directly in the anchored message menu when the moderator is authorized.
 // Keep the moderator + confirmed + nondeleted checks; only the JSX formatting changed.
 assert.ok(screen.includes("groupSettings?.can_manage&&!actionMessage.deleted_at&&!actionMessage.id.startsWith('local-')&&"));
 assert.ok(screen.includes('<View style={styles.actionExtraGrid129}>'));
 assert.ok(!screen.includes('accessibilityLabel="More group message actions"'));
 assert.ok(screen.includes('onPress={()=>void changePin(groupSettings.pinned_message_id===actionMessage.id?null:actionMessage.id)}'));
 assert.ok(screen.includes("groupSettings.pinned_message_id===actionMessage.id?'Unpin message':'Pin message'"));
 assert.ok(sql.includes('m.id=p_message_id and m.chat_id=v_chat_id'));
 assert.ok(sql.includes('private.group_chat_moderator107(p_activity_id)'));
 assert.ok(sql.includes('m.deleted_at is null'));
});
test('v107 trigger prevents silent rejoin after admin removal',()=>{
 assert.ok(sql.includes('create trigger group_chat_no_rejoin107'));
 assert.ok(sql.includes('before insert or update of left_at on public.participations'));
 assert.ok(sql.includes("raise exception 'removed from this activity'"));
 assert.ok(sql.includes('insert into public.group_chat_removals'));
 assert.ok(sql.includes('update public.participations set left_at=now()'));
 assert.ok(sql.includes('group_chat_allow_rejoin107'));
});
test('v107 nonorganizer admins cannot grant moderator roles or remove peers',()=>{
 assert.ok(sql.includes('v_actor<>v_organizer'));
 assert.ok(sql.includes("raise exception 'only organizer may remove an admin'"));
 assert.ok(sql.includes('p_target_id=v_organizer'));
 assert.ok(sql.includes("raise exception 'organizer required'"));
});
test('v107 private group moderation tables are RLS enabled with no direct client grants',()=>{
 assert.ok(sql.includes('alter table public.group_chat_admins enable row level security'));
 assert.ok(sql.includes('alter table public.group_chat_removals enable row level security'));
 assert.ok(sql.includes('revoke all on public.group_chat_admins,public.group_chat_removals'));
 assert.ok(sql.includes('set search_path='));
 assert.ok(sql.includes('grant execute on function public.group_chat_set_admin107'));
});
test('v107 read-only participant cannot edit group settings',()=>{
 assert.ok(sql.includes("if not v_admin then raise exception 'admin required to edit settings'"));
 assert.ok(sql.includes("'can_manage',v_admin"));
 assert.ok(sql.includes("'is_organizer',coalesce(v_owner,false)"));
});
test('v107 removed user list exposes only IDs and display names',()=>{
 assert.ok(sql.includes('group_chat_removed_members107'));
 assert.ok(sql.includes("u.raw_user_meta_data->>'display_name'"));
 assert.ok(!sql.includes("->>'email'"));
 assert.ok(main.includes('def removed_activity_group_members'));
 assert.ok(main.includes("response.headers['Cache-Control'] = 'private, no-store'"));
});
test('v107 moderated media access and approve path support delegated admins',()=>{
 assert.ok(sql.includes('create or replace function public.group_media_moderate'));
 assert.ok(sql.includes('private.group_chat_moderator107(p_activity_id)'));
 assert.ok(sql.includes('private.chat_media_can_read'));
 assert.ok(sql.includes('create or replace function public.group_media_fetch'));
});
test('v107 modern group chat controls have clear accessible labels',()=>{
 for(const item of ['View removed group members','Make group admin',
   'Remove admin role','Allow rejoin','Remove from group','Group settings'])
  assert.ok(screen.includes(item),item);
 assert.ok(screen.includes('moderationCard107'));
 assert.ok(screen.includes('memberModeration107'));
 assert.ok(screen.includes('adminRoleBadge107'));
});
test('v107 new TS and TSX files parse without diagnostics',()=>{
 for(const [name,source,kind] of [
   ['groupAdmin107.ts',helper,ts.ScriptKind.TS],
   ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
