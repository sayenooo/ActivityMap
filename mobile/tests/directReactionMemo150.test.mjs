import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const dm=read('../DirectChatPanel.tsx');
const poll=read('../directPoll133.ts');
const badgesStart=dm.indexOf('const DirectReactionBadges150=React.memo(');
const panelStart=dm.indexOf('export default function DirectChatPanel(');
const badges=dm.slice(badgesStart,panelStart);
const component=dm.slice(panelStart);
const reactionStart=component.indexOf('async function reactToDirectMessage(');
const actionStart=component.indexOf('const reactionAction150=useRef<');
const stableStart=component.indexOf('const stableReactionPress150=useMemo(');
const nextFunction=component.indexOf('async function saveDirectText(',stableStart);
const stable=component.slice(actionStart,nextFunction);
const reaction=component.slice(reactionStart,actionStart+1400);

test('v150 chips render in memoized module-level React component',()=>{
 assert.ok(badgesStart>=0&&panelStart>badgesStart);
 assert.ok(badges.includes('React.memo(function DirectReactionBadges150('));
 assert.ok(badges.trimEnd().endsWith('});'));
});
test('v150 props include verified message, ownership, busy state and click callback',()=>{
 const props=dm.slice(dm.indexOf('type DirectReactionBadges150Props='),badgesStart);
 for(const s of ['message:DirectMessage','mine:boolean','disabled:boolean',
   'reactToDirectMessage:(message:DirectMessage,emoji:string)=>void'])
   assert.ok(props.includes(s),s);
});
test('v150 memo uses default React shallow comparison',()=>{
 assert.ok(!badges.includes('areEqual('));
 assert.ok(!badges.includes('useMemo('));
});
test('v150 a message without reactions cannot show fake badges',()=>{
 assert.ok(badges.includes('if(!message.reactions?.length||message.deleted_at)return null;'));
});
test('v150 deleted text cannot continue offering a reaction button',()=>{
 assert.ok(badges.includes('message.deleted_at)return null;'));
});
test('v150 every chip is keyed by the verified reaction emoji',()=>{
 assert.ok(badges.includes('message.reactions.map(reaction=><Pressable key={reaction.emoji}'));
});
test('v150 confirmed emoji and count remain visible',()=>{
 assert.ok(badges.includes('{reaction.emoji} {reaction.count}'));
 assert.ok(badges.includes('styles.reactionBadgeText'));
});
test('v150 selected reaction is derived from server-confirmed mine flag',()=>{
 assert.ok(badges.includes('accessibilityState={{selected:reaction.mine,disabled}}'));
 assert.ok(badges.includes('reaction.mine&&styles.myReactionBadge'));
});
test('v150 badge labeling distinguishes adding and removing reactions',()=>{
 assert.ok(badges.includes("'Tap to remove your reaction':'Tap to react'"));
 assert.ok(badges.includes('reaction.count'));
});
test('v150 buttons keep disabled state during any reaction request',()=>{
 assert.ok(badges.includes('disabled={disabled}'));
 assert.ok(component.includes('message={message} mine={mine} disabled={!!reactionBusyId}'));
});
test('v150 each chip still uses original authenticated reaction endpoint',()=>{
 assert.ok(badges.includes('onPress={()=>void reactToDirectMessage(message,reaction.emoji)}'));
 assert.ok(component.includes('/me/direct-messages/${encodeURIComponent(peerId)}/reactions'));
 assert.ok(component.includes("token,'POST',{message_id:target282.id,emoji}"));
});
test('v150 response ID and payload are still confirmed before display',()=>{
 assert.ok(reaction.includes('saved?.message_id!==target282.id||!Array.isArray(saved.reactions)'));
 assert.ok(reaction.includes('safeDirectReactions(saved.reactions)'));
});
test('v150 changing one badge does not rebuild unrelated message objects',()=>{
 assert.match(reaction,/setMessages\(rows=>rows\.map\(row=>\s*row\.id===target282\.id&&row\.sender_id===target282\.sender_id&&\s*row\.sent_at===target282\.sent_at&&!row\.deleted_at\s*\?\{\.\.\.row,reactions:verified\}:row\)\);/);
 assert.ok(poll.includes('return old&&sameDirectRow133(old,row)?old:row;'));
});
test('v150 reaction sending still gates foreground, deletion and request lock',()=>{
 assert.match(reaction,/const target282=currentDirectReaction282\(\s*message,committedReaction282\.current\.rows,directScope156,\s*committedReaction282\.current\.scope,isForeground\);/);
 assert.ok(reaction.includes('if(!target282||reactionLock.current||'));
 assert.ok(reaction.includes('latestDirectScope167.current!==directScope156||'));
 const guard=read('../currentDirectReaction282.ts');
 assert.ok(guard.includes('foreground!==true'));
 assert.ok(guard.includes('!!current.deleted_at)return null;'));
 assert.ok(reaction.includes('REACTION_EMOJIS.some(value=>value===emoji)'));
 assert.ok(reaction.includes('reactionLock.current=true;'));
});
test('v150 chip callback stays stable while typing or search changes',()=>{
 assert.ok(stable.includes('const stableReactionPress150=useMemo(()=>'));
 assert.ok(stable.includes('},[userId,peerId,token]);'));
 assert.ok(!stable.includes('draft'));
 assert.ok(!stable.includes('searchText'));
});
test('v150 stable callback reads currently active handler from ref',()=>{
 assert.ok(stable.includes('reactionAction150.current={userId,peerId,token,handler:reactToDirectMessage};'));
 assert.ok(stable.includes('const action=reactionAction150.current;'));
 assert.ok(stable.includes('void action.handler(message,emoji);'));
});
test('v150 stale click from different user is ignored',()=>{
 assert.ok(stable.includes('action.userId!==scope.userId'));
});
test('v150 stale click from different peer is ignored',()=>{
 assert.ok(stable.includes('action.peerId!==scope.peerId'));
});
test('v150 stale click from different token is ignored',()=>{
 assert.ok(stable.includes('action.token!==scope.token'));
});
test('v150 stale callback fails closed when no authorized handler exists',()=>{
 assert.ok(stable.includes('if(!action||action.userId!==scope.userId||'));
 assert.ok(stable.indexOf('if(!action||')<stable.indexOf('void action.handler'));
});
test('v150 active identity changes create a new callback to isolate old rows',()=>{
 assert.ok(stable.includes('const scope={userId,peerId,token};'));
 assert.ok(stable.includes('},[userId,peerId,token]);'));
});
test('v150 badge receives stable callback and does not inline an anonymous parent function',()=>{
 assert.ok(component.includes('reactToDirectMessage={stableReactionPress150}'));
 assert.ok(!component.includes('reactToDirectMessage={(message,emoji)=>'));
});
test('v150 reaction options menu continues to use exact same authenticated handler',()=>{
 assert.ok(component.includes('onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}'));
 assert.ok(component.includes('reactionChoice139(selectedMessage.reactions,emoji,\'private\')'));
});
test('v150 optimistic unsent bubbles remain outside authenticated badge component',()=>{
 const accepted=component.indexOf('<DirectReactionBadges150'),pending=component.indexOf('{optimisticVisible131.map(message=>{');
 assert.ok(accepted>=0&&pending>accepted);
 assert.ok(!component.slice(pending).includes('<DirectReactionBadges150'));
});
test('v150 badge component has no storage, network, background work or account state',()=>{
 for(const forbidden of ['api(', 'fetch(', 'SecureStore','AsyncStorage','useEffect(',
  'useState(', 'useRef(', 'useMemo(', 'setMessages(', 'setTimeout(', 'setInterval('])
  assert.ok(!badges.includes(forbidden),forbidden);
});
test('v150 full direct chat still parses as TypeScript JSX',()=>{
 const ast=ts.createSourceFile('DirectChatPanel.tsx',dm,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(ast.parseDiagnostics.map(e=>ts.flattenDiagnosticMessageText(e.messageText,' ')),[]);
});
