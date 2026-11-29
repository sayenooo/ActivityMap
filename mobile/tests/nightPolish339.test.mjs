import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('v339 all night navigation accents use shared theme, retaining light fallback',()=>{const t=read('BottomTabs.tsx');for(const s of ['darkActiveTab178:{backgroundColor:NIGHT334.selection','nightCreate339:{backgroundColor:NIGHT334.accent}','darkRail178:{backgroundColor:NIGHT334.accent}','darkActiveLabel178:{color:NIGHT334.accent','dark178?NIGHT334.onAccent:AM108.surface','onPress={() => onSelect(tab.key)}'])assert.ok(t.includes(s),s)});
test('v339 compact category shelf keeps touch targets and category action',()=>{const a=read('App.tsx');assert.ok(a.includes('categoryTile109:{width:116,minHeight:84'));assert.ok(a.includes("onPress={() => setCategory(option)}"));assert.ok(a.includes('accessibilityState={{selected:selectedChip}}'));});
test('v339 organizer and profile remove redundant outer framing without hiding content',()=>{assert.ok(read('OrganizerPanel.tsx').includes('hubContainer:{...baseStyles336.hubContainer,borderWidth:0'));assert.ok(read('ProfilePanel.tsx').includes('profileHero:{...baseStyles337.profileHero,backgroundColor:NIGHT334.canvas,borderWidth:0'));});
