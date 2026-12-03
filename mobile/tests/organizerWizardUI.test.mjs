import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const organize = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');

test('create and edit use the same three-step wizard with accessible progress and navigation', () => {
  assert.ok(organize.includes('const [wizardStep, setWizardStep] = useState<OrganizerStep>(0)'));
  assert.ok(organize.includes('accessibilityValue={{min:1,max:3,now:wizardStep+1}}'));
  assert.ok(organize.includes('ORGANIZER_STEPS.map('));
  assert.ok(organize.includes('wizardStep === 0 && <View'));
  assert.ok(organize.includes('wizardStep === 1 && <View'));
  assert.ok(organize.includes('wizardStep === 2 && <View'));
  assert.ok(organize.includes('accessibilityLabel="Previous step"'));
  assert.ok(organize.includes('accessibilityLabel="Next step"'));
  assert.ok(organize.includes('onPress={nextWizardStep}'));
  assert.ok(organize.includes('onPress={previousWizardStep}'));
  assert.ok(organize.includes('onPress={() => startEditingActivity(activity)}'));
});

test('wizard cannot advance with invalid required fields and never circumvents final publication validation', () => {
  assert.ok(organize.includes('organizerStepError(0, draft)'));
  assert.ok(organize.includes('organizerStepError(1, draft, start, end)'));
  assert.ok(organize.includes('if (problem) { setWizardError(problem); return; }'));
  assert.ok(organize.includes('payload = validateActivityDraft(normalized, editing)'));
  assert.ok(organize.includes('setWizardError(reason instanceof Error ? reason.message'));

  assert.ok(organize.includes("const path = editing ? '/activities/' + editing.id : '/activities'"));
  assert.ok(organize.includes("editing ? 'PUT' : 'POST'"));
  assert.ok(organize.includes('actionInFlight.current'));
});

test('map picker, local date/time, and optional attendance settings remain wired', () => {
  assert.ok(organize.includes('onPress={event => {'));
  assert.ok(organize.includes("change('latitude', String(latitude))"));
  assert.ok(organize.includes("change('longitude', String(longitude))"));
  assert.ok(organize.includes("renderTimeInput('startAt', 'Starts')"));
  assert.ok(organize.includes("renderTimeInput('endAt', 'Ends')"));
  assert.ok(organize.includes("renderTimeInput('checkInOpensAt', 'Check-in opens')"));
  assert.ok(organize.includes("renderTimeInput('checkInClosesAt', 'Check-in closes')"));
  assert.ok(organize.includes('onValueChange={toggleAttendance}'));
  assert.ok(organize.includes('Quick test: event starts in 10 min'));
});

test('only a confirmed station admin can choose the test check-in mode', () => {
  assert.ok(organize.includes('{draft.attendanceEnabled && canManageStations && <View accessibilityRole="radiogroup"'));
  assert.ok(organize.includes("[['STANDARD', 'Real check-in'], ['TEST', 'User check (test)']]"));
  assert.ok(organize.includes("{draft.attendanceEnabled && draft.checkInMode !== 'TEST' && <>"));
  assert.ok(organize.includes("...(draft.attendanceEnabled && draft.checkInMode !== 'TEST' ? {"));
  assert.ok(organize.includes("if (!enabled) change('checkInMode', 'STANDARD');"));
});

test('a linked station can be removed from the event', () => {
  assert.ok(organize.includes('station.activities.some(e => e.id === selected.id)'));
  assert.ok(organize.includes('title="Remove from station"'));
  assert.ok(organize.includes("request('/stations/' + station.id + '/assignment/' + selected.id, token, 'DELETE')"));
  assert.ok(!organize.includes('Reconfirm assignment'));
});

test('draft cannot be discarded by an accidental tap, and preview is before publish', () => {
  assert.ok(organize.includes("Alert.alert('Discard unsaved changes?'"));
  assert.ok(organize.includes("text: 'Keep editing', style: 'cancel'"));
  assert.ok(organize.includes("text: 'Discard', style: 'destructive'"));
  assert.ok(organize.includes('Preview before publishing'));
  assert.ok(organize.includes("wizardStep === 2 && <View"));
  assert.ok(organize.includes("onPress={() => void save()}"));
  assert.ok(organize.includes('onPress={() => openEditor(withDemoSchedule(draft), false)}'));
});

test('wizard transitions scroll to top of Organize and preserve event management controls', () => {
  assert.ok(app.includes("import type { ScrollViewInstance } from 'react-native'"));
  assert.ok(app.includes('const mainScrollRef = useRef<ScrollViewInstance>(null)'));
  assert.ok(!app.includes('useRef<ScrollView>(null)'), 'RN 0.88 ScrollView is a function component, not an instance type');
  assert.ok(app.includes('ref={mainScrollRef} style={styles.scroll}'));
  assert.ok(app.includes('onEditorStepChange={() => mainScrollRef.current?.scrollTo({ y: 0, animated: true })}'));
  assert.ok(organize.includes('onEditorStepChange?.()'));
  assert.ok(organize.includes('My organized events'));
  assert.ok(organize.includes('Manually confirm arrival'));
  assert.ok(organize.includes("changeState('CANCELLED')"));
  assert.ok(organize.includes('Assign station'));
});
