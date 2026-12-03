import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validRevision306,correctionReason306,stationLabel306,cardStatus306} from '../attendanceUi306.ts';
test('revision required and strict',()=>{
 for(const v of [undefined,null,'0',-1,0.5,Infinity,NaN])assert.equal(validRevision306(v),false);
 assert.equal(validRevision306(0),true);assert.equal(validRevision306(4),true);
});
test('correction reason trims and rejects invalid values',()=>{
 assert.equal(correctionReason306('  mistaken scan  '),'mistaken scan');
 for(const v of ['  ','a\u0000b','x'.repeat(501)])assert.equal(correctionReason306(v),null);
});
test('station heartbeat does not invent online state',()=>{
 const now=Date.parse('2026-11-26T10:00:30Z');
 assert.equal(stationLabel306('2026-11-26T10:00:00Z',now),'Recently seen');
 assert.equal(stationLabel306('2026-11-26T09:59:59Z',now),'Last seen over 30s ago');
 assert.equal(stationLabel306('2026-11-26T10:00:31Z',now),'Status unknown');
 assert.equal(stationLabel306(null,now),'Status unknown');
});
test('card response needs real link ID and valid time',()=>{
 const id='00000000-0000-0000-0000-000000000001';
 assert.equal(cardStatus306({linked:true,link_id:id,linked_at:'2026-11-26T00:00:00Z'}).linked,true);
 assert.equal(cardStatus306({linked:false,link_id:null,linked_at:null}).linked,false);
 for(const v of [null,{}, {linked:true,link_id:'fake',linked_at:'bad'}, {linked:false,link_id:id,linked_at:null}])assert.equal(cardStatus306(v),null);
});
