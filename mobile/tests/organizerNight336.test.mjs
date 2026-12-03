import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('v336 organizer uses night tokens in editor, date picker and review',()=>{for(const n of ['OrganizerPanel','OrganizerDateTimePicker47','OrganizerCardReview53','AttendanceCorrection306']){const s=read('../'+n+'.tsx');assert.ok(s.includes('NIGHT334.accent'));assert.ok(s.includes('NIGHT334.surface'));assert.ok(s.includes('baseStyles336'));}});
test('v336 draft preview uses the same night card without enabling live actions',()=>{assert.ok(read('../OrganizerCardReview53.tsx').includes('onOpen={()=>undefined} preview now={now} night334'));const card=read('../ExploreActivityCard.tsx');assert.ok(card.includes('preview ? <View style={styles.cardBody}>'));assert.ok(card.includes('!preview && !compact'));});
