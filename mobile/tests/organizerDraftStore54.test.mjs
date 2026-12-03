import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {OrganizerDraftStore54,organizerDraftChunks54} from '../organizerDraftStore54.ts';

const accountA='11111111-1111-4111-8111-111111111111';
const accountB='22222222-2222-4222-8222-222222222222';
const make=(changes={})=>({
  version:1,savedAt:Date.parse('2026-11-18T08:00:00Z'),editingId:null,step:1,
  draft:{
    title:'Campus hiking',description:'Bring water',category:'Outdoors',
    latitude:'37.55',longitude:'127.07',locationName:'Campus gate',
    startAt:'2026-11-20T09:00:00+09:00',endAt:'2026-11-20T11:00:00+09:00',
    capacity:'12',registrationOpen:true,attendanceEnabled:false,checkInMode:'STANDARD',
    checkInOpensAt:'',checkInClosesAt:'',
  },
  timeInputs:{
    startAt:{date:'20.11.2026',time:'09:00'},
    endAt:{date:'20.11.2026',time:'11:00'},
    checkInOpensAt:{date:'',time:''},checkInClosesAt:{date:'',time:''},
  },...changes,
});
function storage(){
  const values=new Map();
  return {
    values,
    getItemAsync:async key=>values.get(key)??null,
    setItemAsync:async(key,value)=>{values.set(key,value);},
    deleteItemAsync:async key=>{values.delete(key);},
  };
}
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../organizerDraftStore54.ts');
const organizer=read('../OrganizerPanel.tsx');
const app=read('../App.tsx');

test('v54 persists all wizard inputs including unfinished manual dates and current step',async()=>{
  const store=new OrganizerDraftStore54(storage());
  const snapshot=make({step:2,draft:{...make().draft,title:'Unpublished event',
    capacity:'invalid number'},timeInputs:{...make().timeInputs,
    startAt:{date:'23.11.',time:'1'}}});
  await store.save(accountA,snapshot);
  assert.deepEqual(await store.load(accountA),snapshot);
});

test('Check-in mode round trips; an older draft without it reads as STANDARD',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  const testDraft=make({draft:{...make().draft,attendanceEnabled:true,checkInMode:'TEST'}});
  await store.save(accountA,testDraft);
  assert.equal((await store.load(accountA)).draft.checkInMode,'TEST');
  const {checkInMode,...oldDraft}=make().draft;
  const raw=JSON.stringify(make({draft:oldDraft}));
  const scope=[...secure.values.keys()].find(k=>k.endsWith('.meta')).slice(0,-'.meta'.length);
  secure.values.set(scope+'.0',raw);
  secure.values.set(scope+'.meta',JSON.stringify({version:1,count:1}));
  assert.equal((await store.load(accountA)).draft.checkInMode,'STANDARD');
  await assert.rejects(store.save(accountA,
    make({draft:{...make().draft,checkInMode:'OTHER'}})),/draft/);
});

test('Drafts are private per user account and never return another account draft',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  await store.save(accountA,make({draft:{...make().draft,title:'A'}}));
  assert.equal(await store.load(accountB),null);
  await store.save(accountB,make({draft:{...make().draft,title:'B'}}));
  assert.equal((await store.load(accountA)).draft.title,'A');
  assert.equal((await store.load(accountB)).draft.title,'B');
  assert.deepEqual([...secure.values.keys()].filter(k=>k.includes('11111111')).length>0,true);
});

test('Draft deletion does not affect other account or reintroduce an old draft',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  await store.save(accountA,make());
  await store.save(accountB,make({step:2}));
  await store.clear(accountA);
  assert.equal(await store.load(accountA),null);
  assert.equal((await store.load(accountB)).step,2);
});

test('Serialized writes never let older typing restore over a newer snapshot',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  const first=make({draft:{...make().draft,title:'First'}});
  const last=make({draft:{...make().draft,title:'Last'}});
  const tasks=[store.save(accountA,first),store.save(accountA,last)];
  await Promise.all(tasks);
  assert.equal((await store.load(accountA)).draft.title,'Last');
});

test('Save then immediate clear is serialized and cannot resurrect a published draft',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  const write=store.save(accountA,make());
  const clear=store.clear(accountA);
  await Promise.all([write,clear]);
  assert.equal(await store.load(accountA),null);
});

test('Unicode descriptions are chunked below SecureStore byte limits and round trip exactly',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  const original=make({draft:{...make().draft,description:'🌸'.repeat(1500)}});
  await store.save(accountA,original);
  const values=[...secure.values.entries()].filter(([key])=>!key.endsWith('.meta'));
  assert.ok(values.length>2);
  assert.ok(values.length<=12);
  const utf8=new TextEncoder();
  for(const [,chunk] of values)assert.ok(utf8.encode(chunk).length<=1200);
  assert.deepEqual(await store.load(accountA),original);
});

test('Chunks split at Unicode codepoint boundaries, never replace a character',()=>{
  const original='한글🍂'.repeat(600);
  assert.equal(organizerDraftChunks54(original).join(''),original);
  for(const piece of organizerDraftChunks54(original))
    assert.ok(new TextEncoder().encode(piece).length<=1200);
});

