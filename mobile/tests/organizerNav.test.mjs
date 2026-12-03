import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// T6 (03/12): Organisation tab with an Events | Stations nav, master / detail
// views and a lighter editor. Source checks only, like the other organizer tests.
const panel = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');

test('nav offers Events and Stations, rendered only for station admins', () => {
  assert.ok(panel.includes("useState<'events'|'stations'>('events')"));
  assert.ok(panel.includes('const [canManageStations,setCanManageStations]=useState(false)'));
  const start = panel.indexOf('{canManageStations && <View accessibilityRole="tablist"');
  assert.ok(start > 0, 'nav must be gated by canManageStations');
  const nav = panel.slice(start, panel.indexOf('</View>}', start));
  assert.ok(nav.includes("['events', 'Events']"));
  assert.ok(nav.includes("['stations', 'Stations']"));
  assert.ok(nav.includes('accessibilityRole="tab"'));
  assert.ok(nav.includes('accessibilityState={{ selected: organizerTab === tab }}'));
  assert.ok(panel.includes('>Organisation</Text>'));
  assert.ok(!panel.includes('Create campus events'));
});

test('admin access is probed on /admin/stations; a refusal keeps Events only', () => {
  assert.ok(panel.includes("request<{stations?:unknown}>('/admin/stations',token)"));
  const probe = panel.slice(panel.indexOf("request<{stations?:unknown}>('/admin/stations',token)"),
    panel.indexOf('function openEditor('));
  assert.ok(probe.includes('Array.isArray(payload.stations)'));
  assert.ok(probe.includes('setCanManageStations(false)'));
  assert.ok(probe.includes("setOrganizerTab('events')"));
  assert.ok(probe.includes('if(!active)return'));
});

test('Stations tab renders OrganizerStations with the fixed props', () => {
  assert.ok(panel.includes("import OrganizerStations from './OrganizerStations'"));
  assert.ok(panel.includes("organizerTab==='stations'&&canManageStations ?"));
  assert.ok(panel.includes('<OrganizerStations token={token} request={request} isForeground={isForeground} />'));
});

test('master / detail: list only without a managed or edited event, back buttons', () => {
  assert.ok(panel.includes('{!selected && !draft && <>'));
  const list = panel.indexOf('{!selected && !draft && <>');
  assert.ok(panel.indexOf('{selected && <View style={styles.editor}>') < list);
  assert.ok(panel.indexOf('{draft && <View style={styles.editor}>') < list);
  assert.ok(list < panel.indexOf('<Text style={styles.heading}>My organized events</Text>'));
  assert.ok(panel.includes('accessibilityLabel="Back to events"'));
  assert.ok(panel.includes('onPress={closeManagement}'));
  // Back from the editor keeps the draft (same path as Save & close).
  const back = panel.slice(panel.indexOf('accessibilityLabel="Back to events and keep this draft"'));
  assert.ok(back.slice(0, 200).includes('saveAndCloseOrganizerDraft54()'));
  assert.ok(!panel.includes('✕ Close'));
  // Opening the editor closes management and leaves the Stations tab.
  const open = panel.slice(panel.indexOf('function openEditor('), panel.indexOf('// v55 arrives from My Calendar'));
  assert.ok(open.includes('closeManagement();'));
  assert.ok(open.includes("setOrganizerTab('events')"));
  assert.ok(open.includes('if(next)draftWriteSuppressedRef.current=false'));
});

test('list: Now / Next badge replaces the hero card', () => {
  assert.ok(!panel.includes('HAPPENING NOW'));
  assert.ok(!panel.includes('NEXT EVENT'));
  assert.ok(!panel.includes('hubSpotlight'));
  assert.ok(panel.includes('primaryOrganized?.id === activity.id'));
  assert.ok(panel.includes("(cardStatus.kind === 'ongoing' ? 'Now' : 'Next')"));
  assert.ok(panel.includes('accessibilityLabel="Create a new event"'));
  assert.ok(panel.includes('accessibilityLabel="Refresh my events"'));
});

test('editor: no decorative banner, one compact step track', () => {
  assert.ok(!panel.includes('wizardBanner'));
  assert.equal(panel.split('Step ${').length - 1, 1, '`Step ${` only in the step track');
  const track = panel.slice(panel.indexOf('<View style={styles.stepTrack}'),
    panel.indexOf('{wizardStep === 0 && <View'));
  assert.ok(track.includes('accessibilityRole="progressbar"'));
  assert.ok(track.includes('accessibilityValue={{min:1,max:3,now:wizardStep+1}}'));
  assert.ok(track.includes('Step ${index+1}: ${name}'));
  assert.ok(!panel.includes('Step {wizardStep + 1} of 3'));
  assert.ok(panel.includes("import OrganizerDateTimePicker47 from './OrganizerDateTimePicker47'"));
  // Autosave status and its two actions share one row.
  const row = panel.slice(panel.indexOf('<View style={styles.draftStatusRow}>'),
    panel.indexOf('<View style={styles.stepTrack}'));
  assert.ok(row.includes('Save event draft and close editor'));
  assert.ok(row.includes('Discard current event draft'));
});

test('management: Check-in station section, link to Stations only for admins', () => {
  assert.ok(panel.includes('>Check-in station</Text>'));
  assert.ok(!panel.includes('>RFID stations</Text>'));
  assert.ok(panel.includes("request('/stations/' + station.id + '/assignment'"));
  const link = panel.indexOf('{canManageStations && <Pressable accessibilityRole="button"');
  assert.ok(link > 0);
  const part = panel.slice(link, panel.indexOf('</Pressable>}', link));
  assert.ok(part.includes("onPress={()=>setOrganizerTab('stations')}"));
  assert.ok(part.includes('Manage stations ›'));
});
