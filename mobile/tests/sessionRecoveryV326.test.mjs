import {test} from 'node:test';
import assert from 'node:assert/strict';
import {api,ApiHttpError} from '../api.ts';
import {isSessionRejected326,refreshRetryDelay326,nextRefreshDelay326} from '../sessionRecovery326.ts';
test('v326 only actual HTTP 401 permits credential removal',()=>{
 assert.equal(isSessionRejected326(new ApiHttpError('invalid',401)),true);
 for(const reason of [new Error('Please sign in again.'),new ApiHttpError('limited',429),new ApiHttpError('offline',503),null])assert.equal(isSessionRejected326(reason),false);
});
test('v326 retry backoff grows and caps; rate limit waits longer',()=>{
 assert.deepEqual([1,2,3,20].map(n=>refreshRetryDelay326(n,new Error('network'))),[10000,20000,40000,300000]);
 assert.equal(refreshRetryDelay326(1,new ApiHttpError('limited',429)),60000);
 assert.equal(refreshRetryDelay326(8,new ApiHttpError('limited',429)),300000);
});
test('v326 retry deadline is separate from actual token expiry',()=>{
 assert.equal(nextRefreshDelay326(1000,361000),270000);
 assert.equal(nextRefreshDelay326(1000,500),1000);
 assert.equal(nextRefreshDelay326(1000,500,61000),60000);
 assert.equal(nextRefreshDelay326(62000,500,61000),1000);
});
test('v326 adapter preserves safe numeric auth error status',async()=>{
 for(const status of [401,429,503]){
  const fetcher=async()=>({ok:false,status,text:async()=>JSON.stringify({detail:'private-provider-value'})});
  await assert.rejects(api('/auth/refresh',undefined,'POST',{},fetcher),reason=>reason instanceof ApiHttpError&&reason.status===status&&!reason.message.includes('private-provider-value'));
 }
});
