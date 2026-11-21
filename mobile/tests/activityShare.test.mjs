import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canShareActivity, buildActivityInvitation } from '../activityShare.ts';

const event = (changes = {}) => ({
  title: 'Lacrosse practice', location_name: 'Campus field',
  start_at: '2026-11-18T09:00:00Z', end_at: '2026-11-18T11:00:00Z',
  status: 'ACTIVE', registration_open: true, ...changes,
});
const now = Date.parse('2026-11-17T10:00:00Z');
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const screen = read('../ActivityDetailsPanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('only active, time-valid events with title and venue can be shared', () => {
  assert.equal(canShareActivity(event(), now), true);
  assert.equal(canShareActivity(event({registration_open:false}), now), true);
  assert.equal(canShareActivity(event({status:'CANCELLED'}), now), false);
  assert.equal(canShareActivity(event({status:'COMPLETED'}), now), false);
  assert.equal(canShareActivity(event({end_at:'2026-11-17T09:00:00Z'}), now), false);
  assert.equal(canShareActivity(event({end_at:'invalid'}), now), false);
  assert.equal(canShareActivity(event({start_at:'invalid'}), now), false);
  assert.equal(canShareActivity(event({end_at:'2026-11-18T08:00:00Z'}), now), false);
  assert.equal(canShareActivity(event({title:'\n'}), now), false);
  assert.equal(canShareActivity(event({location_name:'\t'}), now), false);
  assert.equal(canShareActivity(event(), NaN), false);
});

test('invite formats accurate public event info without credentials or fabricated deep links', () => {
  const invitation = buildActivityInvitation(event(), now);
  assert.match(invitation, /ActivityMap invitation/);
  assert.match(invitation, /Lacrosse practice/);
  assert.match(invitation, /Campus field/);
  assert.match(invitation, /18 Nov 2026/);
  assert.match(invitation, /Check availability in ActivityMap before joining/);
  assert.match(invitation, /Explore and search/);
  assert.doesNotMatch(invitation, /https?:\/\//);
  assert.doesNotMatch(invitation, /organizer_id|token|chat_id|access_token/);
  assert.throws(() => buildActivityInvitation(event({ status:'CANCELLED' }), now));
});

test('share sanitizes control characters and does not promise joining a closed activity', () => {
  const invitation = buildActivityInvitation(event({
    title:'Lacrosse\npractice\t\tgroup',
    location_name:'Field\r\nNear school',
    registration_open:false,
  }), now);
  assert.match(invitation, /Lacrosse practice group/);
  assert.match(invitation, /Field Near school/);
  assert.match(invitation, /Registration is currently closed/);
  assert.doesNotMatch(invitation, /Lacrosse\npractice/);
});

test('guest or signed-in user shares with native dialog, respecting expiry', () => {
  assert.ok(screen.includes('Activity Details v19.0'));
  assert.ok(screen.includes('Share.share({ title:'));
  assert.ok(screen.includes('buildActivityInvitation(activity, Date.now())'));
  assert.ok(screen.includes('if (!canShareActivity(activity, Date.now()))'));
  assert.ok(screen.includes('accessibilityLabel="Share activity invitation"'));
  assert.ok(screen.includes('onPress={() => void shareInvitation()}'));
  assert.ok(screen.includes('Do not claim an invitation was sent.'));
  assert.ok(!screen.includes('token && canShareActivity(activity'));
  assert.ok(launcher.includes("$expectedDetailsMarker = 'Activity Details v19.0'"));
});
