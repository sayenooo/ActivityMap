import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextSettingsIO210,canApplySettingsRead210} from '../settingsReadEpoch210.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const src=read('../settingsReadEpoch210.ts');
const screen=read('../ChatScreen.tsx');
const fresh=(scope='A|account|token|foreground')=>
  ({scope,serial:0,writeSerial:null});

test('v210 unchanged active group keeps its request epoch identity',()=>{
  const state=fresh();
  assert.strictEqual(nextSettingsIO210(state,state.scope),state);
});

test('v210 group switch invalidates all pending settings reads',()=>{
  const a=fresh();
  const readTicket=++a.serial;
  const b=nextSettingsIO210(a,'B|account|token|foreground');
  assert.equal(b.serial,a.serial+1);
  assert.equal(canApplySettingsRead210(b,a,readTicket),false);
  assert.equal(b.writeSerial,null);
});

test('v210 A to B to A never resurrects an old read',()=>{
  const a=fresh();
  const readTicket=++a.serial;
  const b=nextSettingsIO210(a,'B|account|token|foreground');
  const again=nextSettingsIO210(b,a.scope);
  assert.equal(again.scope,a.scope);
  assert.equal(canApplySettingsRead210(again,a,readTicket),false);
});

test('v210 foreground changes invalidate the old GET and write lock',()=>{
  const a=fresh();
  const readTicket=++a.serial;
  a.writeSerial=++a.serial;
  const hidden=nextSettingsIO210(a,'A|account|token|background');
  const resumed=nextSettingsIO210(hidden,'A|account|token|foreground');
  assert.equal(canApplySettingsRead210(resumed,a,readTicket),false);
  assert.equal(resumed.writeSerial,null,'new foreground should not be blocked by old write');
});

test('v210 an older read cannot override a more recent read',()=>{
  const state=fresh();
  const first=++state.serial;
  const second=++state.serial;
  assert.equal(canApplySettingsRead210(state,state,first),false);
  assert.equal(canApplySettingsRead210(state,state,second),true);
});

test('v210 a settings POST invalidates every prior GET',()=>{
  const state=fresh();
  const oldRead=++state.serial;
  const writeSerial=++state.serial;
  state.writeSerial=writeSerial;
  assert.equal(canApplySettingsRead210(state,state,oldRead),false);
  state.writeSerial=null;
  assert.equal(canApplySettingsRead210(state,state,oldRead),false,
    'old response must stay rejected even after successful POST');
  const currentRead=++state.serial;
  assert.equal(canApplySettingsRead210(state,state,currentRead),true);
});

test('v210 pin POST follows the exact same read invalidation contract',()=>{
  const state=fresh();
  const oldRead=++state.serial;
  const write=++state.serial;
  state.writeSerial=write;
  assert.equal(canApplySettingsRead210(state,state,oldRead),false);
  state.writeSerial=null;
  assert.equal(canApplySettingsRead210(state,state,oldRead),false);
});

test('v210 malformed request tickets fail closed',()=>{
  const state=fresh();
  for(const invalid of [-1,1.5,NaN,Infinity,-Infinity,'0',null,undefined])
    assert.equal(canApplySettingsRead210(state,state,invalid),false);
});

test('v210 settings GET is skipped during an in-flight write',()=>{
  const fetch=screen.slice(screen.indexOf('async function fetchSettings()'),
    screen.indexOf('void fetchSettings();'));
  assert.ok(fetch.includes('if(requestOwner210.writeSerial!==null)return;'));
  assert.ok(fetch.includes('const requestSerial210=++requestOwner210.serial;'));
  assert.ok(fetch.includes('canApplySettingsRead210(settingsIO210.current,requestOwner210,requestSerial210)'));
  assert.ok(fetch.indexOf('if(requestOwner210.writeSerial!==null)return;')<
    fetch.indexOf('await api<GroupSettings>'));
});

test('v210 GET only commits settings after owner AND read-epoch checks',()=>{
  const fetch=screen.slice(screen.indexOf('async function fetchSettings()'),
    screen.indexOf('void fetchSettings();'));
  const ownerCheck=fetch.indexOf('currentGroupSend202(startedRevision209,settingsOwner209.current)');
  const ioCheck=fetch.indexOf('canApplySettingsRead210(settingsIO210.current,requestOwner210,requestSerial210)');
  const commit=fetch.indexOf('setGroupSettings(value);');
  assert.ok(ownerCheck>=0&&ioCheck>ownerCheck&&commit>ioCheck);
  assert.ok(fetch.includes('setSettingsLoadedRevision209(startedRevision209);'));
  assert.ok(fetch.includes('setSettingsLoadedIO210(requestOwner210);'));
});

test('v210 Settings and Pin both invalidate outstanding reads before POST',()=>{
  for(const [start,end] of [
    ['async function updateGroupSettings()','async function changePin('],
    ['async function changePin(','async function changeAdmin107('],
  ]){
    const action=screen.slice(screen.indexOf(start),screen.indexOf(end));
    assert.ok(action.includes('settingsIO210.current.writeSerial!==null'));
    assert.ok(action.includes('const writeOwner210=settingsIO210.current;'));
    assert.ok(action.includes('const writeSerial210=++writeOwner210.serial;'));
    assert.ok(action.includes('writeOwner210.writeSerial=writeSerial210;'));
    assert.ok(action.indexOf('writeOwner210.writeSerial=writeSerial210;')<
      action.indexOf('await api<'));
    assert.ok(action.includes('if(settingsIO210.current===writeOwner210&&writeOwner210.writeSerial===writeSerial210)'));
    assert.ok(action.includes('writeOwner210.writeSerial=null;'));
  }
});

test('v210 settings polling restarts on resume while preserving A-B-A masking',()=>{
  assert.ok(screen.includes("const settingsIOscope210=settingsScope209+'|'+(isForeground?'foreground':'background');"));
  assert.ok(screen.includes('settingsIO210.current=nextSettingsIO210(settingsIO210.current,settingsIOscope210);'));
  assert.ok(screen.includes('},[activityId,userId,authToken,isForeground]);'));
  assert.ok(screen.includes("const groupSettings=settingsCurrent209?groupSettingsValue209:null;"));
});

test('v210 on foreground resume old organizer rights are hidden until GET confirms',()=>{
  const oldRead=fresh('A|account|token|foreground');
  const loaded=oldRead;
  const background=nextSettingsIO210(oldRead,'A|account|token|background');
  const resumed=nextSettingsIO210(background,'A|account|token|foreground');
  assert.notStrictEqual(loaded,resumed);
  assert.equal(loaded===resumed,false);
  const snippet=screen.slice(screen.indexOf('const [settingsLoadedRevision209,'),
    screen.indexOf('const [groupBusy,setGroupBusy]'));
  assert.ok(snippet.includes('const [settingsLoadedIO210,setSettingsLoadedIO210]=useState<SettingsIO210|null>(null);'));
  assert.ok(snippet.includes('settingsLoadedIO210===settingsIO210.current;'));
  assert.ok(snippet.includes('const groupSettings=settingsCurrent209?groupSettingsValue209:null;'));
});

test('v210 helper does not include networking or persistence and compiles syntactically',()=>{
  for(const forbidden of ['fetch(','api(','AsyncStorage','SecureStore','setTimeout('])
    assert.ok(!src.includes(forbidden),forbidden);
  for(const [name,body,kind] of [
    ['settingsReadEpoch210.ts',src,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
