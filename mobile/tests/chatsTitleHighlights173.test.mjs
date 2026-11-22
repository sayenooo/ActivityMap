import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {highlightSegments} from '../messageSearch.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const model=read('../messageSearch.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const listStart=panel.indexOf('    {page169.items.map(row=><View key={row.key}');
const listEnd=panel.indexOf('    {visible.length>CHAT_INBOX_BATCH169&&<Text',listStart);
const cards=panel.slice(listStart,listEnd);
const titleStart=cards.indexOf('<Text numberOfLines={1} style={[styles.name,');
const titleEnd=cards.indexOf('{draftSet106.has(row.key)',titleStart);
const title=cards.slice(titleStart,titleEnd);

test('v173 highlight matches uppercase and lowercase title fragments',()=>{
 const parts=highlightSegments('Hiking Friends','hIK');
 assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['Hik']);
});
test('v173 highlights repeated matches in an authorized title',()=>{
 const parts=highlightSegments('Code code CODE','code');
 assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['Code','code','CODE']);
});
test('v173 preserves exact title characters and case',()=>{
 const input='Музей современного искусства';
 assert.equal(highlightSegments(input,'искус').map(p=>p.text).join(''),input);
});
test('v173 Cyrillic title is highlighted without changing Unicode',()=>{
 const parts=highlightSegments('Музей выставка','ВЫСТ');
 assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['выст']);
});
test('v173 Kazakh letters remain intact in search results',()=>{
 const input='Қазақ достар';
 const parts=highlightSegments(input,'қаз');
 assert.equal(parts.map(p=>p.text).join(''),input);
 assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['Қаз']);
});
test('v173 Korean Hangul titles keep exact visible text',()=>{
 const input='서울 등산 모임';
 const parts=highlightSegments(input,'등산');
 assert.equal(parts.map(p=>p.text).join(''),input);
 assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['등산']);
});
test('v173 emoji plus nickname remains byte-for-byte equivalent',()=>{
 const input='🎾 Tennis Friends 👋';
 assert.equal(highlightSegments(input,'tennis').map(p=>p.text).join(''),input);
});
test('v173 Istanbul dotted capital I never splits a code point',()=>{
 const input='İstanbul Cafe';
 const parts=highlightSegments(input,'i');
 assert.equal(parts.map(p=>p.text).join(''),input);
 assert.ok(parts.filter(p=>p.match).length>0);
});
test('v173 no match leaves a title in one ordinary segment',()=>{
 assert.deepEqual(highlightSegments('Activity friends','zzzzz'),
  [{text:'Activity friends',match:false}]);
});
test('v173 blank search leaves the unchanged title',()=>{
 assert.deepEqual(highlightSegments('Hiking Club',''),
  [{text:'Hiking Club',match:false}]);
});
test('v173 whitespace search leaves the unchanged title',()=>{
 assert.deepEqual(highlightSegments('Running Crew','   '),
  [{text:'Running Crew',match:false}]);
});
test('v173 search query metacharacters cannot act as regex',()=>{
 const input='C++ club (2026)';
 const parts=highlightSegments(input,'C++');
 assert.equal(parts.map(p=>p.text).join(''),input);
 assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['C++']);
});
test('v173 multiple words are matched literally without injected markup',()=>{
 const input='Thursday Yoga Club';
 assert.equal(highlightSegments(input,'yoga club').filter(p=>p.match)[0]?.text,'Yoga Club');
});
test('v173 a query longer than the name never fabricates a match',()=>{
 const title='Short';
 assert.deepEqual(highlightSegments(title,'x'.repeat(1000)),[{text:title,match:false}]);
});
test('v173 highlighting leaves original title untouched even for repeated unicode',()=>{
 const input='산책 산책 산책';
 const parts=highlightSegments(input,'산책');
 assert.equal(parts.map(p=>p.text).join(''),input);
 assert.equal(parts.filter(p=>p.match).length,3);
});
test('v173 React Native uses shared tested safe Unicode highlighter',()=>{
 assert.ok(panel.includes("import {highlightSegments} from './messageSearch';"));
 assert.ok(model.includes('function highlightOffsets144'));
 assert.ok(model.includes('export function highlightSegments('));
});
test('v173 highlights only titles of already displayed authorized rows',()=>{
 assert.ok(cards.includes('{page169.items.map(row=><View key={row.key}'));
 assert.ok(title.includes('highlightSegments(row.title,search)'));
 assert.ok(!title.includes('highlightSegments(row.preview'));
});
test('v173 only nonblank search renders nested match spans',()=>{
 assert.ok(title.includes('search.trim()?highlightSegments(row.title,search).map('));
 assert.ok(title.includes(':row.title}</Text>'));
});
test('v173 each highlighted part uses stable per-title segment index',()=>{
 assert.ok(title.includes('.map((part,index)=>'));
 assert.ok(title.includes('<Text key={index} style={part.match?styles.chatTitleMatch173:undefined}>'));
});
test('v173 nonmatching text does not get highlight style',()=>{
 assert.ok(title.includes('part.match?styles.chatTitleMatch173:undefined'));
 assert.ok(title.includes('{part.text}'));
});
test('v178 search highlight uses contrast-safe night accent while retaining Unicode matching',()=>{
 assert.ok(panel.includes("chatTitleMatch173:{backgroundColor:'#C4A4FF',color:'#17121E',fontWeight:'900'}"));
});
test('v173 displayed title retains single-line truncation and compact/unread styles',()=>{
 assert.ok(title.includes('<Text numberOfLines={1} style={[styles.name,compact104&&styles.compactName104,'));
 assert.ok(title.includes('isUnreadChat171(row.unread)&&styles.unreadName171'));
});
test('v173 screen reader still gets the original unmodified chat name',()=>{
 assert.ok(cards.includes("accessibilityLabel={`Open ${row.kind==='group'?'group':'private'} chat: ${row.title}${unreadChatLabel171(row.unread)}`}"));
});
test('v173 no hidden preview is highlighted or exposed in search spans',()=>{
 assert.ok(!cards.includes('highlightSegments(row.preview,'));
 assert.ok(cards.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('filterHiddenPreviewSearch105('));
});
test('v173 privacy remains strict while preview toggle is not loaded',()=>{
 assert.ok(panel.includes('const previewsHidden105=!previewReady105||previewPreference105.accountId!==accountId||'));
});
test('v173 shared highlight function has no network or persistence',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setInterval(', 'setTimeout('])
  assert.equal(model.includes(bad),false,bad);
});
test('v173 sorting, pinned order, archived filters remain authoritative',()=>{
 for(const marker of ['sortUnifiedChats103(rows,sortMode103)',
  'movePinnedChat102(previous,row.key,direction,pinnedOrder102)',
  "filterUnifiedChats(sortedRows103,search,folder,archived)",
  "const activeRows=rows.filter(row=>!archivedSet.has(row.key));"])
  assert.ok(panel.includes(marker),marker);
});
test('v173 pagination still renders only bounded pages',()=>{
 assert.ok(panel.includes('visibleChatPage169(visible,visibleLimit169)'));
 assert.ok(panel.includes('page169.items.map(row=><View key={row.key}'));
 assert.ok(panel.includes('nextChatInboxLimit169(current,visible.length)'));
});
test('v173 tapping a search result does not change open/long-press semantics',()=>{
 assert.ok(cards.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
 assert.ok(cards.includes('onPress={()=>reorderPin102(row,\'up\')}'));
});
test('v173 search accessibility hints remain truthful',()=>{
 assert.ok(panel.includes('Searches chat names only while previews are hidden'));
 assert.ok(panel.includes('Searches chat names and visible message previews, not full chat history'));
});
test('v173 text search remains local and does not create new backend routes',()=>{
 assert.ok(!panel.includes('/me/chats/search'));
 assert.ok(!panel.includes('/messages/search'));
 assert.ok(panel.includes('chatSearchSummary172(search,visible.length,previewsHidden105)'));
});
test('v173 touched TSX parses without diagnostics',()=>{
 const ast=ts.createSourceFile('UnifiedChatsPanel.tsx',panel,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
