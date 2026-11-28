import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const inbox=read('../DirectInboxPanel.tsx');
const chat=read('../DirectChatPanel.tsx');
const tabs=read('../BottomTabs.tsx');
const helper=read('../directMessages.ts');

test('only authenticated foreground DM polling drives the shared inbox and badges',()=>{
 assert.ok(app.includes("if (!token || !userId || !isForeground) return;"));
 assert.ok(app.includes("api<unknown>('/me/direct-messages', token)"));
 assert.ok(app.includes("result.filter(validDirectInbox)"));
 assert.ok(app.includes("setInterval(() => { void refreshDirectInbox(); }, 12000)"));
 assert.ok(app.includes("sessionEpoch.current.isCurrent(generation)"));
 assert.ok(app.includes("setDirectInboxRows([]);"));
 assert.ok(app.includes("setDirectInboxError('')"));
 assert.ok(app.includes("Unable to refresh private chats. Showing last known conversations."));
 assert.ok(app.includes("<UnifiedChatsPanel key={userId}"));
 assert.ok(app.includes("groups={inboxRows} directs={directInboxRows}"));
 assert.ok(!inbox.includes("api<unknown>('/me/direct-messages'"));
});

test('Chats bottom tab counts direct and group messages but preserves group-only event tabs',()=>{
 assert.ok(app.includes("const directUnread = directUnreadTotal(directInboxRows)"));
 assert.ok(app.includes("const combinedUnread = allUnread + directUnread"));
 assert.ok(app.includes("totalUnread={combinedUnread}"));
 assert.ok(app.includes("joinedUnread={joinedUnread} organizerUnread={organizerUnread}"));
 assert.ok(tabs.includes("tab.key === 'chats' ? totalUnread"));
 assert.ok(tabs.includes("tab.key === 'joined' ? joinedUnread"));
 assert.ok(tabs.includes("tab.key === 'organize' ? organizerUnread"));
});

test('the direct-message banner opens the actual friend without disclosing message text',()=>{
 assert.ok(app.includes("accessibilityLabel=\"View new private messages\""));
 assert.ok(app.includes("const newDirectMessage = muteReady ? firstUnmutedPrivate(directInboxRows,mutedKeys) : undefined;"));
 assert.ok(app.includes('const bannerDirectUnread = muteReady ? unmutedPrivateCount(directInboxRows,mutedKeys) : 0;'));
 assert.ok(app.includes('const combinedUnread = allUnread + directUnread;'));
 const start=app.indexOf('accessibilityLabel="View new private messages"');
 const end=app.indexOf('</Pressable>',start);
 const banner=app.slice(start,end);
 assert.ok(banner.includes("user_id: newDirectMessage.user_id"));
 assert.ok(banner.includes("display_name: newDirectMessage.display_name"));
 assert.ok(banner.includes("setScreen('chats')"));
 assert.ok(!banner.includes("last_message"),'no message body shown in a global banner');
 assert.ok(app.includes("accessibilityLabel=\"View new group messages\""),
   'the existing group message banner remains unchanged');
});

test('private inbox searches on-device and offers actual unread filter',()=>{
 assert.ok(inbox.includes('filterDirectInbox(rows,search,unreadOnly)'));
 assert.ok(inbox.includes('directUnreadTotal(rows)'));
 assert.ok(inbox.includes('accessibilityLabel="Search private conversations"'));
 assert.ok(inbox.includes('Unread ({unreadCount})'));
 assert.ok(inbox.includes('row.unread_count>0'));
 assert.ok(inbox.includes('onPress={onRefresh}'));
 assert.ok(helper.includes('row.last_message.toLocaleLowerCase().includes(query)'));
});

test('read receipts refresh global badges without remount loops',()=>{
 assert.ok(app.includes('onRead={() => setDirectInboxRefreshTick(value => value + 1)}'));
 const dmBack=app.slice(app.indexOf('onBack={() => {',app.indexOf('<DirectChatPanel')),
    app.indexOf('onRead=',app.indexOf('<DirectChatPanel')));
 assert.ok(dmBack.includes('setDirectInboxRefreshTick(value => value + 1);'));
 assert.ok(dmBack.includes("setScreen(returnToMyEvents?'joined':returnToDetails?'explore':profileBack);"));
 assert.ok(dmBack.includes('const profileBack=profileChatBack329(profileChatOrigin329.current,userId,directPeer.user_id);'));
 assert.ok(dmBack.includes('profileChatOrigin329.current=null;'));
 assert.ok(dmBack.includes('setInviteIntent70(null);'));
 assert.ok(dmBack.includes('setDirectPeer(null);'));
 assert.ok(chat.includes('if(instance.current===current) onReadRef.current?.();'));
 assert.ok(chat.includes('onReadRef.current=onRead'));
 assert.ok(!chat.includes('refresh,onRead]'), 'changing callback must not reinitialize DM history');
 assert.ok(chat.includes("onContentSizeChange"));
});
