import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findMessageMatches, highlightSegments, navigateMatchIndex } from '../messageSearch.ts';

const chat=readFileSync(new URL('../DirectChatPanel.tsx', import.meta.url), 'utf8');
const backend=readFileSync(new URL('../../backend/app/main.py', import.meta.url), 'utf8');
const chrome132=readFileSync(new URL('../directMessageChrome132.ts',import.meta.url),'utf8');

test('DM search only uses the last 100 authenticated messages already in memory',()=>{
 assert.ok(chat.includes('findMessageMatches(messages,searchText)'));
 assert.ok(chat.includes('highlightSegments(message.content,searchText)'));
 assert.ok(chat.includes("setSearchText(value.slice(0,100))"));
 assert.ok(chat.includes('Search only the latest 100 loaded messages'));
 assert.ok(chat.includes('accessibilityLabel="Search loaded private messages"'));
 assert.ok(!backend.includes("'/api/v1/me/direct-messages/search'"));
 assert.ok(!chat.includes('api<unknown>(`/me/direct-messages/search'));
 assert.ok(!chat.includes('AsyncStorage'));
});

test('DM search has accessible previous/next navigation and jumps to selected bubble',()=>{
 assert.ok(chat.includes('accessibilityLabel="Search private messages"'));
 assert.ok(chat.includes('accessibilityLabel="Previous private message match"'));
 assert.ok(chat.includes('accessibilityLabel="Next private message match"'));
 assert.ok(chat.includes('const base=activeMatchIndex>=0?activeMatchIndex'));
 assert.ok(chat.includes('navigateMatchIndex(base,searchMatches.length,direction)'),
   'navigation chooses an appropriate starting result before wrapping');
 assert.ok(chat.includes("scroll.current?.scrollTo({y:Math.max(0,y-60),animated:true})"));
 assert.ok(chat.includes('bubbleOffset.current[message.id]=event.nativeEvent.layout.y'));
 assert.ok(chat.includes('currentMatch?.id===message.id&&styles.activeMatch'));
 assert.ok(chat.includes('styles.highlight'));
});

test('search does not force a jump to the bottom during search or after manual scroll',()=>{
 assert.ok(chat.includes('scrollEventThrottle={80}'));
 // v132 uses the same 90pt threshold with a memo-friendly pure helper.
 assert.ok(chat.includes('const bottom=directNearLatest132('));
 assert.ok(chrome132.includes('offset+viewport>=content-tolerance'));
 assert.ok(chat.includes('if(followLatest.current!==bottom){'));
 assert.ok(chat.includes('followLatest.current=bottom;setAtBottom(bottom)'),
   'scroll state updates both auto-follow and the Latest shortcut');
 assert.ok(chat.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd'));
 assert.ok(chat.includes('setActiveMatchId(null);followLatest.current=true;setAtBottom(true)'),
   'changing peers resets search and scroll without deleting saved drafts');
 assert.ok(chat.includes("useChatDraft(userId,'private',peer.user_id)"),
   'drafts are scoped to the selected friend and current account');
 assert.ok(!chat.includes('setActiveMatchId(null);setDraft'),
   'switching peers must not clear the old conversation draft');
 assert.ok(chat.includes("setSearchOpen(value=>!value)"));
});

test('all results are message content matches with stable wraparound and original text',()=>{
 const rows=[
  {id:'a',content:'Meet me in the library'},
  {id:'b',content:'Coffee?'},
  {id:'c',content:'Library maps are on floor two'},
 ];
 assert.deepEqual(findMessageMatches(rows,'LiBrArY').map(x=>x.id),['a','c']);
 assert.equal(navigateMatchIndex(0,2,1),1);
 assert.equal(navigateMatchIndex(1,2,1),0);
 const sample='library LIBRARY Library';
 const pieces=highlightSegments(sample,'library');
 assert.equal(pieces.map(p=>p.text).join(''),sample);
 assert.equal(pieces.filter(p=>p.match).length,3);
 assert.equal(findMessageMatches(rows,'private-email@example.com').length,0);
});

test('a visible Latest shortcut restores the bottom of a long conversation',()=>{
 assert.ok(chat.includes('accessibilityLabel="Jump to latest private message"'));
 assert.ok(chat.includes('!searchOpen&&!atBottom&&messages.length>0'));
 assert.ok(chat.includes("scroll.current?.scrollToEnd({animated:true})"));
 assert.ok(chat.includes('followLatest.current=bottom;setAtBottom(bottom)'));
});

test('existing protected send flow retains drafts on errors and avoids duplicates',()=>{
 assert.ok(chat.includes('sendLock.current=true'));
 assert.ok(chat.includes("if(!validDirectMessage(saved))"));
 assert.ok(chat.includes('setMessages(old=>mergeDirectMessages(old,[saved]))'));
 assert.ok(chat.includes("onChangeText={changePrivateDraft130}"));
 assert.ok(chat.includes("Sending…"));
 assert.ok(chat.includes("setDraft('');"));
 assert.ok(!chat.includes('setInterval(()=>{void send()'));
});
