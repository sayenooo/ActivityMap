import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const owner=(scope,revision=0)=>({scope,revision});
const picker=group.slice(group.indexOf('  async function chooseGroupUpload(){'),
  group.indexOf('  const stagedGalleryVisible182='));
const queue=group.slice(group.indexOf('  async function sendStagedGallery182(){'),
  group.indexOf('  function confirmGalleryPilot123(){'));
const confirm=group.slice(group.indexOf('  function confirmGalleryPilot123(){'),
  group.indexOf('  async function openGroupVideo('));

test('v212 a native picker opened in A cannot stage media after A to B',()=>{
  const a=owner('A|user|token|foreground|ACTIVE');
  const b=nextGroupSendOwner202(a,'B|user|token|foreground|ACTIVE');
  assert.equal(currentGroupSend202(a.revision,b),false);
});

test('v212 A to B to A rejects native picker results from the first A',()=>{
  const a=owner('A|user|token|foreground|ACTIVE');
  const b=nextGroupSendOwner202(a,'B|user|token|foreground|ACTIVE');
  const again=nextGroupSendOwner202(b,a.scope);
  assert.equal(again.scope,a.scope);
  assert.equal(again.revision,2);
  assert.equal(currentGroupSend202(a.revision,again),false);
});

test('v212 account token foreground and read-only transitions expire gallery sessions',()=>{
  const start=owner('event|person|jwt|foreground|ACTIVE',4);
  for(const scope of [
    'event|newPerson|jwt|foreground|ACTIVE',
    'event|person|newJwt|foreground|ACTIVE',
    'event|person|jwt|background|ACTIVE',
    'event|person|jwt|foreground|READ_ONLY',
  ]){
    const changed=nextGroupSendOwner202(start,scope);
    assert.equal(currentGroupSend202(start.revision,changed),false);
  }
});

test('v212 picker starts a synchronous current-session lock before opening native Photos',()=>{
  assert.ok(picker.includes('gallerySession212.current.scope!==gallerySessionScope212'));
  assert.ok(picker.includes('uploadLockedNow212()||uploadBusy||busy||'));
  assert.ok(picker.includes('const startedRevision212=gallerySession212.current.revision;'));
  assert.ok(picker.includes('uploadInFlight123.current={revision:startedRevision212,active:true};'));
  assert.ok(picker.indexOf('uploadInFlight123.current={revision:startedRevision212,active:true};')<
    picker.indexOf('await ImagePicker.launchImageLibraryAsync('));
});

test('v212 picker ignores native completion from an old group and old account',()=>{
  assert.ok(picker.includes('!currentGroupSend202(startedRevision212,gallerySession212.current)'));
  assert.ok(picker.includes('galleryOwner123.current.activityId!==owner123.activityId'));
  assert.ok(picker.includes('galleryOwner123.current.authToken!==owner123.authToken'));
  assert.ok(picker.includes('setStagedGallery182({...owner123,sessionRevision212:startedRevision212,'));
});

test('v212 the staged photo review never shows another group pending files',()=>{
  for(const marker of [
    'sessionRevision212:number;',
    'stagedGallery182.sessionRevision212===gallerySession212.current.revision',
    'stagedGallery182.activityId===activityId',
    'stagedGallery182.authToken===authToken',
    "chat.status==='ACTIVE'",
    'selection.sessionRevision212!==gallerySession212.current.revision)return;',
  ])assert.ok(group.includes(marker),marker);
});

test('v212 user may begin a new upload without waiting for an old group network callback',()=>{
  assert.ok(group.includes('const uploadLockedNow212=()=>uploadInFlight123.current.active&&'));
  assert.ok(group.includes('uploadInFlight123.current.revision===gallerySession212.current.revision;'));
  assert.ok(group.includes('const uploadBusy=uploadBusyRevision212===gallerySession212.current.revision||galleryUploadLocked212;'));
  assert.ok(queue.includes('uploadInFlight123.current={revision:startedRevision212,active:true};'));
});

