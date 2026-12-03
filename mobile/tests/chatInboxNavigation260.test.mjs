import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
  primaryInboxFolders260,secondaryInboxFolders260,advancedFolderSelected260,
} from '../chatInboxNavigation260.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const source=read('../chatInboxNavigation260.ts');
const inbox=read('../UnifiedChatsPanel.tsx');
const folders=[
  {value:'all',label:'All'},{value:'pinned',label:'Pinned'},
  {value:'drafts',label:'Drafts'},{value:'archived',label:'Archived'},
  {value:'unread',label:'Unread'},{value:'invitations',label:'Invitations'},
  {value:'groups',label:'Groups'},{value:'private',label:'Private'},
];
const names=items=>items.map(item=>item.value);

test('v260 default rail prioritizes All, Unread, Private and Groups',()=>{
 assert.deepEqual(names(primaryInboxFolders260(folders,'all',false)),
   ['all','unread','private','groups']);
 assert.deepEqual(names(secondaryInboxFolders260(folders)),
   ['pinned','drafts','invitations','archived']);
});
test('v260 a selected Drafts folder stays visible even after collapsing More',()=>{
 assert.deepEqual(names(primaryInboxFolders260(folders,'drafts',false)),
   ['drafts','all','unread','private','groups']);
 assert.deepEqual(names(primaryInboxFolders260(folders,'drafts',true)),
   ['all','unread','private','groups']);
 assert.equal(advancedFolderSelected260('drafts'),true);
});
test('v260 pinned, invitations and archived folders retain selected context',()=>{
 for(const selected of ['pinned','invitations','archived']){
  const collapsed=names(primaryInboxFolders260(folders,selected,false));
  assert.equal(collapsed.filter(name=>name===selected).length,1);
  assert.equal(collapsed[0],selected,'the active advanced chip must be visible without scrolling');
  assert.equal(advancedFolderSelected260(selected),true);
 }
});
test('v260 all primary tabs never trigger an extra selected duplicate',()=>{
 for(const selected of ['all','unread','private','groups']){
  const visible=names(primaryInboxFolders260(folders,selected,false));
  assert.deepEqual(visible,['all','unread','private','groups']);
  assert.equal(advancedFolderSelected260(selected),false);
 }
});
test('v260 helper never manufactures a folder not present in its input',()=>{
 const subset=folders.filter(item=>['all','private','drafts'].includes(item.value));
 assert.deepEqual(names(primaryInboxFolders260(subset,'drafts',false)),
   ['drafts','all','private']);
 assert.deepEqual(names(primaryInboxFolders260(subset,'drafts',true)),['all','private']);
 assert.deepEqual(names(primaryInboxFolders260(subset,'archived',false)),['all','private']);
 assert.deepEqual(names(secondaryInboxFolders260(subset)),['drafts']);
});
test('v260 helper returns original folder object references, without modifying source',()=>{
 const snapshot=JSON.stringify(folders);
 const primary=primaryInboxFolders260(folders,'all',false);
 const secondary=secondaryInboxFolders260(folders);
 assert.equal(primary[0],folders[0]);
 assert.equal(secondary[0],folders[1]);
 assert.equal(JSON.stringify(folders),snapshot);
});
test('v260 Direct inbox keeps accessible More control and selected state',()=>{
 assert.ok(inbox.includes('const [extraFoldersOpen260,setExtraFoldersOpen260]=useState(false);'));
 assert.ok(inbox.includes('primaryInboxFolders260(folders,folder,extraFoldersOpen260).map(renderFolder260)'));
 assert.ok(inbox.includes('secondaryInboxFolders260(folders).map(renderFolder260)'));
 assert.ok(inbox.includes('accessibilityLabel={extraFoldersOpen260?'));
 assert.ok(inbox.includes('accessibilityState={{expanded:extraFoldersOpen260}}'));
 assert.ok(inbox.includes('onPress={()=>setExtraFoldersOpen260(current=>!current)}'));
 assert.ok(inbox.includes('advancedFolderSelected260(folder)'));
});
test('v260 all previous actions and server-owned inbox contracts remain available',()=>{
 for(const str of [
   "onPress={()=>setFolder(item.value)}",
   "folder==='drafts'",
   "folder==='pinned'",
   "folder==='archived'",
   "folder!=='invitations'",
   'filterUnifiedChats(sortedRows103,search,folder,archived,draftKeys106)',
   'onLongPress={()=>showActions(row)}',
   'onPress={()=>open(person)}',
   'previewsHidden105?HIDDEN_PREVIEW105',
   'draftSet106.has(row.key)',
 ])assert.ok(inbox.includes(str),str);
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('AsyncStorage'));
});
test('v260 no fabricated stories, presence or network endpoints',()=>{
 for(const term of ['Online now','story_url','isOnline','last_seen','api(']){
   assert.ok(!source.includes(term),term);
 }
 assert.ok(inbox.includes('Recent private chats'));
});
test('v260 new folder helper and actual React Native inbox parse as TypeScript',()=>{
 for(const [name,code,kind] of [
  ['chatInboxNavigation260.ts',source,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',inbox,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
