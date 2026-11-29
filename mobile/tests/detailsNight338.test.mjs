import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('v338 details and invitations adopt night surfaces',()=>{for(const n of ['ActivityDetailsPanel','ActivityInvitePicker70']){const s=read('../'+n+'.tsx');assert.ok(s.includes('NIGHT334.canvas'));assert.ok(s.includes('NIGHT334.accent'));assert.ok(s.includes('baseStyles338'));}});
test('v338 join and leave still go through existing authorization and confirmation',()=>{const s=read('../ActivityDetailsPanel.tsx');for(const x of ['onPress={joinOrConfirmLeave}','disabled={busy || (joined ? !canLeave : !canJoin)}','!token || !userId || !membershipReady || organizer','onPress: () => onLeaveConfirmed(activity.id)','onPress={openCurrentChat307}'])assert.ok(s.includes(x),x)});
