import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findOrganizerScheduleConflicts52,organizerDuration52} from '../organizerScheduleReview52.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../organizerScheduleReview52.ts');
const organizer=read('../OrganizerPanel.tsx');
const app=read('../App.tsx');
const item=(id,start,end,status='ACTIVE')=>({
  id,title:'Event '+id,status,start_at:start,end_at:end,
});
const member=(row,left_at=null)=>({
  activity_id:row.id,left_at,activity:row,
});
const day='2026-11-20';
const hour=(h)=>`${day}T${String(h).padStart(2,'0')}:00:00+09:00`;
const scan=(start,end,joined=[],organized=[],editingId=null)=>
  findOrganizerScheduleConflicts52(start,end,joined,organized,editingId);

test('v52 detects confirmed joined and organizer events using real instants',()=>{
  const joined=member(item('joined',hour(9),hour(11)));
  const owned=item('owned',hour(10),hour(13));
  const found=scan(hour(10),hour(12),[joined],[owned]);
  assert.equal(found.length,2);
  assert.deepEqual(found.map(x=>[x.id,x.source]),[
    ['joined','joined'],['owned','organizing']
  ]);
});

test('Back-to-back intervals do not overlap and events at end boundary are excluded',()=>{
  const joined=[member(item('before',hour(9),hour(10))),
    member(item('after',hour(12),hour(13)))];
  assert.deepEqual(scan(hour(10),hour(12),joined),[]);
});

test('Half-open overlap compares real instants even with different timezone offsets',()=>{
  const inputStart='2026-11-20T01:30:00Z',inputEnd='2026-11-20T02:30:00Z';
  const sameInstant=item('clash','2026-11-20T10:00:00+09:00',
    '2026-11-20T12:00:00+09:00');
  assert.equal(scan(inputStart,inputEnd,[member(sameInstant)]).length,1);
});

test('Cancelled, completed, malformed and reversed activities are not confirmed conflicts',()=>{
  const joined=[
    member(item('cancelled',hour(9),hour(12),'CANCELLED')),
    member(item('done',hour(9),hour(12),'COMPLETED')),
    member(item('invalid','not-time',hour(12))),
    member(item('reversed',hour(13),hour(10)))
  ];
  assert.deepEqual(scan(hour(10),hour(11),joined),[]);
  assert.deepEqual(scan('bad',hour(11),[member(item('ok',hour(9),hour(13)))]),[]);
  assert.deepEqual(scan(hour(13),hour(10),[member(item('ok',hour(9),hour(13)))]),[]);
});

test('Former memberships and mismatched identity are never counted',()=>{
  const event=item('joined',hour(10),hour(12));
  assert.deepEqual(scan(hour(10),hour(11),[member(event,'2026-11-18T09:00:00Z')]),[]);
  assert.deepEqual(scan(hour(10),hour(11),[{...member(event),activity_id:'wrong'}]),[]);
  assert.deepEqual(scan(hour(10),hour(11),[{activity_id:'missing',left_at:null}]),[]);
});

test('Editing an event excludes its own ID from overlap warnings',()=>{
  const owned=item('self',hour(9),hour(12));
  const other=item('other',hour(10),hour(11));
  assert.deepEqual(scan(hour(10),hour(11),[member(owned)],[owned,other],'self')
    .map(x=>x.id),['other']);
});

test('Organizer source wins for duplicate activity membership, avoids double counting',()=>{
  const own=item('same',hour(10),hour(12));
  const duplicates=[member(own),member(own)];
  const found=scan(hour(11),hour(13),duplicates,[own,own]);
  assert.equal(found.length,1);
  assert.equal(found[0].source,'organizing');
});

test('An overnight activity and next-day proposal still conflict',()=>{
  const overnight=item('overnight',
    '2026-11-20T23:00:00+09:00','2026-11-21T02:00:00+09:00');
  const found=scan('2026-11-21T01:00:00+09:00',
    '2026-11-21T03:00:00+09:00',[member(overnight)]);
  assert.equal(found.length,1);
  assert.equal(found[0].id,'overnight');
});

test('Dates sort by start time, ties by ID, with no mutation of source arrays',()=>{
  const a=item('b',hour(10),hour(11));
  const b=item('a',hour(10),hour(11));
  const c=item('early',hour(9),hour(13));
  const organized=[a,b,c];
  const before=organized.slice();
  const found=scan(hour(10),hour(11),[],organized);
  assert.deepEqual(found.map(x=>x.id),['early','a','b']);
  assert.deepEqual(organized,before);
});

test('Review formats duration without guessing the local clock from UTC',()=>{
  assert.equal(organizerDuration52(hour(10),hour(12)),'2h');
  assert.equal(organizerDuration52(hour(10),'2026-11-20T10:45:00+09:00'),'45 min');
  assert.equal(organizerDuration52(hour(10),'2026-11-20T11:15:00+09:00'),'1h 15m');
  assert.equal(organizerDuration52(hour(12),hour(10)),null);
  assert.equal(organizerDuration52('invalid',hour(11)),null);
});

test('Real organizer integrates both authorized feeds without external discovery',()=>{
  assert.ok(organizer.includes("request<ManagedActivity[]>('/me/organized', token)"));
  assert.ok(organizer.includes("request<JoinedSchedule52[]>('/me/activities',token)"));
  assert.ok(organizer.includes('setJoinedSchedulesFailed(true)'));
  assert.ok(organizer.includes('joinedSchedulesLoaded&&!joinedSchedulesFailed'));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('reviewSchedule.start,reviewSchedule.end,joinedSchedules,organized'));
  assert.ok(organizer.includes('editing?.id??null'));
  assert.ok(app.includes("{token && userId && screen === 'organize' && <OrganizerPanel key={userId} token={token} accountId={userId}"));
});

test('Preview is before publish, users acknowledge conflicts and unknown results',()=>{
  assert.ok(organizer.includes('Preview before publishing'));
  assert.ok(organizer.includes('Schedule check · ActivityMap only'));
  assert.ok(organizer.includes('Could not verify every confirmed activity'));
  assert.ok(organizer.includes('No overlap with your loaded confirmed ActivityMap activities.'));
  assert.ok(organizer.includes('Acknowledge schedule warning'));
  assert.ok(organizer.includes('accessibilityRole="checkbox"'));
  assert.ok(organizer.includes('needsScheduleAcknowledgement'));
  assert.ok(organizer.includes('!scheduleSourcesReady||currentConflicts.length>0'));
  assert.ok(organizer.includes('&&!scheduleAcknowledged'));
  assert.ok(organizer.includes('payload.start_at,payload.end_at'));
  assert.ok(organizer.includes('setScheduleAcknowledged(false)'));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
  assert.ok(organizer.includes("editing ? 'PUT' : 'POST'"));
});

test('Feature has no new API, system permissions, background tasks or server bypass',()=>{
  for(const disallowed of ['fetch(', 'expo-calendar','expo-location','expo-notifications',
    'setInterval(', 'setTimeout(','SecureStore'])assert.ok(!helper.includes(disallowed),disallowed);
  assert.ok(organizer.includes("Saved ★ plans and external calendars aren't checked"));
  assert.ok(organizer.includes('setScheduleAcknowledged(false)'));
});
