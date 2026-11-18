import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const details=readFileSync(new URL('../ActivityDetailsPanel.tsx',import.meta.url),'utf8');
const shortcuts=details.slice(
  details.indexOf('<View style={styles.heroShortcuts66}>'),
  details.indexOf('<Text style={styles.heroDisclaimer66}>')
);

test('v71 small-screen activity shortcuts use a two-column 56pt touch grid',()=>{
  assert.ok(details.includes("heroShortcuts66:{flexDirection:'row',flexWrap:'wrap',gap:8}"));
  assert.ok(details.includes("heroShortcut66:{flexGrow:1,flexBasis:'46%',minWidth:120,minHeight:56"));
  assert.equal((shortcuts.match(/<Pressable/g)||[]).length,4);
  assert.equal((shortcuts.match(/<\/Pressable>/g)||[]).length,4);
});

test('v71 external sharing and direct invitation have distinct labels',()=>{
  assert.ok(shortcuts.includes('accessibilityLabel="Share activity invitation"'));
  assert.ok(shortcuts.includes('accessibilityLabel="Invite an ActivityMap friend"'));
  assert.ok(shortcuts.includes('>Share invite</Text>'));
  assert.ok(shortcuts.includes('>Message friend</Text>'));
});

test('v71 inviting a friend never auto-sends an activity message',()=>{
  assert.ok(shortcuts.includes('no invitation is sent automatically'));
  assert.ok(shortcuts.includes('review an unsent direct message'));
  assert.ok(shortcuts.includes('onPress={() => void shareInvitation()}'));
  assert.ok(shortcuts.includes('onPress={()=>setInvitePicker70(true)}'));
  assert.ok(!shortcuts.includes('/me/direct-messages/'));
});

test('v71 respects coordinates, event validity and account before shortcuts',()=>{
  assert.ok(shortcuts.includes('hasCoordinates && <Pressable'));
  assert.ok(shortcuts.includes('calendarUrl && <Pressable'));
  assert.ok(shortcuts.includes('canShareActivity(activity, Date.now())'));
  assert.ok(shortcuts.includes('canShareActivity(activity,Date.now()) && !!token && !!userId &&'));
  assert.ok(shortcuts.includes('onInviteFriend70 && <Pressable'));
});
