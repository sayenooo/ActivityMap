import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('v337 profile, friends, card use shared night surfaces',()=>{for(const n of ['ProfilePanel','FriendsPanel','MyRfidCard306']){const s=read('../'+n+'.tsx');assert.ok(s.includes('NIGHT334.surface'));assert.ok(s.includes('NIGHT334.accent'));assert.ok(s.includes('baseStyles337'));}});
test('v337 retains protected account and friends integration',()=>{const s=read('../ProfilePanel.tsx');assert.ok(s.includes('Authorization: `Bearer ${authToken}`'));assert.ok(s.includes('<FriendsPanel key={userId} token={authToken} userId={userId}'));assert.ok(s.includes('onMessage={onOpenDirectMessage}'));assert.ok(s.includes('<MyRfidCard306 key={userId} token={authToken}'));assert.ok(s.includes('ProfileWriteGate318'));});