test('v212 rapid same-frame taps read the live lock before React can rerender',()=>{
  const section=group.slice(group.indexOf('const uploadLockedNow212='),
    group.indexOf('const galleryMounted185='));
  assert.ok(section.includes('uploadInFlight123.current.active&&'));
  assert.ok(section.includes('uploadInFlight123.current.revision===gallerySession212.current.revision'));
  assert.ok(group.includes('const galleryUploadLocked212=uploadLockedNow212();'));
  assert.ok(picker.includes('uploadLockedNow212()||uploadBusy||busy||'));
  assert.ok(queue.includes('uploadLockedNow212()||uploadBusy||busy||'));
  for(const source of [picker,queue])
    assert.ok(source.indexOf('uploadLockedNow212()')<
      source.indexOf('uploadInFlight123.current={revision:startedRevision212,active:true};'));
});

test('v212 multi-file queue checks session between every authorized upload',()=>{
  assert.ok(queue.includes('currentGroupSend202(startedRevision212,gallerySession212.current)&&'));
  assert.ok(queue.includes('if(!isCurrent184())return;'));
  assert.ok(queue.includes('if(galleryRuntime184.current.status!==\'ACTIVE\')'));
  assert.ok(queue.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
  assert.ok(queue.indexOf('if(!isCurrent184())return;')<
    queue.indexOf('await onUploadMedia(item.asset,stillAuthorized327)'));
  assert.ok(!queue.includes('Promise.all('));
});

test('v212 stale picker finally cannot unlock a new batch',()=>{
  assert.ok(picker.includes('if(uploadInFlight123.current.revision===startedRevision212)'));
  assert.ok(picker.includes('uploadInFlight123.current={revision:startedRevision212,active:false};'));
  assert.ok(picker.includes('if(currentGroupSend202(startedRevision212,gallerySession212.current))'));
  assert.ok(picker.includes('setUploadBusyRevision212(null);'));
});

test('v212 stale upload finally cannot clear a new group busy/progress display',()=>{
  assert.ok(queue.includes('if(uploadInFlight123.current.revision===startedRevision212)'));
  assert.ok(queue.includes('uploadInFlight123.current={revision:startedRevision212,active:false};'));
  assert.ok(queue.includes('if(galleryMounted185.current&&'));
  assert.ok(queue.includes('currentGroupSend202(startedRevision212,gallerySession212.current)'));
  assert.ok(queue.includes('setUploadBusyRevision212(null);setGalleryProgress184(0);'));
});

test('v212 beta confirmation left over from prior chat never launches Photos',()=>{
  assert.ok(confirm.includes('const alertRevision212=gallerySession212.current.revision;'));
  assert.ok(confirm.indexOf('if(!currentGroupSend202(alertRevision212,gallerySession212.current))return;')<
    confirm.indexOf('void chooseGroupUpload();'));
  assert.ok(confirm.includes('gallerySession212.current.scope!==gallerySessionScope212'));
});

test('v212 previous group upload notice is hidden on first render of new group',()=>{
  const state=group.slice(group.indexOf('const [galleryNoticeState212,'),
    group.indexOf('const [galleryImageFailed182,'));
  assert.ok(state.includes('revision:gallerySession212.current.revision'));
  assert.ok(state.includes('galleryNoticeState212.revision===gallerySession212.current.revision'));
  assert.ok(state.includes("?galleryNoticeState212.value:'';"));
  assert.ok(group.includes('{!!galleryNotice182 && <View style={styles.galleryNotice182}>'));
});

test('v212 unmount cleanup expires old picker and pending native alert',()=>{
  assert.ok(group.includes('galleryMounted185.current=false;'));
  assert.ok(group.includes('revision:gallerySession212.current.revision+1'));
  const first=owner('A|user|foreground|ACTIVE',12);
  const expired={...first,revision:first.revision+1};
  assert.equal(currentGroupSend202(first.revision,expired),false);
});

test('v212 malformed batch cannot be auto-retried or bypass media permissions',()=>{
  assert.ok(queue.includes('gallerySelection184(selection.items.map(item=>item.asset)'));
  assert.ok(queue.includes('galleryPilotPreflight123(item.asset,'));
  assert.ok(queue.includes('Stop at the first ambiguous failure'));
  assert.equal((queue.match(/await onUploadMedia\(item.asset,stillAuthorized327\)/g)||[]).length,1);
});

test('v212 code and tests parse with TypeScript',()=>{
  const parsed=ts.createSourceFile('ChatScreen.tsx',group,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
