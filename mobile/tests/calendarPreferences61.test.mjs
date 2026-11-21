import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CalendarPreferencesStore61,DEFAULT_CALENDAR_PREFERENCES61,
  normalizeCalendarPreferences61} from '../calendarPreferences61.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../calendarPreferences61.ts');
const adapter=read('../calendarPreferencesSecure61.ts');
const parent=read('../MyCalendarPanel46.tsx');
const mine=read('../MyEventsPanel.tsx');
const app=read('../App.tsx');
const week=read('../WeekPlannerPanel60.tsx');
const day=read('../DayTimelinePanel51.tsx');
const grid=read('../CalendarHourGrid58.tsx');
const FIRST='01234567-89ab-4cde-8fab-0123456789ab';
const SECOND='fedcba98-7654-4321-8abc-999988887777';
const stored=()=>{
  const map=new Map();
  return {
    map,
    getItemAsync:async key=>map.get(key)??null,
    setItemAsync:async(key,value)=>{map.set(key,value);},
  };
};

test('v61 defaults preserve month timeline and two-hour ActivityMap planner',()=>{
  assert.deepEqual(DEFAULT_CALENDAR_PREFERENCES61,
    {viewMode:'month',dayMode:'timeline',duration:120});
  assert.deepEqual(normalizeCalendarPreferences61(null),DEFAULT_CALENDAR_PREFERENCES61);
  assert.deepEqual(normalizeCalendarPreferences61('invalid'),DEFAULT_CALENDAR_PREFERENCES61);
});

test('v61 accepts only two view modes and two day modes',()=>{
  const result=normalizeCalendarPreferences61({
    viewMode:'week',dayMode:'cards',duration:60,
  });
  assert.deepEqual(result,{viewMode:'week',dayMode:'cards',duration:60});
  assert.equal(normalizeCalendarPreferences61({viewMode:'weekish'}).viewMode,'month');
  assert.equal(normalizeCalendarPreferences61({dayMode:'grid'}).dayMode,'timeline');
});

test('v61 valid duration choices include exactly all six v59 durations',()=>{
  for(const d of [30,60,90,120,180,240])
    assert.equal(normalizeCalendarPreferences61({duration:d}).duration,d);
  for(const d of [NaN,Infinity,0,-10,45,150,360,'120',null])
    assert.equal(normalizeCalendarPreferences61({duration:d}).duration,120,String(d));
});

test('v61 malicious or extra data is discarded, not re-saved',()=>{
  const value=normalizeCalendarPreferences61({
    viewMode:'week',dayMode:'timeline',duration:30,
    email:'private@invalid',token:'fake',selectedDate:'2026-11-18',
  });
  assert.deepEqual(Object.keys(value).sort(),['dayMode','duration','viewMode']);
  assert.equal('email' in value,false);
  assert.equal('selectedDate' in value,false);
});

test('v61 initial load returns defaults without writing for an empty account',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  assert.deepEqual(await prefs.load(FIRST),DEFAULT_CALENDAR_PREFERENCES61);
  assert.equal(storage.map.size,0);
});

test('v61 persists and restores all three preferences per account',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  await prefs.save(FIRST,{viewMode:'week',dayMode:'cards',duration:90});
  assert.deepEqual(await prefs.load(FIRST),
    {viewMode:'week',dayMode:'cards',duration:90});
  assert.equal(storage.map.size,1);
});

test('v61 user A and user B have fully isolated preference keys',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  await Promise.all([
    prefs.save(FIRST,{viewMode:'week',dayMode:'cards',duration:30}),
    prefs.save(SECOND,{viewMode:'month',dayMode:'timeline',duration:240}),
  ]);
  assert.deepEqual(await prefs.load(FIRST),
    {viewMode:'week',dayMode:'cards',duration:30});
  assert.deepEqual(await prefs.load(SECOND),
    {viewMode:'month',dayMode:'timeline',duration:240});
  assert.equal(storage.map.size,2);
});

