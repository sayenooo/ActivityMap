import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ChatDraftStore,cleanDraft,MAX_DRAFT_LENGTH} from '../chatDrafts.ts';
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const dm='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const group='dddddddd-dddd-4ddd-8ddd-dddddddddddd';

function storage(){
  const values=new Map();
  return {values,async getItemAsync(k){return values.get(k)??null;},
    async setItemAsync(k,v){values.set(k,v);},async deleteItemAsync(k){values.delete(k);}};
}
test('drafts remain isolated per account and group or friend',async()=>{
 const mock=storage();const vault=new ChatDraftStore(mock);
 await vault.save(a,'private',dm,'hello');
 await vault.save(a,'group',group,'meet by the park');
 await vault.save(b,'private',dm,'other account');
 assert.equal(await vault.load(a,'private',dm),'hello');
 assert.equal(await vault.load(a,'group',group),'meet by the park');
 assert.equal(await vault.load(b,'private',dm),'other account');
 assert.equal(mock.values.size,3);
});

test('successful sends delete old saved drafts, never store blank text',async()=>{
 const mock=storage();const vault=new ChatDraftStore(mock);
 await vault.save(a,'private',dm,'Not yet sent');
 await vault.save(a,'private',dm,'');
 assert.equal(await vault.load(a,'private',dm),'');
 assert.equal(mock.values.size,0);
});

test('rapid edits serialize so a slow earlier write cannot undo the latest draft',async()=>{
 const mock=storage();const base=mock.setItemAsync.bind(mock);
 mock.setItemAsync=async(k,v)=>{
   if(v==='first')await new Promise(resolve=>setTimeout(resolve,15));
   await base(k,v);
 };
 const vault=new ChatDraftStore(mock);
 const p1=vault.save(a,'private',dm,'first');
 const p2=vault.save(a,'private',dm,'second');
 await Promise.all([p1,p2]);
 assert.equal(await vault.load(a,'private',dm),'second');
});

test('no cross-account identifiers or invalid scope can access draft storage',async()=>{
 const mock=storage();const vault=new ChatDraftStore(mock);
 await assert.rejects(()=>vault.load('bad','group',group));
 await assert.rejects(()=>vault.load(a,'group','../../another-chat'));
 assert.equal(mock.values.size,0);
});

test('long or malformed saved content never overwrites the composer',async()=>{
 assert.equal(cleanDraft(null),'');
 assert.equal(cleanDraft('a'.repeat(3000)).length,MAX_DRAFT_LENGTH);
 const mock=storage();const vault=new ChatDraftStore(mock);
 await vault.save(a,'private',dm,'a'.repeat(3000));
 assert.equal((await vault.load(a,'private',dm)).length,MAX_DRAFT_LENGTH);
});

test('both actual conversation screens persist user drafts and clear on real send',()=>{
 const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
 const direct=read('../DirectChatPanel.tsx');
 const joined=read('../JoinedChatPanel.tsx');
 const hook=read('../useChatDraft.ts');
 assert.ok(direct.includes("useChatDraft(userId,'private',peer.user_id)"));
 assert.ok(joined.includes("useChatDraft(userId, 'group', activity.id)"));
 assert.ok(direct.includes("setDraft('');"),'only a confirmed direct send clears the composer');
 assert.ok(joined.includes('onDraftChange={setDraft}'));
 assert.ok(read('../App.tsx').includes("useChatDraft(userId ?? '', 'group', selected?.id ?? '')"),
   'Explore activity chat uses the same account-scoped saved group composer');
 assert.ok(hook.includes('applyLoadedDraft205(active,scope,scopeOwner205.current,'));
 assert.ok(hook.includes('scopedDraftStatus205(scope,loadStatus205,editorRevision249)'));
 assert.ok(hook.includes("drafts.save(accountId,kind,threadId,value)"));
 assert.ok(hook.includes('chatDraftVault106'),'hook must use shared vault');
 assert.ok(read('../chatDraftVault106.ts').includes('expo-secure-store'),
   'shared vault must remain encrypted on device');
 assert.ok(!hook.includes('AsyncStorage'));
});

test('Node 22 strip-only runner can import chat drafts without parameter properties',()=>{
 const helper=readFileSync(new URL('../chatDrafts.ts',import.meta.url),'utf8');
 assert.ok(!helper.includes('constructor(private readonly'));
});
