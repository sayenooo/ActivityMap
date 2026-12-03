import {test} from 'node:test';
import assert from 'node:assert/strict';
import {managementReadCurrent324} from '../managementRead324.ts';

test('v324 current management read accepted',()=>{
 const ticket={epoch:2,requestId:3};
 assert.equal(managementReadCurrent324(ticket,{...ticket,isForeground:true}),true);
});
test('v324 token or account epoch invalidates old response',()=>{
 const ticket={epoch:2,requestId:3};
 assert.equal(managementReadCurrent324(ticket,{...ticket,epoch:3,isForeground:true}),false);
});
test('v324 background or later refresh invalidates roster response',()=>{
 const ticket={epoch:2,requestId:3};
 assert.equal(managementReadCurrent324(ticket,{...ticket,isForeground:false}),false);
 assert.equal(managementReadCurrent324(ticket,{...ticket,requestId:4,isForeground:true}),false);
});