test('v61 equivalent UUID casing loads the same account preference',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  await prefs.save(FIRST.toUpperCase(),{viewMode:'week',dayMode:'cards',duration:180});
  assert.equal((await prefs.load(FIRST)).duration,180);
});

test('v61 invalid account ID is rejected before accessing secure storage',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  for(const account of ['', 'someone@example.com', '../other', '1234',
    'zzzzzzzz-89ab-4cde-8fab-0123456789ab']){
    await assert.rejects(async()=>prefs.load(account));
    await assert.rejects(async()=>prefs.save(account,DEFAULT_CALENDAR_PREFERENCES61));
  }
  assert.equal(storage.map.size,0);
});

test('v61 malformed JSON cannot crash restore and leaves original bytes alone',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  await prefs.save(FIRST,DEFAULT_CALENDAR_PREFERENCES61);
  const key=[...storage.map.keys()][0];
  storage.map.set(key,'{invalid json');
  assert.deepEqual(await prefs.load(FIRST),DEFAULT_CALENDAR_PREFERENCES61);
  assert.equal(storage.map.get(key),'{invalid json');
});

test('v61 too-large secure values fail closed rather than parse untrusted data',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  await prefs.save(FIRST,DEFAULT_CALENDAR_PREFERENCES61);
  const key=[...storage.map.keys()][0];
  storage.map.set(key,' '.repeat(513));
  assert.deepEqual(await prefs.load(FIRST),DEFAULT_CALENDAR_PREFERENCES61);
});

test('v61 writes normalized values, never arbitrary caller fields',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  await prefs.save(FIRST,{viewMode:'week',dayMode:'cards',duration:45});
  const raw=[...storage.map.values()][0];
  assert.deepEqual(JSON.parse(raw),{viewMode:'week',dayMode:'cards',duration:120});
});

test('v61 three rapid writes are strictly serialized and the last selection wins',async()=>{
  const storage=stored();
  const writes=[];
  let releaseFirst;
  let first=true;
  const controlled={
    getItemAsync:storage.getItemAsync,
    setItemAsync:async(key,value)=>{
      writes.push(JSON.parse(value).duration);
      if(first){
        first=false;
        await new Promise(resolve=>{releaseFirst=resolve;});
      }
      await storage.setItemAsync(key,value);
    },
  };
  const prefs=new CalendarPreferencesStore61(controlled);
  const one=prefs.save(FIRST,{viewMode:'month',dayMode:'timeline',duration:30});
  const two=prefs.save(FIRST,{viewMode:'week',dayMode:'timeline',duration:90});
  const three=prefs.save(FIRST,{viewMode:'week',dayMode:'cards',duration:240});
  for(let i=0;i<20&&!releaseFirst;i++)await Promise.resolve();
  assert.equal(typeof releaseFirst,'function');
  assert.deepEqual(writes,[30]);
  releaseFirst();
  await Promise.all([one,two,three]);
  assert.deepEqual(writes,[30,90,240]);
  assert.deepEqual(await prefs.load(FIRST),
    {viewMode:'week',dayMode:'cards',duration:240});
});

test('v61 a load queued behind pending writes reads the latest persisted choice',async()=>{
  const storage=stored();
  const prefs=new CalendarPreferencesStore61(storage);
  const a=prefs.save(FIRST,{viewMode:'month',dayMode:'cards',duration:60});
  const b=prefs.save(FIRST,{viewMode:'week',dayMode:'cards',duration:180});
  const c=prefs.load(FIRST);
  await Promise.all([a,b]);
  assert.deepEqual(await c,{viewMode:'week',dayMode:'cards',duration:180});
});

test('v61 transient storage error does not permanently poison the write queue',async()=>{
  const storage=stored();
  let attempt=0;
  const prefs=new CalendarPreferencesStore61({
    getItemAsync:storage.getItemAsync,
    setItemAsync:async(key,value)=>{
      if(++attempt===1)throw new Error('device storage busy');
      await storage.setItemAsync(key,value);
    },
  });
  await assert.rejects(prefs.save(FIRST,DEFAULT_CALENDAR_PREFERENCES61));
  await prefs.save(FIRST,{viewMode:'week',dayMode:'cards',duration:60});
  assert.equal((await prefs.load(FIRST)).duration,60);
});

