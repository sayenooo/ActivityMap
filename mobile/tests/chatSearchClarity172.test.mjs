import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatSearchPlaceholder172,chatSearchSummary172} from '../chatSearchClarity172.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const model=read('../chatSearchClarity172.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const begin=panel.indexOf('    <View style={styles.searchWrap}>');
const end=panel.indexOf("    {invitationCount75>0&&folder!=='invitations'",begin);
const searchUI=panel.slice(begin,end);

test('v172 private search placeholder never implies message search',()=>{
 assert.equal(chatSearchPlaceholder172(true),'Search chat names');
});
test('v172 visible previews allow an accurate preview-search placeholder',()=>{
 assert.equal(chatSearchPlaceholder172(false),'Search chat names and previews');
});
test('v172 unknown preview preference fails closed to names only',()=>{
 for(const value of [undefined,null,0,1,'show','hide',{},[]])
  assert.equal(chatSearchPlaceholder172(value),'Search chat names');
});
test('v172 empty search never displays a distracting status',()=>{
 assert.equal(chatSearchSummary172('',15,false),'');
});
test('v172 spaces-only search produces no status',()=>{
 assert.equal(chatSearchSummary172('   ',15,true),'');
});
test('v172 tabs and line breaks do not trigger a search status',()=>{
 assert.equal(chatSearchSummary172(' \n \t ',15,false),'');
});
test('v172 0 matches reports a truthful zero result',()=>{
 assert.equal(chatSearchSummary172('yoga',0,true),'0 matching conversations · names only');
});
test('v172 one match uses singular conversation',()=>{
 assert.equal(chatSearchSummary172('gym',1,true),'1 matching conversation · names only');
});
test('v172 two matches use plural conversations',()=>{
 assert.equal(chatSearchSummary172('run',2,true),'2 matching conversations · names only');
});
test('v172 99 matches do not cap the actual search result count',()=>{
 assert.equal(chatSearchSummary172('a',99,true),'99 matching conversations · names only');
});
test('v172 visible previews are described accurately',()=>{
 assert.equal(chatSearchSummary172('hike',3,false),'3 matching conversations · names and previews');
});
test('v172 unknown preview setting cannot claim message previews are searchable',()=>{
 assert.equal(chatSearchSummary172('a',2,undefined),'2 matching conversations · names only');
});
test('v172 malformed search input cannot echo unknown user data',()=>{
 for(const value of [undefined,null,10,{},[],true])
  assert.equal(chatSearchSummary172(value,2,false),'',String(value));
});
test('v172 malformed result counts cannot create fake matches',()=>{
 for(const value of [undefined,null,'7',true,false,NaN,Infinity,-Infinity,{},[],3.2,-1])
  assert.equal(chatSearchSummary172('a',value,false),'',String(value));
});
test('v172 unsafe result counts are not displayed',()=>{
 assert.equal(chatSearchSummary172('a',Number.MAX_SAFE_INTEGER+1,false),'');
});
test('v172 safe large counts stay exact',()=>{
 assert.equal(chatSearchSummary172('a',100000,true),'100000 matching conversations · names only');
});
test('v172 search terms themselves are never repeated in status',()=>{
 const sensitive='confidential_private_title_do_not_expose';
 const result=chatSearchSummary172(sensitive,2,false);
 assert.ok(result.length>0);
 assert.ok(!result.includes(sensitive));
});
test('v172 a long search string is not embedded in a11y status',()=>{
 const query='secret'.repeat(1000);
 assert.equal(chatSearchSummary172(query,1,false),'1 matching conversation · names and previews');
});
test('v172 pure model has no storage, network, timers or read markers',()=>{
 for(const name of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
  'setInterval(', 'setTimeout(', 'markRead(', 'onRead(', 'setSearch('])
  assert.ok(!model.includes(name),name);
});
test('v172 filtered full list, not mounted page, drives search count',()=>{
 assert.ok(panel.includes('chatSearchSummary172(search,visible.length,previewsHidden105)'));
 assert.ok(!panel.includes('chatSearchSummary172(search,page169.items.length'));
});
test('v172 result status is only shown after archive and folder preferences load',()=>{
 assert.ok(panel.includes("const searchReady172=archivedLoaded&&(folder!=='pinned'||pinsReady101)&&"));
 assert.ok(panel.includes("(folder!=='drafts'||draftsReady106);"));
 assert.ok(searchUI.includes('searchReady172&&!!searchSummary172'));
});
test('v172 matched results have a polite assistive status',()=>{
 assert.ok(searchUI.includes('accessibilityLiveRegion="polite"'));
 assert.ok(searchUI.includes('style={styles.searchSummary172}>{searchSummary172}</Text>'));
});
test('v172 count appears near search, not next to message bodies',()=>{
 assert.ok(begin>=0&&end>begin);
 assert.ok(searchUI.includes('searchSummary172'));
 assert.ok(!searchUI.includes('row.preview'));
 assert.ok(!searchUI.includes('row.content'));
});
test('v172 placeholder reflects hidden preview setting instead of full history',()=>{
 assert.ok(searchUI.includes('placeholder={chatSearchPlaceholder172(previewsHidden105)}'));
 assert.ok(!searchUI.includes('placeholder="Search chats and messages"'));
});
test('v172 screen-reader hint distinguishes private and public search scope',()=>{
 assert.ok(searchUI.includes('Searches chat names only while previews are hidden'));
 assert.ok(searchUI.includes('Searches chat names and visible message previews, not full chat history'));
});
test('v172 existing Search accessibility label and input actions remain',()=>{
 assert.ok(searchUI.includes('accessibilityLabel="Search all conversations"'));
 assert.ok(searchUI.includes('value={search} onChangeText={setSearch}'));
 assert.ok(searchUI.includes('returnKeyType="search"'));
});
test('v172 clear-search control uses a 44pt tap target',()=>{
 assert.ok(panel.includes('clearSearch172:{minHeight:44,minWidth:44'));
 assert.ok(searchUI.includes('style={styles.clearSearch172}'));
});
test('v172 clear-search is accessible and only clears the query',()=>{
 assert.ok(searchUI.includes('accessibilityLabel="Clear chats search"'));
 const clear=searchUI.slice(searchUI.indexOf('{!!search&&<Pressable'),
  searchUI.indexOf('</Pressable>}',searchUI.indexOf('{!!search&&<Pressable'))+12);
 assert.ok(clear.includes("onPress={()=>setSearch('')}"));
 assert.ok(!clear.includes('setFolder('));
 assert.ok(!clear.includes('markRead('));
});
test('v172 dynamic privacy choices remain disabled until verified',()=>{
 assert.ok(panel.includes('disabled={!previewReady105} onPress={togglePreviews105}'));
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
});
test('v172 existing no-results view and Clear filters stay unchanged',()=>{
 assert.ok(panel.includes('No matching conversations'));
 assert.ok(panel.includes('accessibilityLabel="Clear chats filters"'));
});
test('v172 inbox status does not change unread, draft or archive data',()=>{
 assert.ok(panel.includes('filterHiddenPreviewSearch105('));
 assert.ok(panel.includes('const activeRows=rows.filter(row=>!archivedSet.has(row.key));'));
 assert.ok(panel.includes('scanDraftIndicators106(accountId,rows,chatDraftVault106)'));
});
test('v172 pagination and unified chat card interaction remain intact',()=>{
 assert.ok(panel.includes('page169.items.map(row=><View key={row.key}'));
 assert.ok(panel.includes('nextChatInboxLimit169(current,visible.length)'));
 assert.ok(panel.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
});
test('v172 pure model and JSX parse cleanly',()=>{
 for(const [name,text,kind] of [
  ['chatSearchClarity172.ts',model,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
