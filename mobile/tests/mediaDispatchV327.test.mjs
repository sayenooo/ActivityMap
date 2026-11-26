import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dispatchPreparedMedia327} from '../mediaDispatch327.ts';
test('v327 revoked scope during preparation prevents transport',async()=>{
 let allowed=true,posts=0,finish;
 const pending=dispatchPreparedMedia327(()=>new Promise(resolve=>{finish=resolve}),()=>allowed,async()=>{posts++;});
 allowed=false;finish('converted-file');
 await assert.rejects(pending,/Attachment was not sent/);
 assert.equal(posts,0);
});
test('v327 invalid scope avoids even native preparation',async()=>{
 await assert.rejects(dispatchPreparedMedia327(async()=>assert.fail('prepared'),()=>false,async()=>assert.fail('sent')),/Attachment was not sent/);
});
test('v327 current scope dispatches the prepared file once',async()=>{
 let posts=0;
 const result=await dispatchPreparedMedia327(async()=>({file:'converted-file'}),()=>true,async media=>{posts++;assert.equal(media.file,'converted-file');return 'confirmed';});
 assert.equal(result,'confirmed');assert.equal(posts,1);
});
test('v327 ambiguous transport failure is not retried',async()=>{
 let posts=0;
 await assert.rejects(dispatchPreparedMedia327(async()=>null,()=>true,async()=>{posts++;throw Error('unknown upload');}),/unknown upload/);
 assert.equal(posts,1);
});