test('v61 parent waits for settings load before rendering calendar controls',()=>{
  assert.ok(parent.includes('loadCalendarSettings61(accountId)'));
  assert.ok(parent.includes('setPreferencesReady61(false)'));
  assert.ok(parent.includes('if(!preferencesReady61)return'));
  assert.ok(parent.includes('Loading your calendar settings'));
  assert.ok(parent.includes('return ()=>{alive=false;}'));
});

test('v61 UI mode presses persist whole snapshot instead of only local flags',()=>{
  assert.ok(parent.includes("changeCalendarPreference61({viewMode:'month'})"));
  assert.ok(parent.includes("changeCalendarPreference61({viewMode:'week'})"));
  assert.ok(parent.includes("changeCalendarPreference61({dayMode:'timeline'})"));
  assert.ok(parent.includes("changeCalendarPreference61({dayMode:'cards'})"));
  assert.ok(parent.includes('preferencesRef61.current=updated'));
  assert.ok(parent.includes('saveCalendarSettings61(accountId,updated)'));
});

test('v61 weekly and daily duration controls share one parent-scoped preference',()=>{
  assert.ok(parent.includes('initialDuration61={duration61}'));
  assert.ok(parent.includes('setDuration61(value)'));
  assert.ok(parent.includes('changeCalendarPreference61({duration:value})'));
  assert.ok(week.includes('onDurationChange61?.(option.minutes)'));
  assert.ok(week.includes('setDuration(initialDuration61)'));
  assert.ok(grid.includes('onDurationChange61?.(option.minutes)'));
  assert.ok(grid.includes('setDurationMinutes(initialDuration61)'));
  assert.ok(day.includes('initialDuration61={initialDuration61}'));
});

test('v61 never saves the selected day, account secret, event or user identity',()=>{
  for(const token of ['startAt','endAt','title','description',
    'refreshToken','password','selectedKey','email']){
    assert.equal(source.includes(token),false,token);
  }
  assert.ok(source.includes("const PREFIX61='activitymap.calendar.preferences.v61.'"));
  assert.ok(adapter.includes("import * as SecureStore from 'expo-secure-store'"));
  assert.ok(!source.includes('fetch('));
});

test('v61 My Events passes authenticated user through to My Calendar',()=>{
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(app.includes("accountId={userId??''}"));
  assert.ok(mine.includes('accountId={accountId}'));
  assert.ok(parent.includes('accountId:string;'));
});

test('v61 account switch cannot apply stale asynchronous load to another account',()=>{
  assert.ok(mine.includes('const [calendarMode,setCalendarMode]'));
  assert.ok(parent.includes('useEffect(()=>{'));
  assert.ok(parent.includes('if(!alive)return'));
  assert.ok(parent.includes('},[accountId]);'));
  assert.ok(app.includes('<MyEventsPanel key={userId}'));
});

test('v61 old month/week and timeline/cards interfaces remain intact',()=>{
  assert.ok(parent.includes("useState<'month'|'week'>('month')"));
  assert.ok(parent.includes("useState<'timeline'|'cards'>('timeline')"));
  assert.ok(parent.includes("dayMode==='timeline' ? <DayTimelinePanel51"));
  assert.ok(parent.includes("dayMode==='cards'"));
  assert.ok(parent.includes('MonthCalendarGrid46'));
  assert.ok(parent.includes('WeekPlannerPanel60'));
});

test('v61 uses existing native storage without new APIs or device permissions',()=>{
  for(const src of [source,adapter]){
    for(const forbidden of ['fetch(', 'axios', 'expo-calendar','expo-location',
      '/me/','setInterval(', 'setTimeout(', 'AsyncStorage']){
      assert.equal(src.includes(forbidden),false,forbidden);
    }
  }
});
