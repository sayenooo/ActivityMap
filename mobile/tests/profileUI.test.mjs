import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel=readFileSync(new URL('../ProfilePanel.tsx',import.meta.url),'utf8');
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const logic=readFileSync(new URL('../profileSummary.ts',import.meta.url),'utf8');

test('profile has a real initials-based header and verified username, not fake public statistics',()=>{
  assert.ok(panel.includes("profileInitial(preferredName, email)"));
  assert.ok(panel.includes('MY ACTIVITYMAP'));
  assert.ok(panel.includes('>@{username}</Text>'));
  assert.ok(panel.includes('Account connected'));
  assert.ok(panel.includes('Counts reflect your current memberships'));
  assert.ok(!panel.includes('Followers ('));
  assert.ok(!panel.includes('fake profile photo'));
  assert.ok(!logic.includes('fetch('));
});

test('profile next event and quick actions route to existing tabs without a backend write',()=>{
  assert.ok(app.includes('const profileSummary = profileActivitySummary(mine, discoveryNow)'));
  assert.ok(app.includes('upcomingEvents={profileSummary.upcoming} nextEvent={profileSummary.nextEvent}'));
  assert.ok(panel.includes('displayEventTime(nextEvent.start_at)'));
  assert.ok(panel.includes('accessibilityLabel="Open My Events"'));
  assert.ok(panel.includes('accessibilityLabel="Explore activities"'));
  assert.ok(panel.includes('accessibilityLabel={`View my next activity: ${nextEvent.title}`}'));
  assert.ok(app.includes("setScreen('joined')"));
  assert.ok(app.includes("setScreen('explore')"));
});

test('old secure name/username editing and full sign out remain available',()=>{
  assert.ok(panel.includes('accessibilityLabel="Edit profile settings"'));
  assert.ok(panel.includes('accessibilityState={{ expanded: accountSettingsOpen, disabled: saving||savingHandle }}'));
  assert.ok(panel.includes('Edit display name'));
  assert.ok(panel.includes('Save display name'));
  assert.ok(panel.includes('Edit username'));
  assert.ok(panel.includes('Save username'));
  assert.ok(panel.includes('onSaveName(value)'));
  assert.ok(panel.includes('onSaveUsername(value)'));
  assert.ok(panel.includes('onSwitchAccount'));
  assert.ok(panel.includes('onSignOut'));
  assert.ok(panel.includes('Sign out · Forget saved accounts'));
  assert.ok(!panel.includes('AsyncStorage'));
});
