import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleMemberProfile219,profileActionLocked219,releaseProfileAction219,profileStatusFresh219}
 from '../memberProfileScope219.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const helper=read('../memberProfileScope219.ts');
const profile=chat.slice(chat.indexOf('const profileScope219='),chat.indexOf('const writable = chat.status'));
const a={scope:'0|member-A',revision:0};
const b=nextGroupSendOwner202(a,'0|member-B');
const back=nextGroupSendOwner202(b,a.scope);
const privateBio={bio:'member A private bio',avatar_version:'v1'};
test('current authorized bio and avatar are visible',()=>{
 assert.strictEqual(visibleMemberProfile219({revision:0,value:privateBio},0,null),privateBio);
});
test('first frame of member B never renders member A bio',()=>{
 assert.equal(visibleMemberProfile219({revision:0,value:privateBio},b.revision,null),null);
});
test('A-B-A cannot resurrect previous member A avatar',()=>{
 assert.equal(visibleMemberProfile219({revision:0,value:privateBio},back.revision,null),null);
 assert.equal(currentGroupSend202(a.revision,back),false);
});
test('group/account/token/foreground owner change masks profile',()=>{
 const state={revision:0,value:privateBio};
 for(const scope of ['1|member-A','2|member-A','3|member-A']){
  const newer=nextGroupSendOwner202(a,scope);
  assert.equal(visibleMemberProfile219(state,newer.revision,null),null);
 }
});
test('stale friendship and button state is hidden before effects',()=>{
 const old={revision:0,value:{status:'friends',error:'',busy:true}};
 assert.deepEqual(visibleMemberProfile219(old,b.revision,{status:null,error:'',busy:false}),
 {status:null,error:'',busy:false});
});
test('malformed revision fails closed',()=>{
 for(const r of [-1,Infinity,NaN,1.5,undefined,null,'0']){
  assert.equal(visibleMemberProfile219({revision:0,value:'private'},r,null),null);
 }
});
test('rapid double friendship taps are locked before React update',()=>{
 assert.equal(profileActionLocked219({revision:4,memberId:'member-A'},4),true);
});
test('old member action lock never blocks newly selected member',()=>{
 assert.equal(profileActionLocked219({revision:4,memberId:'member-A'},5),false);
});
test('old request completion cannot unlock member B action',()=>{
 const pending={revision:5,memberId:'member-B'};
 assert.strictEqual(releaseProfileAction219(pending,4,'member-A'),pending);
});
test('same revision wrong member cannot release another member action',()=>{
 const pending={revision:5,memberId:'member-B'};
 assert.strictEqual(releaseProfileAction219(pending,5,'member-A'),pending);
});
test('exact action owner releases lock',()=>{
 assert.deepEqual(releaseProfileAction219({revision:5,memberId:'member-B'},5,'member-B'),
 {revision:5,memberId:null});
});
test('profile revision includes authorized members directory and selected person',()=>{
 assert.ok(profile.includes('memberOwner214.current.revision'));
 assert.ok(profile.includes("membersOpen?selectedMember?.user_id??'':''"));
 assert.ok(profile.includes('profileOwner219.current=nextGroupSendOwner202('));
 assert.ok(profile.includes('const currentProfile219=visibleMemberProfile219('));
});
test('bio updates are protected after request and on foreground switches',()=>{
 assert.ok(profile.includes('socialLoader.current(verifiedId)'));
 assert.ok(profile.includes('profileCurrent219(startedRevision219,verifiedId)'));
 assert.ok(profile.includes('social:profile'));
 assert.ok(profile.includes('socialLoading:false'));
});
test('friendship fetch is owner-scoped and never renders stale controls',()=>{
 assert.ok(profile.includes('friendStatusLoader.current(verifiedId)'));
 assert.ok(profile.includes('friendForId:verifiedId,friendship:result'));
 assert.ok(profile.includes('friendship:null,friendForId:null,friendLoading:shouldLoad'));
});
test('native block and friend actions are single-flight and member-scoped',()=>{
 assert.ok(profile.includes("!beginProfileAction219(revision,verifiedId))return;"));
 assert.ok(profile.includes('profileActionLocked219(profileActionLock219.current,revision)'));
 assert.ok(profile.includes('finishProfileAction219(revision,verifiedId)'));
 assert.ok(profile.includes("api<Friendship>('/me/blocks/action',authToken,'POST'"));
});
test('late errors are scoped to original person and group',()=>{
 assert.ok(profile.includes('if(profileCurrent219(revision,verifiedId))'));
 assert.ok(profile.includes('friendTargetRef.current === verifiedId'));
 assert.ok(profile.includes('updateProfile219(revision,{busy:false})'));
});
test('report submission from a previous profile is prevented before API',()=>{
 assert.ok(profile.includes('friendTargetRef.current !== verifiedId'));
 assert.ok(profile.includes('!profileCurrent219(revision,verifiedId)'));
});
test('profile header and private photo still use authorized member identity',()=>{
 assert.ok(chat.includes('socialProfile={sharedSocial} loadingBio={sharedBioLoading}'));
 assert.ok(chat.includes('friendship={friendForId === selectedMember.user_id ? friendship : null}'));
 assert.ok(chat.includes('hasAvatar(sharedSocial?.avatar_version)'));
});
test('helper is pure, without storage, networking or identity guessing',()=>{
 for(const token of ['fetch(','api(','AsyncStorage','SecureStore','authToken','setTimeout('])
  assert.equal(helper.includes(token),false,token);
});
test('TypeScript and TSX source parse cleanly',()=>{
 for(const [file,text,kind] of [
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
  ['memberProfileScope219.ts',helper,ts.ScriptKind.TS],
 ]){
  const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(x=>
   ts.flattenDiagnosticMessageText(x.messageText,' ')),[],file);
 }
});

test('confirmed friendship mutation supersedes a pending GET ticket',()=>{
 const pending={revision:3,serial:1};
 const afterWrite={revision:3,serial:2};
 assert.equal(profileStatusFresh219(pending,afterWrite),false);
});
test('only newest profile read ticket can refresh status',()=>{
 assert.equal(profileStatusFresh219({revision:3,serial:2},{revision:3,serial:2}),true);
 assert.equal(profileStatusFresh219({revision:2,serial:2},{revision:3,serial:2}),false);
});
test('friendship read callbacks and action start share invalidation ticket',()=>{
 assert.ok(profile.includes('friendStatusReadEpoch219.current={'));
 assert.ok(profile.includes('profileStatusFresh219(readTicket219,friendStatusReadEpoch219.current)'));
 assert.ok(profile.includes('if(isCurrentRead219())'));
 assert.ok(profile.includes('friendLoading:false'));
});
