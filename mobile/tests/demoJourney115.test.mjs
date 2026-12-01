import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {api,ApiHttpError} from '../api.ts';

const EVENT='11111111-1111-4111-8111-111111111111';
const MEMBER='22222222-2222-4222-8222-222222222222';
const ORGANIZER='33333333-3333-4333-8333-333333333333';
const OTHER='44444444-4444-4444-8444-444444444444';
const DEMO_EVENT={
 id:EVENT,title:'TEST ONLY — Campus study circle',
 category:'Study',location_name:'Test campus room',
 start_at:'2026-11-24T10:00:00Z',end_at:'2026-11-24T11:00:00Z',
 status:'ACTIVE',registration_open:true,
};
const sessionFor=email=>email==='member@example.test'?'fixture-member':
 email==='organizer@example.test'?'fixture-organizer':
 email==='other@example.test'?'fixture-other':null;
const userFor=token=>token==='fixture-member'?MEMBER:
 token==='fixture-organizer'?ORGANIZER:
 token==='fixture-other'?OTHER:null;
function response(status,data){
 return {ok:status>=200&&status<300,status,text:async()=>data===null?'':JSON.stringify(data)};
}
function makeDemoServer(){
 const state={joined:false,active:true,messages:[],calls:[]};
 const fetcher=async (url,opts={})=>{
  const path=new URL(url).pathname;
  const method=opts.method||'GET';
  const auth=opts.headers?.Authorization??'';
  const token=auth.startsWith('Bearer ')?auth.slice(7):null;
  const user=userFor(token);
  const body=opts.body?JSON.parse(opts.body):null;
  state.calls.push({path,method,authorized:Boolean(user),hadBody:body!==null,
    redirect:opts.redirect,signalPresent:Boolean(opts.signal)});
  const root='/api/v1';
  if(path===root+'/activities'&&method==='GET')return response(200,[DEMO_EVENT]);
  if(path===root+'/auth/login'&&method==='POST'){
   const t=sessionFor(body?.email);
   return t&&body?.password==='fixture-pass'
    ?response(200,{access_token:t,refresh_token:'fixture-refresh',token_type:'bearer',expires_in:3600})
    :response(401,{detail:'Invalid credentials'});
  }
  if(path===root+'/auth/refresh'&&method==='POST'){
   return body?.refresh_token==='fixture-refresh'
    ?response(200,{access_token:'fixture-member',refresh_token:'fixture-refreshed',token_type:'bearer'})
    :response(401,{detail:'Session expired'});
  }
  if(!user)return response(401,{detail:'No session'});
  if(path===root+'/me'&&method==='GET')return response(200,{id:user});
  if(path===root+'/me/activities'&&method==='GET')
   return response(200,user===MEMBER&&state.joined?
    [{activity_id:EVENT,attendance_status:'JOINED',activity:DEMO_EVENT}]:[]);
  if(path===root+'/me/organized'&&method==='GET')
   return response(200,user===ORGANIZER?[DEMO_EVENT]:[]);
  if(path===root+'/activities/'+EVENT&&method==='GET')
   return response(200,{...DEMO_EVENT,status:state.active?'ACTIVE':'CANCELLED'});
  if(path===root+'/activities/'+EVENT+'/participation'&&method==='GET')
   return response(200,user===MEMBER&&state.joined?
    {activity_id:EVENT,attendance_status:'JOINED'}:null);
  if(path===root+'/activities/'+EVENT+'/join'&&method==='POST'){
   if(user!==MEMBER||!state.active)return response(403,{detail:'Join is unavailable'});
   if(state.joined)return response(409,{detail:'Already joined'});
   state.joined=true;
   return response(200,{activity_id:EVENT,attendance_status:'JOINED'});
  }
  if(path===root+'/activities/'+EVENT+'/join'&&method==='DELETE'){
   if(user!==MEMBER||!state.joined)return response(403,{detail:'Not joined'});
   state.joined=false;
   return response(200,{left:true});
  }
  if(path===root+'/activities/'+EVENT+'/state'&&method==='PATCH'){
   if(user!==ORGANIZER||body?.status!=='CANCELLED')return response(403,{detail:'Not organizer'});
   state.active=false;
   return response(200,{status:'CANCELLED'});
  }
  const canRead=user===ORGANIZER||(user===MEMBER&&state.joined);
  if(path===root+'/activities/'+EVENT+'/chat-access'&&method==='GET'){
   if(!canRead)return response(403,{detail:'Not in group'});
   return response(200,{activity_id:EVENT,status:state.active?'OPEN':'READ_ONLY'});
  }
  if(path===root+'/activities/'+EVENT+'/messages'&&method==='GET'){
   if(!canRead)return response(403,{detail:'Not in group'});
   return response(200,state.messages);
  }
  if(path===root+'/activities/'+EVENT+'/messages'&&method==='POST'){
   if(!canRead||!state.active)return response(403,{detail:'Messaging unavailable'});
   if(typeof body?.content!=='string'||!body.content.trim())
    return response(422,{detail:'Invalid message'});
   const row={id:'fixture-message-'+(state.messages.length+1),
    content:body.content,sender_id:user};
   state.messages.push(row);
   return response(201,row);
  }
  return response(404,{detail:'No such endpoint'});
 };
 const call=(path,token,method='GET',body)=>api(path,token,method,body,fetcher);
 return {state,call};
}
const expectStatus=async(promise,status)=>assert.rejects(promise,
 err=>err instanceof ApiHttpError&&err.status===status);

