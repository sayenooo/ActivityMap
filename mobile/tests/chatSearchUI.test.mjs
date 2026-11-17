import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');

test('search works from any chat screen without changing the API', () => {
  assert.ok(chat.includes('accessibilityLabel="Search chat messages"'));
  assert.ok(chat.includes("accessibilityLabel={searchOpen ? 'Close message search' : 'Search messages'}"));
  assert.ok(chat.includes("findMessageMatches(messages, searchQuery)"));
  assert.ok(chat.includes("onChangeText={value => { setSearchQuery(value); setSelectedMatchId(null); }}"));
  assert.ok(chat.includes("matches.length ? `${activePosition + 1} of ${matches.length} results`"));
  assert.ok(chat.includes('onPress={() => navigateSearch(-1)}'));
  assert.ok(chat.includes('onPress={() => navigateSearch(1)}'));
});

test('search displays highlights and jumps to matches without unmounting composer', () => {
  assert.ok(chat.includes('highlightSegments(item.content, searchQuery)'));
  assert.ok(chat.includes("part.match ? styles.searchHighlight : undefined"));
  assert.ok(chat.includes('searchOpen && activeMatchId === item.id && styles.activeMatchBubble'));
  assert.ok(chat.includes('list.current?.scrollToIndex'));
  assert.ok(chat.includes('onScrollToIndexFailed'));
  assert.ok(chat.includes("if (!searchOpen && nearBottom.current) list.current?.scrollToEnd"));
  assert.ok(chat.includes("chat.status === 'ACTIVE'"));
  assert.ok(chat.includes('onSend={onSend}') === false, 'the existing composer still uses its Pressable');
  assert.ok(chat.includes('accessibilityLabel="Send message"'));
});

test('search states it only covers the loaded recent history and never sends queries', () => {
  assert.ok(chat.includes('Search the latest 100 messages'));
  assert.ok(chat.includes('maxLength={100}'));
  // Group settings, pins and media now require authenticated API calls,
  // but the search calculation/navigation themselves must remain local.
  const start = chat.indexOf('const matches = useMemo(() => findMessageMatches(messages, searchQuery)');
  const end = chat.indexOf('async function openMembers(', start);
  assert.ok(start >= 0 && end > start, 'find the entire search-only implementation');
  const localSearch = chat.slice(start, end);
  assert.ok(!localSearch.includes('api('), 'local search never calls the API');
  assert.ok(!localSearch.includes('fetch('), 'local search never fetches remote results');
  assert.ok(!chat.includes('/messages/search'), 'chat never uses an unapproved remote search route');
  assert.ok(chat.includes('const [searchQuery, setSearchQuery] = useState'));
  assert.ok(chat.includes('function closeSearch()'));
});

test('scrolling away from latest messages offers an accessible jump action', () => {
  assert.ok(chat.includes('accessibilityLabel="Jump to latest message"'));
  assert.ok(chat.includes('setShowJumpToLatest(messages.length > 5 && !atBottom)'));
  assert.ok(chat.includes('function jumpToLatest()'));
  assert.ok(chat.includes('nearBottom.current = true'));
  assert.ok(chat.includes('list.current?.scrollToEnd({ animated: true })'));
  assert.ok(chat.includes('Latest messages ↓'));
});
