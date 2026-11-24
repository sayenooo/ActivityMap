import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleGroupForward231,needsJoinedForwardPreflight231} from '../visibleGroupForward231.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx'),helper=read('../visibleGroupForward231.ts');
const f=app.slice(app.indexOf('async function sendForwardText('),app.indexOf('function openActivityDetails('));
const view=(j,e,o)=>visibleGroupForward231(j,e,o);
test('v231 My Events B wins over Explore A',()=>assert.deepEqual(view('B','A',true),{kind:'joined',id:'B'}));
test('v231 Explore A visible when open',()=>assert.deepEqual(view(null,'A',true),{kind:'explore',id:'A'}));
test('v231 Explore details are not open chat',()=>assert.equal(view(null,'A',false),null));
test('v231 no group visible is null',()=>assert.equal(view(null,null,true),null));
test('v231 Joined A visible while Explore B closed',()=>assert.deepEqual(view('A','B',false),{kind:'joined',id:'A'}));
test('v231 blank Joined falls back to Explore',()=>assert.deepEqual(view(' ','A',true),{kind:'explore',id:'A'}));
test('v231 blank Explore is ignored',()=>assert.equal(view(null,' ',true),null));
test('v231 nonboolean open ignored',()=>assert.equal(view(null,'A',1),null));
test('v231 Forward into visible Joined needs preflight',()=>assert.equal(needsJoinedForwardPreflight231('B',view('B','A',true)),true));
test('v231 Forward to different group skips extra preflight',()=>assert.equal(needsJoinedForwardPreflight231('A',view('B','A',true)),false));
test('v231 Explore group uses existing local status',()=>assert.equal(needsJoinedForwardPreflight231('A',view(null,'A',true)),false));
test('v231 offscreen destination no preflight',()=>assert.equal(needsJoinedForwardPreflight231('A',null),false));
test('v231 blank target never preflights',()=>assert.equal(needsJoinedForwardPreflight231('',{kind:'joined',id:''}),false));
test('v231 navigating to C stops B preflight',()=>assert.equal(needsJoinedForwardPreflight231('B',view('C','A',true)),false));
test('v231 helper deterministic',()=>{for(let i=0;i<20;i++)assert.deepEqual(view('B','A',true),{kind:'joined',id:'B'});});
test('v231 local status is checked only for open Explore',()=>{
 assert.ok(f.includes("visible231?.kind==='explore'?visible231.id:null,verifiedChat229?.status??null"));
 assert.ok(!f.includes('mayForwardToCurrentGroup228(target.id,selectedEventId.current,'));
});
test('v231 My Events preflight GET precedes POST',()=>{
 const pre=f.indexOf('needsJoinedForwardPreflight231(target.id,visible231)');
 const get=f.indexOf('const [freshAccess231,freshRows231]=await Promise.all([');
 const post=f.indexOf('const saved=await api<Message>(');
 assert.ok(pre>=0&&get>pre&&post>get);
 assert.ok(f.includes("freshAccess231.status!=='ACTIVE'||!Array.isArray(freshRows231)"));
 assert.ok(f.includes('api<Message[]>(`/activities/${encodeURIComponent(target.id)}/messages`,token)'));
});
test('v231 A-B-A cannot apply previous preflight',()=>{
 const a={scope:'A|user|token|foreground',revision:4};
 const b=nextGroupSendOwner202(a,'B|user|token|foreground');
 const back=nextGroupSendOwner202(b,a.scope);
 assert.equal(currentGroupSend202(a.revision,back),false);
 assert.ok(f.includes('currentGroupSend202(startedJoinedRevision231,joinedForwardOwner231.current)'));
});
test('v231 close and reopen same Joined group invalidates preflight',()=>{
 const a={scope:'A|user|token',revision:4};
 const b=nextGroupSendOwner202(a,'|user|token');
 const back=nextGroupSendOwner202(b,a.scope);
 assert.equal(currentGroupSend202(a.revision,back),false);
});
test('v231 Joined Forward must never append into Explore messages',()=>{
 assert.ok(f.includes("chatOpen:visible231?.kind==='explore'&&chatOpen"));
 assert.ok(f.includes("joinedChatActivity?.id??null,selectedEventId.current,chatOpen)?.kind==='explore'&&chatOpen"));
});
test('v231 only one POST and original DM path remain',()=>{
 assert.equal((
  f.split("`/activities/${encodeURIComponent(target.id)}/messages`,token,'POST',{content}").length-1),1);
 assert.ok(f.includes('`/me/direct-messages/${encodeURIComponent(target.id)}`'));
 assert.ok(!f.includes('setTimeout('));
});
test('v231 code and helper parse in TS compiler',()=>{
 for(const [name,src,kind] of [['App.tsx',app,ts.ScriptKind.TSX],
  ['visibleGroupForward231.ts',helper,ts.ScriptKind.TS]]){
  const tree=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
