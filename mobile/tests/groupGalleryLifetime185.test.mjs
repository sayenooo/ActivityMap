import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {isActiveGroupGalleryScope185} from '../groupGalleryLifetime185.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const helper=read('../groupGalleryLifetime185.ts');
const valid={mounted:true,foreground:true,expectedActivityId:'group-A',
  expectedAuthToken:'account-A',currentActivityId:'group-A',currentAuthToken:'account-A'};
const picker=group.slice(group.indexOf('  async function chooseGroupUpload(){'),
  group.indexOf('  const stagedGalleryVisible182='));
const queue=group.slice(group.indexOf('  async function sendStagedGallery182(){'),
  group.indexOf('  function confirmGalleryPilot123(){'));

test('v185 only mounted, foreground, same-chat authenticated batches may continue',()=>{
 assert.equal(isActiveGroupGalleryScope185(valid),true);
 for(const change of [
   {mounted:false},{foreground:false},
   {expectedActivityId:''},{expectedAuthToken:''},
   {currentActivityId:'group-B'},{currentAuthToken:'account-B'},
   {currentActivityId:undefined},{currentAuthToken:undefined},
 ])assert.equal(isActiveGroupGalleryScope185({...valid,...change}),false,
   JSON.stringify(change));
});

test('v185 both group entry points supply the real foreground state',()=>{
 assert.ok(app.includes('userId={userId} isForeground={isForeground} chat={verifiedChat229}'));
 assert.ok(joined.includes('userId={userId} isForeground={isForeground} chat={verifiedChat118}'));
 assert.ok(group.includes('isForeground: boolean;'));
 assert.ok(group.includes('title, userId, isForeground, chat, messages'));
});

test('v185 unmount cleanup halts the rest of the queue and suppresses stale UI updates',()=>{
 assert.ok(group.includes('const galleryMounted185=useRef(false)'));
 assert.ok(group.includes('galleryMounted185.current=true;'));
 assert.ok(group.includes('galleryMounted185.current=false;'));
 assert.ok(group.includes('revision:gallerySession212.current.revision+1'));
 assert.ok(queue.includes('mounted:galleryMounted185.current'));
 assert.ok(queue.includes('if(!isCurrent184())return;'));
 assert.ok(queue.includes('if(galleryMounted185.current&&'));
 assert.ok(queue.includes('currentGroupSend202(startedRevision212,gallerySession212.current)'));
 assert.ok(queue.includes('setUploadBusyRevision212(null);setGalleryProgress184(0);'));
 assert.ok(queue.includes('if(isCurrent184())setGalleryProgress184(confirmed184);'));
 assert.ok(!queue.includes('Promise.all('));
});

test('v185 leaving foreground prevents opening and continuing photo selection',()=>{
 assert.ok(group.includes("useEffect(()=>{if(!isForeground)setStagedGallery182(null);},[isForeground])"));
 assert.ok(picker.includes("chat.status!=='ACTIVE'||!isForeground||"));
 assert.ok(picker.includes('!galleryMounted185.current||'));
 assert.ok(picker.includes('!currentGroupSend202(startedRevision212,gallerySession212.current)'));
 assert.match(queue,/chat\.status!=='ACTIVE'\|\|!isForeground\|\|\s*selection\.sessionRevision212!==gallerySession212\.current\.revision\)return;/);
 assert.ok(queue.includes('foreground:galleryRuntime184.current.foreground'));
 assert.ok(group.includes('const stagedGalleryVisible182=isForeground&&!!stagedGallery182'));
});

test('v185 permissions and group closure are rechecked after the picker and before each upload',()=>{
 assert.ok(picker.includes("galleryRuntime184.current.status!=='ACTIVE'"));
 assert.ok(picker.includes('galleryRuntime184.current.allowPhotos,galleryRuntime184.current.allowVideos'));
 assert.ok(queue.includes("galleryRuntime184.current.status!=='ACTIVE'"));
 assert.ok(queue.includes('galleryRuntime184.current.allowPhotos,galleryRuntime184.current.allowVideos'));
 assert.ok(queue.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(queue.indexOf('if(!isCurrent184())return;')<
   queue.indexOf('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(queue.includes('Remaining attachments were not sent'));
});

test('v185 user and token switches still fail closed',()=>{
 assert.ok(group.includes("setStagedGallery182(null);setGalleryNotice182('');}"));
 assert.ok(group.includes('[activityId,userId,authToken,isForeground,chat.status]);'));
 assert.ok(queue.includes('expectedActivityId:selection.activityId'));
 assert.ok(queue.includes('expectedAuthToken:selection.authToken'));
 assert.ok(queue.includes('currentActivityId:galleryOwner123.current.activityId'));
 assert.ok(queue.includes('currentAuthToken:galleryOwner123.current.authToken'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('AsyncStorage'));
});

test('v185 guard and chat TSX syntax still parse',()=>{
 for(const [name,source,kind] of [
   ['groupGalleryLifetime185.ts',helper,ts.ScriptKind.TS],
   ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
   const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
