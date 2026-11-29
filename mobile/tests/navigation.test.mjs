import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const tabs = readFileSync(new URL('../BottomTabs.tsx', import.meta.url), 'utf8');
const profile = readFileSync(new URL('../ProfilePanel.tsx', import.meta.url), 'utf8');

test('five accessible bottom tabs include a dedicated Chats inbox', () => {
  for (const tab of ['explore', 'joined', 'chats', 'organize', 'profile']) {
    assert.match(tabs, new RegExp(`key: '${tab}'`));
  }
  assert.ok(tabs.includes('accessibilityRole="tab"'));
  assert.ok(tabs.includes('accessibilityState={{ selected: active === tab.key }}'));
  // The Calendar subroute keeps the five real tabs and highlights My Events.
  assert.ok(app.includes("<BottomTabs active={screen==='calendar'?'joined':screen} onSelect={next=>{profileChatOrigin329.current=null;setScreen(next);}}"));
  assert.ok(!tabs.includes("key: 'calendar'"));
  assert.ok(app.includes('joinedUnread={joinedUnread} organizerUnread={organizerUnread}'));
  assert.ok(tabs.includes('unreadBadge'));
  assert.ok(tabs.includes("key: 'chats', title: 'Chats'"));
  assert.ok(app.includes('totalUnread={combinedUnread}'));
  assert.ok(app.includes('const combinedUnread = allUnread + directUnread;'));
  assert.ok(app.includes("screen === 'chats' && userId && <UnifiedChatsPanel key={userId}"));
  assert.ok(tabs.includes('99+'));
  assert.ok(!app.includes("screen === 'explore' ? '● Explore'"));
});

test('the chat stays full-screen and tabs remain outside the event scroll view', () => {
  const chatIndex = app.indexOf('? <ChatScreen');
  // The main ScrollView may gain a ref for wizard navigation.
  // Match its scroll style independently of prop order/optional refs.
  const scrollMatch = /<ScrollView\b[^>]*\bref=\{mainScrollRef\}\s+style=\{\[styles\.scroll,/.exec(app);
  const scrollIndex = scrollMatch?.index ?? -1;
  const tabsIndex = app.indexOf('<BottomTabs active={');
  assert.ok(chatIndex !== -1 && scrollIndex !== -1 && tabsIndex > scrollIndex);
  const lastScrollClose = app.lastIndexOf('</ScrollView>');
  assert.ok(lastScrollClose > scrollIndex && tabsIndex > lastScrollClose,
    'bottom tabs must appear after the closing ScrollView, regardless of line endings');
  assert.ok(app.includes("if (!token || !selected || (screen !== 'explore' && !chatOpen) || !isForeground) return;"), 'poll only the authenticated foreground Explore detail or open full-screen chat');
  assert.ok(app.includes("selected && (!token || screen === 'explore')"), 'hide old event detail on Profile tab');
});

test('profile displays only real account and membership values, with sign out', () => {
  assert.ok(app.includes("screen === 'profile' && <ProfilePanel"));
  assert.ok(app.includes('onSignOut={logout}'));
  assert.ok(app.includes('mine.filter(event => event.left_at === null).length'));
  assert.ok(app.includes("event.attendance_status === 'CHECKED_IN'"));
  assert.ok(profile.includes('Account connected'));
  assert.ok(profile.includes("userId ? 'Account connected' : 'Checking your account…'"));
  assert.ok(profile.includes('accessibilityLabel="Add or change profile photo"'));
  assert.ok(profile.includes('accessibilityLabel="Choose profile photo"'));
  assert.ok(!profile.includes('Profile photos are planned for a later version.'));
  assert.ok(profile.includes('Edit display name'));
  assert.ok(!profile.includes('AsyncStorage'), 'never persist tokens in a plain storage');
});

test('discoverable categories are selectable without removing free-text filtering', () => {
  assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
  assert.match(app,/const\s+liveDiscoverable\s*=\s*filterDiscoverableActivities\(items,\s*'',\s*'',\s*discoveryNow\)/);
  assert.ok(app.includes('availableCategories340(liveDiscoverable)'));
  assert.ok(app.includes("onPress={() => setCategory('')}"));
  assert.ok(app.includes('onPress={() => setCategory(option)}'));
  assert.ok(app.includes('accessibilityLabel={`Filter by ${option}`}'),
    'category chips stay accessible without a redundant category text field');
  assert.ok(app.includes('onChangeText={value => { setSearch(value); setVisibleLimit(20); }}'),
    'search remains available with the new Explore presentation');
  assert.ok(app.includes('horizontal showsHorizontalScrollIndicator={false}'));
});