test('Malformed metadata, invalid contents and missing chunks are safely ignored',async()=>{
  const secure=storage(),store=new OrganizerDraftStore54(secure);
  await store.save(accountA,make());
  const key=[...secure.values.keys()].find(k=>k.endsWith('.meta'));
  assert.ok(key);
  secure.values.set(key,'broken');
  assert.equal(await store.load(accountA),null);
  secure.values.set(key,JSON.stringify({version:1,count:99}));
  assert.equal(await store.load(accountA),null);
  secure.values.set(key,JSON.stringify({version:1,count:2}));
  for(const key of [...secure.values.keys()].filter(x=>!x.endsWith('.meta')))
    secure.values.delete(key);
  assert.equal(await store.load(accountA),null);
});

test('Missing required draft fields, invalid owner IDs and oversized inputs fail closed',async()=>{
  const store=new OrganizerDraftStore54(storage());
  assert.throws(()=>store.save('bad-id',make()),/account/);
  await assert.rejects(store.save(accountA,make({draft:{...make().draft,title:'X'.repeat(121)}})),/draft/);
  await assert.rejects(store.save(accountA,make({version:2})),/draft/);
  await assert.rejects(store.save(accountA,make({editingId:'not-an-event-id'})),/draft/);
  assert.equal(await store.load(accountA),null);
});

test('Saving edited event preserves its identity; never auto-publishes it',async()=>{
  const store=new OrganizerDraftStore54(storage());
  const id='33333333-3333-4333-8333-333333333333';
  const snap=make({editingId:id,step:2});
  await store.save(accountA,snap);
  const found=await store.load(accountA);
  assert.equal(found.editingId,id);
  assert.equal(found.step,2);
  assert.ok(!source.includes('fetch('));
  assert.ok(!source.includes('/activities'));
});

test('File names differ beyond case for Windows TypeScript module resolution',()=>{
  assert.ok(organizer.includes("import {OrganizerDraftStore54} from './organizerDraftStore54'"));
  assert.ok(organizer.includes("import OrganizerPublicPreview53 from './OrganizerCardReview53'"));
  assert.ok(organizer.includes('import * as SecureStore'));
  assert.ok(!organizer.includes("from './OrganizerPublicPreview53'"));
});

test('Actual organizer restores only on explicit tap and verifies editable event ownership',()=>{
  assert.ok(organizer.includes('Resume saved event draft'));
  assert.ok(organizer.includes('onPress={resumeOrganizerDraft54}'));
  assert.ok(organizer.includes('organized.find(item=>item.id===saved.editingId)'));
  assert.ok(organizer.includes('setTimeInputs(saved.timeInputs)'));
  assert.ok(organizer.includes('setWizardStep(saved.step)'));
  assert.ok(organizer.includes('Private to this account and this device.'));
  assert.ok(organizer.includes('setScheduleAcknowledged(false)'));
});

test('Typing autosaves and tab exit flushes the latest snapshot',()=>{
  assert.ok(organizer.includes('const draftSnapshot=useMemo<OrganizerDraftSnapshot54|null>'));
  assert.ok(organizer.includes('const timer=setTimeout('));
  assert.ok(organizer.includes('clearTimeout(timer)'));
  assert.ok(organizer.includes('const latest=draftSnapshotRef.current'));
  assert.ok(organizer.includes('organizerDraftStore54.save(accountId,latest)'));
  assert.ok(organizer.includes('saveAndCloseOrganizerDraft54'));
  assert.ok(organizer.includes('Draft saved privately on this device'));
});

test('Published activity and discard both clear the saved draft',()=>{
  assert.ok(organizer.includes('await organizerDraftStore54.clear(accountId)'));
  assert.ok(organizer.includes('async function discardOrganizerDraft54()'));
  assert.ok(organizer.includes('draftSnapshotRef.current=null'));
  assert.ok(organizer.includes('setRecoverableDraft(null)'));
  assert.ok(organizer.includes('setOrganized(previous => [saved,'));
  assert.ok(organizer.includes("editing ? 'PUT' : 'POST'"));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
});

test('New organizer panel mounts only with authenticated account and isolates account switches',()=>{
  assert.ok(app.includes("{token && userId && screen === 'organize' && <OrganizerPanel key={userId} token={token} accountId={userId}"));
  assert.ok(!source.includes('AsyncStorage'));
  assert.ok(!source.includes('localStorage'));
  assert.ok(!source.includes('email'));
  assert.ok(!source.includes('refreshToken'));
  assert.ok(!source.includes('password'));
});

test('Publishing and discarding stop in-flight autosave before storage is cleared',()=>{
  assert.ok(organizer.includes('const draftWriteSuppressedRef=useRef(false)'));
  assert.ok(organizer.includes('if(next)draftWriteSuppressedRef.current=false'));
  assert.ok(organizer.includes('if(!snapshot||draftWriteSuppressedRef.current)return'));
  assert.ok(organizer.includes('if(latest&&!draftWriteSuppressedRef.current)'));
  assert.ok(organizer.includes('draftWriteSuppressedRef.current=true'));
  const publish=organizer.slice(organizer.indexOf('async function save()'),
    organizer.indexOf('function changeState('));
  assert.ok(publish.indexOf('draftWriteSuppressedRef.current=true')>=0);
  assert.ok(publish.indexOf('draftWriteSuppressedRef.current=true')<
    publish.indexOf('await organizerDraftStore54.clear(accountId)'));
  assert.ok(publish.indexOf('openEditor(null); setEditing(null);')<
    publish.indexOf('await organizerDraftStore54.clear(accountId)'));
});