test('v115 public Explore is available without a token but private records are not',async()=>{
 const {call,state}=makeDemoServer();
 assert.equal((await call('/activities')).at(0).id,EVENT);
 await assert.rejects(call('/me'),/Please sign in again/);
 await assert.rejects(call('/activities/'+EVENT+'/chat-access'),/Please sign in again/);
 assert.equal(state.calls.filter(c=>c.method!=='GET').length,0);
});
test('v115 login, current account and private activity use verified bearer only',async()=>{
 const {call,state}=makeDemoServer();
 const session=await call('/auth/login',undefined,'POST',{email:'member@example.test',password:'fixture-pass'});
 const identity=await call('/me',session.access_token);
 assert.equal(identity.id,MEMBER);
 assert.equal((await call('/activities/'+EVENT,session.access_token)).id,EVENT);
 assert.ok(state.calls.every(c=>c.redirect==='error'&&c.signalPresent));
 assert.equal(state.calls[0].authorized,false);
});
test('v115 unauthorized or wrong password never becomes a valid account',async()=>{
 const {call}=makeDemoServer();
 await assert.rejects(call('/auth/login',undefined,'POST',{
  email:'member@example.test',password:'incorrect'}),/Please sign in again/);
 await assert.rejects(call('/me','not-a-real-session'),/Please sign in again/);
});
test('v115 member starts unjoined, join is deliberate and confirmed by server',async()=>{
 const {call,state}=makeDemoServer();
 const t='fixture-member';
 assert.equal(await call('/activities/'+EVENT+'/participation',t),null);
 assert.deepEqual(await call('/me/activities',t),[]);
 assert.equal(state.joined,false);
 const joined=await call('/activities/'+EVENT+'/join',t,'POST');
 assert.equal(joined.attendance_status,'JOINED');
 assert.equal((await call('/activities/'+EVENT+'/participation',t)).attendance_status,'JOINED');
 assert.equal((await call('/me/activities',t)).length,1);
});
test('v115 the organizer cannot join as a member and another user cannot view chat',async()=>{
 const {call}=makeDemoServer();
 assert.equal((await call('/me/organized','fixture-organizer')).length,1);
 await expectStatus(call('/activities/'+EVENT+'/join','fixture-organizer','POST'),403);
 await expectStatus(call('/activities/'+EVENT+'/chat-access','fixture-other'),403);
});
test('v115 chat is denied before membership, enabled after Join, and messages are real records',async()=>{
 const {call,state}=makeDemoServer();
 const t='fixture-member';
 await expectStatus(call('/activities/'+EVENT+'/chat-access',t),403);
 await expectStatus(call('/activities/'+EVENT+'/messages',t,'POST',{content:'Hello'}),403);
 assert.equal(state.messages.length,0);
 await call('/activities/'+EVENT+'/join',t,'POST');
 assert.equal((await call('/activities/'+EVENT+'/chat-access',t)).status,'OPEN');
 const message=await call('/activities/'+EVENT+'/messages',t,'POST',{content:'Hello'});
 assert.equal(message.content,'Hello');
 const fetched=await call('/activities/'+EVENT+'/messages',t);
 assert.deepEqual(fetched,[message]);
});
test('v115 another account cannot inherit the joined person’s messages',async()=>{
 const {call}=makeDemoServer();
 await call('/activities/'+EVENT+'/join','fixture-member','POST');
 await call('/activities/'+EVENT+'/messages','fixture-member','POST',{content:'Private test'});
 await expectStatus(call('/activities/'+EVENT+'/messages','fixture-other'),403);
 assert.deepEqual(await call('/me/activities','fixture-other'),[]);
});
test('v115 Leave revokes group access immediately and does not erase history',async()=>{
 const {call,state}=makeDemoServer();
 const t='fixture-member';
 await call('/activities/'+EVENT+'/join',t,'POST');
 await call('/activities/'+EVENT+'/messages',t,'POST',{content:'Test message'});
 assert.deepEqual(await call('/activities/'+EVENT+'/join',t,'DELETE'),{left:true});
 assert.equal(await call('/activities/'+EVENT+'/participation',t),null);
 assert.equal((await call('/me/activities',t)).length,0);
 await expectStatus(call('/activities/'+EVENT+'/chat-access',t),403);
 await expectStatus(call('/activities/'+EVENT+'/messages',t,'POST',{content:'After leaving'}),403);
 assert.equal(state.messages.length,1);
});
test('v115 cancelled activity remains readable for existing members but not writable',async()=>{
 const {call}=makeDemoServer();
 await call('/activities/'+EVENT+'/join','fixture-member','POST');
 await call('/activities/'+EVENT+'/messages','fixture-member','POST',{content:'Before cancel'});
 const result=await call('/activities/'+EVENT+'/state','fixture-organizer','PATCH',{status:'CANCELLED'});
 assert.equal(result.status,'CANCELLED');
 assert.equal((await call('/activities/'+EVENT+'/chat-access','fixture-member')).status,'READ_ONLY');
 assert.equal((await call('/activities/'+EVENT+'/messages','fixture-member')).length,1);
 await expectStatus(call('/activities/'+EVENT+'/messages','fixture-member','POST',{content:'After cancel'}),403);
 await expectStatus(call('/activities/'+EVENT+'/join','fixture-other','POST'),403);
});
test('v115 duplicate Join is rejected instead of silently claiming extra participation',async()=>{
 const {call,state}=makeDemoServer();
 const t='fixture-member';
 await call('/activities/'+EVENT+'/join',t,'POST');
 await expectStatus(call('/activities/'+EVENT+'/join',t,'POST'),409);
 assert.equal(state.joined,true);
 assert.equal(state.messages.length,0);
});
test('v115 session refresh never grants membership without a separate Join',async()=>{
 const {call,state}=makeDemoServer();
 const session=await call('/auth/refresh',undefined,'POST',{refresh_token:'fixture-refresh'});
 assert.equal(session.access_token,'fixture-member');
 assert.equal((await call('/me/activities',session.access_token)).length,0);
 assert.equal(state.joined,false);
});
test('v115 write request routes are exact, explicit and never automatically retried',async()=>{
 const {call,state}=makeDemoServer();
 await call('/activities/'+EVENT+'/join','fixture-member','POST');
 await call('/activities/'+EVENT+'/messages','fixture-member','POST',{content:'Send once'});
 await call('/activities/'+EVENT+'/join','fixture-member','DELETE');
 assert.deepEqual(state.calls.filter(x=>x.method!=='GET').map(x=>[x.method,x.path]),[
  ['POST','/api/v1/activities/'+EVENT+'/join'],
  ['POST','/api/v1/activities/'+EVENT+'/messages'],
  ['DELETE','/api/v1/activities/'+EVENT+'/join'],
 ]);
 assert.ok(state.calls.every(c=>c.redirect==='error'));
});
test('v115 contract mirrors real FastAPI endpoints rather than a made-up backend',()=>{
 const backend=readFileSync(new URL('../../backend/app/main.py',import.meta.url),'utf8');
 for(const route of [
  "@app.get('/api/v1/activities')",
  "@app.post('/api/v1/auth/login')",
  "@app.post('/api/v1/auth/refresh')",
  "@app.get('/api/v1/me')",
  "@app.get('/api/v1/me/activities')",
  "@app.get('/api/v1/me/organized')",
  "@app.get('/api/v1/activities/{activity_id}')",
  "@app.get('/api/v1/activities/{activity_id}/participation')",
  "@app.post('/api/v1/activities/{activity_id}/join')",
  "@app.delete('/api/v1/activities/{activity_id}/join')",
  "@app.get('/api/v1/activities/{activity_id}/chat-access')",
  "@app.get('/api/v1/activities/{activity_id}/messages')",
  "@app.post('/api/v1/activities/{activity_id}/messages'",
  "@app.patch('/api/v1/activities/{activity_id}/state')",
 ])assert.ok(backend.includes(route),route);
});
test('v115 original App keeps server-verified Join and chat transitions',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 for(const marker of [
  "api<Participation | null>(\x60/activities/\x24{id}/participation\x60, token)",
  "api<Chat>(\x60/activities/\x24{id}/chat-access\x60, token)",
  "api<Message[]>(\x60/activities/\x24{id}/messages\x60, token)",
  "const method=participationMethod310(intent,current.selected,current.membership,current.userId,Date.now());",
  "if(!method)return;",
  "await api(\x60/activities/\x24{eventId}/join\x60, requestToken, method);",
  "onSend={sendChatMessage}",
  "setChatOpen(true)",
 ])assert.ok(app.includes(marker),marker);
});
test('v115 offline journey test itself never connects to production or writes server data',()=>{
 const source=readFileSync(new URL('./demoJourney115.test.mjs',import.meta.url),'utf8');
 // Inspect only the in-memory transport setup. Looking at the entire test
 // file would find the forbidden string inside this assertion itself.
 const firstTest=source.indexOf("\ntest('v115 public Explore");
 assert.ok(firstTest>0,'Expected the first test boundary');
 const fixture=source.slice(0,firstTest);
 assert.ok(fixture.includes('makeDemoServer()'));
 assert.ok(fixture.includes('api(path,token,method,body,fetcher)'));
 assert.ok(fixture.includes('const fetcher=async'));
 assert.ok(!fixture.includes('globalThis.fetch'));
 assert.ok(!fixture.includes('process.env.EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL='));
});
