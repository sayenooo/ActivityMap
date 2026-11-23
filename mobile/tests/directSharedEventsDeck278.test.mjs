import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directSharedEventsDeck278} from '../directSharedEventsDeck278.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../directSharedEventsDeck278.ts');
const screen=read('../DirectChatPanel.tsx');
const deck=(count,shortcut,jump,expanded,search)=>
  directSharedEventsDeck278(count,shortcut,jump,expanded,search);

test('v278 default Direct view is compact with real loaded invitation count',()=>{
 assert.deepEqual(deck(3,true,false,false,false),
  {available:true,expanded:false,count:3});
});
test('v278 expanding an existing invitations list reveals tools',()=>{
 assert.deepEqual(deck(3,false,false,true,false),
  {available:true,expanded:true,count:3});
});
test('v278 a single shortcut still makes tools discoverable',()=>{
 assert.deepEqual(deck(0,true,false,false,false),
  {available:true,expanded:false,count:1});
});
test('v278 a genuine unread invite jump is available even with one loaded card',()=>{
 assert.deepEqual(deck(1,false,true,true,false),
  {available:true,expanded:true,count:1});
});
test('v278 one ordinary invitation without a panel action does not show an empty toggle',()=>{
 assert.deepEqual(deck(1,false,false,true,false),
  {available:false,expanded:false,count:0});
});
test('v278 zero invitations and no shortcut do not show any control',()=>{
 assert.deepEqual(deck(0,false,false,true,false),
  {available:false,expanded:false,count:0});
});
test('v278 message search hides the expanded drawer without losing data',()=>{
 assert.deepEqual(deck(4,true,true,true,true),
  {available:true,expanded:false,count:4});
});
test('v278 malformed counts never invent an invitation or overflow a badge',()=>{
 for(const bad of [-1,1.2,NaN,Infinity,'4',null,undefined,[],{}])
  assert.deepEqual(deck(bad,false,false,true,false),
   {available:false,expanded:false,count:0});
});
test('v278 only explicit booleans authorize revealing shortcuts',()=>{
 for(const value of ['true',1,{},[],null,undefined]){
  assert.deepEqual(deck(0,value,value,true,false),
   {available:false,expanded:false,count:0});
 }
});
test('v278 malformed expansion cannot open tools',()=>{
 for(const value of ['true',1,{},[],null,undefined])
  assert.deepEqual(deck(2,false,false,value,false),
   {available:true,expanded:false,count:2});
});
test('v278 count is not inflated when shortcut and unread refer to existing cards',()=>{
 assert.equal(deck(5,true,true,false,false).count,5);
});
test('v278 source initializes collapsed and resets on account/peer/token switch',()=>{
 assert.ok(screen.includes('const [sharedEventsExpanded278,setSharedEventsExpanded278]=useState(false);'));
 assert.ok(screen.includes('useEffect(()=>{setSharedEventsExpanded278(false);},[peerId,userId,token]);'));
});
test('v278 only supported loaded UI actions make the drawer available',()=>{
 assert.ok(screen.includes('const sharedEventsDeck278=directSharedEventsDeck278('));
 assert.ok(screen.includes('invitationCards78.length,!!eventShortcut88&&!!onOpenActivity74,'));
 assert.ok(screen.includes('canJumpInvitation77,sharedEventsExpanded278,searchOpen);'));
});
test('v278 44pt accessible accordion wraps existing invitation tool cluster',()=>{
 const opening=screen.indexOf('{sharedEventsDeck278.expanded&&<>');
 const content=screen.indexOf('{!searchOpen&&eventShortcut88&&onOpenActivity74&&<View',opening);
 const closing=screen.indexOf('</>}\n    {!!error&&',content);
 assert.ok(opening>0&&content>opening&&closing>content);
 assert.ok(screen.includes('accessibilityLabel={sharedEventsDeck278.expanded'));
 assert.ok(screen.includes('accessibilityState={{expanded:sharedEventsDeck278.expanded}}'));
 assert.ok(screen.includes('sharedEventsToggle278:{minHeight:44'));
 assert.ok(screen.includes('✦ Shared events · {sharedEventsDeck278.count}'));
});
test('v278 activity actions and invitation search remain reachable',()=>{
 for(const action of [
  'onPress={()=>navigateInvitation78(-1)}',
  'onPress={()=>navigateInvitation78(1)}',
  'accessibilityLabel="Show invitation list"',
  'accessibilityLabel="Show invitation search, filters and sort"',
  'accessibilityLabel="Clear invitation filters"',
  'accessibilityLabel="Jump to recent unread activity invitation"',
  'accessibilityLabel={action81===\'view\'',
 ])
  assert.ok(screen.includes(action),action);
});
test('v278 jumping to an invitation collapses tools for better message visibility',()=>{
 const focus=screen.slice(screen.indexOf('function focusInvitation79('),
  screen.indexOf('const inviteTarget77='));
 assert.ok(focus.includes('setSharedEventsExpanded278(false);'));
 const jump=screen.slice(screen.indexOf('function jumpToInvitation77()'),
  screen.indexOf('const activeMatchIndex=',screen.indexOf('function jumpToInvitation77()')));
 assert.ok(jump.includes('setSharedEventsExpanded278(false);'));
});
test('v278 no network, personal data persistence, or claimed online status in new helper',()=>{
 for(const unsafe of ['api(', 'fetch(', 'AsyncStorage','SecureStore',
  'Clipboard.', 'console.', 'Online', 'typing', '.focus('])
  assert.ok(!helper.includes(unsafe),unsafe);
});
test('v278 helper and Direct TSX parse without errors',()=>{
 for(const [name,code,kind] of [
  ['directSharedEventsDeck278.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(x=>
   ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
