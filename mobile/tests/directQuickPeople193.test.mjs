import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directQuickPeople193} from '../directQuickPeople193.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../directQuickPeople193.ts');
const inbox=read('../UnifiedChatsPanel.tsx');
const person=(n,day,unread=0)=>({
 key:'private:00000000-0000-4000-8000-'+String(n).padStart(12,'0'),
 kind:'private',title:'Person '+n,preview:'sensitive message content',
 unread,unreadInvitations:0,pinned:false,
 timestamp:'2026-11-'+String(day).padStart(2,'0')+'T12:00:00Z',
 peer:{user_id:'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),
   display_name:'Person '+n}
});
const group={key:'group:g',kind:'group',title:'Group',preview:'Group news',
 timestamp:'2026-11-25T12:00:00Z',unread:1,unreadInvitations:0,pinned:false,
 group:{}};

test('v193 quick People shows only existing private chats ordered by recent time',()=>{
 const result=directQuickPeople193([
   person(1,15),group,person(2,20,3),person(3,18),
 ],new Set());
 assert.deepEqual(result.map(x=>x.title),['Person 2','Person 3','Person 1']);
 assert.ok(result.every(x=>x.kind==='private'));
});

test('v193 archived and unauthorized/invalid rows cannot appear as people',()=>{
 const a=person(1,15),b=person(2,16);
 assert.deepEqual(directQuickPeople193([a,b],new Set([a.key])).map(x=>x.key),[b.key]);
 assert.deepEqual(directQuickPeople193([group],new Set()),[]);
 assert.deepEqual(directQuickPeople193([null,undefined,{...a,key:'private:another'},b],new Set()).map(x=>x.key),[b.key]);
});

test('v193 quick contacts never invent online, notes, stories or request new messages',()=>{
 const a=person(1,15);
 assert.equal(directQuickPeople193([a],new Set())[0],a);
 for(const unsafe of ['fetch(','isOnline','isActiveNow','read_at','story_url','AsyncStorage','SecureStore']){
   assert.ok(!helper.includes(unsafe),unsafe);
 }
 assert.ok(inbox.includes('Recent private chats'));
 assert.ok(!inbox.includes('Online now'));
 assert.ok(inbox.includes('onPress={()=>open(person)}'));
});

test('v193 never duplicates a peer and limits visible avatar circles to eight',()=>{
 const rows=Array.from({length:12},(_,i)=>person(i+1,Math.min(i+1,28)));
 assert.equal(directQuickPeople193(rows,new Set()).length,8);
 assert.deepEqual(directQuickPeople193(rows,new Set(),2).map(x=>x.title),
  ['Person 12','Person 11']);
 assert.equal(directQuickPeople193([rows[0],rows[0]],new Set()).length,1);
 assert.equal(directQuickPeople193([rows[0]],new Set(),100).length,1);
 assert.deepEqual(directQuickPeople193(rows,new Set(),0),[]);
 assert.deepEqual(directQuickPeople193(rows,new Set(),-1),[]);
 assert.deepEqual(directQuickPeople193(rows,new Set(),Number.NaN),[]);
 assert.deepEqual(directQuickPeople193(rows,new Set(),1.5),[]);
});

test('v193 names and unread dots are sourced from real authenticated inbox records',()=>{
 assert.ok(inbox.includes('directQuickPeople193(rows,archivedSet)'));
 assert.ok(inbox.includes("folder==='all'&&!search.trim()&&archivedLoaded&&quickPeople193.length>0"));
 assert.ok(inbox.includes('person.unread>0&&styles.personAvatarUnread193'));
 assert.ok(inbox.includes('person.unread>0&&<View style={styles.personUnreadDot193}/>'));
 assert.ok(inbox.includes('person.title.trim().split(/\\s+/)[0]'));
 assert.ok(inbox.includes('accessibilityLabel={`Open private chat with ${person.title}`}'));
 assert.ok(inbox.includes('ACTIVITYMAP · DIRECT'));
 assert.ok(inbox.includes('style={styles.title}>Messages</Text>'));
});

test('v193 no empty people placeholders and rendering remains TSX-valid',()=>{
 assert.deepEqual(directQuickPeople193([],new Set()),[]);
 assert.deepEqual(directQuickPeople193(null,new Set()),[]);
 for(const [name,code,kind] of [
   ['directQuickPeople193.ts',helper,ts.ScriptKind.TS],
   ['UnifiedChatsPanel.tsx',inbox,ts.ScriptKind.TSX],
 ]){
   const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>
     ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
