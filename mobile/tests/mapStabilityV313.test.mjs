import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCoordinatePair313,validCoordinatePair313} from '../coordinateInput313.ts';
test('v313 decimal point and comma coordinates are equivalent',()=>{
 assert.deepEqual(parseCoordinatePair313('37,5503','127.0731'),{latitude:37.5503,longitude:127.0731});
 assert.deepEqual(parseCoordinatePair313(' 0 ','-0.5'),{latitude:0,longitude:-0.5});
});
test('v313 blank and nondecimal values never create a false zero pin',()=>{
 for(const bad of ['', ' ', '0x10', '1e2', 'NaN', 'Infinity','1,2.3','--1'])
  assert.equal(parseCoordinatePair313(bad,'127'),null);
 assert.equal(parseCoordinatePair313('37',''),null);
});
test('v313 coordinates respect inclusive geographic boundaries',()=>{
 assert.equal(validCoordinatePair313(-90,180),true);
 assert.equal(validCoordinatePair313(90.0001,0),false);
 assert.equal(validCoordinatePair313(0,-180.0001),false);
 assert.equal(validCoordinatePair313(NaN,0),false);
});
test('v313 map preview wizard and submit use the same parser',()=>{
 for(const file of ['OrganizerPanel.tsx','organizerValidation.ts','organizerWizard.ts']){
  const src=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  assert.ok(src.includes('parseCoordinatePair313(draft.latitude,draft.longitude)'),file);
 }
});
test('v313 camera awaits readiness and resets on route changes',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 assert.ok(app.includes("if (exploreMode !== 'map' || !mapIsReady || !focusedMapActivity) return;"));
 assert.ok(app.includes('[exploreMode, mapIsReady, focusedMapActivity?.id'));
 assert.ok(app.includes("screen !== 'explore' || selected || directPeer || joinedChatActivity || chatOpen"));
});
