import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RefreshFlight311,validAuthSession311} from '../sessionRefresh311.ts';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};

test('v311 timer and profile rename share one network refresh',async()=>{
 const flight=new RefreshFlight311(),gate=deferred();let count=0;
 const first=flight.run(1,'synthetic-token',()=>{count++;return gate.promise;});
 const second=flight.run(1,'synthetic-token',()=>{count++;return Promise.resolve();});
 assert.equal(first,second);await Promise.resolve();assert.equal(count,1);
 gate.resolve();await Promise.all([first,second]);
 await flight.run(1,'synthetic-token',async()=>{count++;});assert.equal(count,2);
});
test('v311 old completion cannot clear new generation flight',async()=>{
 const flight=new RefreshFlight311(),old=deferred(),next=deferred();
 const a=flight.run(1,'a',()=>old.promise),b=flight.run(2,'b',()=>next.promise);
 old.resolve();await a;
 assert.equal(flight.run(2,'b',async()=>assert.fail('duplicate')),b);
 next.resolve();await b;
});
test('v311 rejection releases its own slot for explicit retry',async()=>{
 const flight=new RefreshFlight311();
 await assert.rejects(flight.run(1,'a',async()=>{throw Error('offline');}),/offline/);
 await flight.run(1,'a',async()=>{});
});
test('v311 malformed successful auth payloads fail closed',()=>{
 const good={access_token:'a'.repeat(40),refresh_token:'b'.repeat(32),expires_in:3600,token_type:'bearer'};
 assert.equal(validAuthSession311(good),true);
 assert.equal(validAuthSession311({...good,refresh_token:'abc123def456'}),true);
 for(const value of [null,{}, {...good,access_token:''},{...good,refresh_token:''},{...good,refresh_token:'  '},{...good,refresh_token:'abc def'},{...good,refresh_token:'x'.repeat(2049)},{...good,expires_in:NaN},{...good,expires_in:0},{...good,token_type:'wrong'}])
  assert.equal(validAuthSession311(value),false);
});
test('v311 active rotation uses one owner and explicit account cleanup',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 for(const marker of ['void rotateActiveSession311(generation)','await rotateActiveSession311(generation)',
 'activeRefresh311.current===captured','activeRefresh311.current=null',
 'clearPrivateSurfaces311();','setForwardText(null);setSavedOpen(false);setInviteIntent70(null)',
 'if(!validAuthSession311(session))throw Error'])assert.ok(app.includes(marker),marker);
});
