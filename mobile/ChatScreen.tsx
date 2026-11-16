import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { displayEventTime, displayMessageTime } from './timeUI';
import { findMessageMatches, highlightSegments, navigateMatchIndex, normalizedSearch } from './messageSearch';

export type ChatMessage = {
  id: string; sender_id: string; content: string; sent_at: string;
  sender_name?: string | null; reply_to_id?: string | null;
};
export type ChatAccess = { status: 'ACTIVE' | 'READ_ONLY'; closes_at: string; notice: string | null };
export type ChatMember = {
  user_id: string;
  display_name: string;
  role: 'Organizer' | 'Participant';
};

type Props = {
  title: string;
  userId?: string;
  chat: ChatAccess;
  messages: ChatMessage[];
  draft: string;
  busy: boolean;
  onDraftChange: (value: string) => void;
  onSend: (replyToId?: string) => Promise<boolean> | boolean;
  onBack: () => void;
  backAccessibilityLabel?: string;
  onLoadMembers?: () => Promise<ChatMember[]>;
};

function dayHeader(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  }).format(date);
}

export default function ChatScreen({
  title, userId, chat, messages, draft, busy, onDraftChange, onSend, onBack,
  backAccessibilityLabel = 'Back to activity', onLoadMembers,
}: Props) {
  const list = useRef<FlatList<ChatMessage>>(null);
  const nearBottom = useRef(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [members, setMembers] = useState<ChatMember[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const membersRequest = useRef(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [currentNames, setCurrentNames] = useState<Record<string, string>>({});
  const memberLoader = useRef(onLoadMembers);
  memberLoader.current = onLoadMembers;
  // Refresh public nicknames independently from historical message snapshots.
  // Only the authorized members API can supply these user_id -> name pairs.
  useEffect(() => {
    let active = true;
    let loading = false;
    async function refreshNames() {
      const loadMembers = memberLoader.current;
      if (!loadMembers || loading) return;
      loading = true;
      try {
        const rows = await loadMembers();
        if (!active) return;
        const names: Record<string, string> = {};
        rows.forEach(row => { if (row.user_id && row.display_name) names[row.user_id] = row.display_name; });
        setCurrentNames(names);
      } catch { /* Keep the message snapshot if the member directory is temporarily unavailable. */ }
      finally { loading = false; }
    }
    void refreshNames();
    const timer = setInterval(() => { void refreshNames(); }, 20_000);
    return () => { active = false; clearInterval(timer); };
  }, [userId, chat.closes_at]);
  const getSenderName = (message: ChatMessage) =>
    currentNames[message.sender_id] || message.sender_name?.trim() || 'Participant';
  const matches = useMemo(() => findMessageMatches(messages, searchQuery), [messages, searchQuery]);
  const selectedPosition = matches.findIndex(item => item.id === selectedMatchId);
  const activePosition = selectedPosition < 0 ? matches.length - 1 : selectedPosition;
  const activeMatchId = matches[activePosition]?.id ?? null;

  // scrollToIndex works for already laid-out rows; for a longer conversation,
  // FlatList invokes onScrollToIndexFailed and falls back to an estimated
  // offset. The list remains virtualized rather than rendering all messages.
  useEffect(() => {
    if (!searchOpen || !activeMatchId) return;
    const index = messages.findIndex(item => item.id === activeMatchId);
    if (index >= 0) list.current?.scrollToIndex({
      index, animated: true, viewPosition: 0.45,
    });
  }, [searchOpen, searchQuery, activeMatchId]);

  function navigateSearch(direction: -1 | 1) {
    const index = navigateMatchIndex(activePosition, matches.length, direction);
    if (index >= 0) setSelectedMatchId(matches[index].id);
  }
  function closeSearch() {
    setSearchOpen(false);
    setSearchQuery('');
    setSelectedMatchId(null);
  }
  function jumpToLatest() {
    closeSearch();
    nearBottom.current = true;
    setShowJumpToLatest(false);
    list.current?.scrollToEnd({ animated: true });
  }
  async function openMembers() {
    if (!onLoadMembers) return;
    const generation = ++membersRequest.current;
    setMembersOpen(true);
    setMembersLoading(true);
    setMembersError('');
    setSelectedMemberId(null);
    try {
      const result = await onLoadMembers();
      if (membersRequest.current === generation) setMembers(result);
    } catch {
      if (membersRequest.current === generation) {
        setMembers([]);
        setMembersError('Unable to load members. Try again later.');
      }
    } finally {
      if (membersRequest.current === generation) setMembersLoading(false);
    }
  }
  function closeMembers() {
    membersRequest.current += 1;
    setMembersOpen(false);
    setMembers([]);
    setSelectedMemberId(null);
    setMembersLoading(false);
    setMembersError('');
  }
  const selectedMember = members.find(member => member.user_id === selectedMemberId);
  const writable = chat.status === 'ACTIVE';
  // A referenced message can fall outside the last 100 fetched rows.
  const messagesById = useMemo(() => new Map<string, ChatMessage>(messages.map(message => [message.id, message] as const)), [messages]);
  async function sendSelectedReply() {
    const sent = await onSend(replyTo?.id);
    if (sent) setReplyTo(null);
  }
  return <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={styles.header}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={backAccessibilityLabel}
        style={styles.backButton}><Text style={styles.backLabel}>‹ Back</Text></Pressable>
      <View style={styles.headerTitle}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.subtitle}>{writable ? 'Group chat' : 'Chat is read-only'}</Text>
      </View>
      {onLoadMembers && <Pressable accessibilityRole="button"
        accessibilityLabel={membersOpen ? 'Back to messages' : 'View group members'}
        style={styles.searchToggle}
        onPress={() => { if (membersOpen) closeMembers(); else { closeSearch(); void openMembers(); } }}>
        <Text style={styles.searchToggleText}>{membersOpen ? 'Chat' : 'Members'}</Text>
      </Pressable>}
      {!membersOpen && <Pressable accessibilityRole="button" accessibilityLabel={searchOpen ? 'Close message search' : 'Search messages'}
        style={styles.searchToggle} onPress={() => {
          if (searchOpen) closeSearch(); else setSearchOpen(true);
        }}>
        <Text style={styles.searchToggleText}>{searchOpen ? 'Close' : 'Search'}</Text>
      </Pressable>}
    </View>
    {!membersOpen && searchOpen && <View style={styles.searchPanel}>
      <TextInput style={styles.searchInput} value={searchQuery}
        onChangeText={value => { setSearchQuery(value); setSelectedMatchId(null); }}
        maxLength={100} autoCapitalize="none" autoCorrect={false}
        accessibilityLabel="Search chat messages" placeholder="Search recent messages…" />
      <View style={styles.searchControls}>
        <Text style={styles.searchCount} accessibilityLiveRegion="polite">
          {normalizedSearch(searchQuery) ?
            matches.length ? `${activePosition + 1} of ${matches.length} results` : 'No matching messages'
            : 'Search the latest 100 messages'}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous search result"
          disabled={matches.length === 0} onPress={() => navigateSearch(-1)}
          style={[styles.resultButton, !matches.length && styles.resultDisabled]}>
          <Text style={styles.resultButtonText}>↑</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next search result"
          disabled={matches.length === 0} onPress={() => navigateSearch(1)}
          style={[styles.resultButton, !matches.length && styles.resultDisabled]}>
          <Text style={styles.resultButtonText}>↓</Text>
        </Pressable>
      </View>
    </View>}
    {!membersOpen && <View style={styles.notice}>
      <Text style={styles.noticeText}>Chat closes {displayEventTime(chat.closes_at)}</Text>
      {!!chat.notice && <Text style={styles.noticeText}>{chat.notice}</Text>}
    </View>}
    {membersOpen ? <ScrollView style={styles.memberScroll}
      contentContainerStyle={styles.memberContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.memberHeading}>People in this activity</Text>
      <Text style={styles.memberSubtitle}>
        {membersLoading ? 'Loading people…' :
          members.length === 100 ? 'Showing the first 100 people' : `${members.length} people`}
      </Text>
      {!!membersError && <Text style={styles.memberError}>{membersError}</Text>}
      {!membersLoading && !!membersError && <Pressable accessibilityRole="button"
        accessibilityLabel="Retry loading members" onPress={() => void openMembers()}
        style={styles.memberRetry}><Text style={styles.memberRetryText}>Retry</Text></Pressable>}
      {members.map(member => <Pressable key={member.user_id} accessibilityRole="button"
        accessibilityLabel={`View member: ${member.display_name}`}
        onPress={() => setSelectedMemberId(member.user_id === selectedMemberId ? null : member.user_id)}
        style={styles.memberRow}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberInitial}>{member.display_name.trim().slice(0, 1).toUpperCase() || '?'}</Text>
        </View>
        <View style={styles.memberDetails}>
          <Text style={styles.memberName} numberOfLines={1}>
            {member.display_name}{member.user_id === userId ? ' (You)' : ''}
          </Text>
          <Text style={styles.memberRole}>{member.role}</Text>
        </View>
        <Text style={styles.memberArrow}>›</Text>
      </Pressable>)}
      {!!selectedMember && <View style={styles.memberProfile}>
        <Text style={styles.memberProfileTitle}>Member profile</Text>
        <Text style={styles.memberProfileName}>{selectedMember.display_name}
          {selectedMember.user_id === userId ? ' (You)' : ''}</Text>
        <Text style={styles.memberRole}>{selectedMember.role} · Activity group member</Text>
        <Text style={styles.memberNote}>Contact details are private.</Text>
      </View>}
      {!membersLoading && members.length === 0 && !membersError &&
        <Text style={styles.memberSubtitle}>No active members to display.</Text>}
    </ScrollView> : <FlatList
      ref={list}
      style={styles.list}
      contentContainerStyle={styles.listContent}
      data={messages}
      keyExtractor={item => item.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      onScroll={event => {
        const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
        const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 90;
        nearBottom.current = atBottom;
        setShowJumpToLatest(messages.length > 5 && !atBottom);
      }}
      scrollEventThrottle={200}
      onContentSizeChange={() => {
        if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: true });
      }}
      onScrollToIndexFailed={info => {
        list.current?.scrollToOffset({
          offset: Math.max(0, info.averageItemLength * info.index),
          animated: false,
        });
      }}
      ListEmptyComponent={<Text style={styles.empty}>No messages yet. Say hello to your group!</Text>}
      renderItem={({ item, index }) => {
        const mine = !!userId && item.sender_id === userId;
        const day = dayHeader(item.sent_at);
        const previous = index ? dayHeader(messages[index - 1].sent_at) : '';
        return <View>
          {day !== previous && <Text style={styles.dayHeader}>{day}</Text>}
          <View style={[styles.bubble, mine ? styles.ownBubble : styles.otherBubble,
            searchOpen && activeMatchId === item.id && styles.activeMatchBubble]}>
            {!mine && <Text style={styles.sender}>{getSenderName(item)}</Text>}
            {!!item.reply_to_id && <View style={[styles.replyQuote, mine && styles.ownReplyQuote]}>
              {messagesById.get(item.reply_to_id) ? <>
                <Text style={[styles.replyQuoteName, mine && styles.ownText]} numberOfLines={1}>
                  {getSenderName(messagesById.get(item.reply_to_id)!)}
                </Text>
                <Text style={[styles.replyQuoteBody, mine && styles.ownText]} numberOfLines={2}>
                  {messagesById.get(item.reply_to_id)!.content}
                </Text>
              </> : <Text style={[styles.replyQuoteBody, mine && styles.ownText]}>Original message unavailable</Text>}
            </View>}
            <Text style={[styles.body, mine && styles.ownText]}>
              {searchOpen && normalizedSearch(searchQuery)
                ? highlightSegments(item.content, searchQuery).map((part, partIndex) =>
                  <Text key={partIndex} style={part.match ? styles.searchHighlight : undefined}>{part.text}</Text>)
                : item.content}
            </Text>
            <View style={styles.bubbleFooter}>
              {writable && <Pressable accessibilityRole="button"
                accessibilityLabel={`Reply to message from ${getSenderName(item)}`}
                onPress={() => setReplyTo(item)} hitSlop={8}>
                <Text style={[styles.replyAction, mine && styles.ownTime]}>↩ Reply</Text>
              </Pressable>}
              <Text style={[styles.time, mine && styles.ownTime]}>{displayMessageTime(item.sent_at)}</Text>
            </View>
          </View>
        </View>;
      }}
    />}
    {!membersOpen && showJumpToLatest && <Pressable accessibilityRole="button"
      accessibilityLabel="Jump to latest message" onPress={jumpToLatest}
      style={styles.jumpButton}>
      <Text style={styles.jumpText}>Latest messages ↓</Text>
    </Pressable>}
    {!membersOpen && (writable
      ? <View style={styles.composerWrapper}>
          {!!replyTo && <View style={styles.composerReply}>
            <View style={styles.composerReplyText}>
              <Text style={styles.composerReplyName} numberOfLines={1}>Reply to {getSenderName(replyTo)}</Text>
              <Text style={styles.composerReplyBody} numberOfLines={1}>{replyTo.content}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel reply"
              style={styles.cancelReply} onPress={() => setReplyTo(null)}>
              <Text style={styles.cancelReplyText}>✕</Text>
            </Pressable>
          </View>}
          <View style={styles.composer}>
          <TextInput
            style={styles.messageInput}
            value={draft}
            onChangeText={onDraftChange}
            multiline
            maxLength={3000}
            placeholder="Message your group…"
            accessibilityLabel="Message your group"
            textAlignVertical="center"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            disabled={busy || !draft.trim()}
            onPress={() => void sendSelectedReply()}
            style={[styles.send, (busy || !draft.trim()) && styles.sendDisabled]}
          >
            <Text style={styles.sendText}>{busy ? '…' : 'Send'}</Text>
          </Pressable>
          </View>
        </View>
      : <View style={styles.closed}><Text style={styles.closedText}>Messaging is closed. You can still read the conversation.</Text></View>)}
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f7f9fc' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10,
    borderBottomWidth: 1, borderColor: '#e2e8f0', backgroundColor: 'white' },
  backButton: { paddingVertical: 8, paddingHorizontal: 6 },
  backLabel: { fontSize: 16, color: '#1769c2', fontWeight: '600' },
  headerTitle: { flex: 1 }, title: { fontSize: 17, fontWeight: '700', color: '#172b4d' },
  searchToggle: { paddingHorizontal: 8, paddingVertical: 9, backgroundColor: '#edf5ff', borderRadius: 9 },
  searchToggleText: { color: '#1769c2', fontWeight: '700', fontSize: 12 },
  searchPanel: { paddingHorizontal: 12, paddingVertical: 9, gap: 8,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e2e8f0' },
  searchInput: { borderWidth: 1, borderColor: '#cad9e9', backgroundColor: '#f8fbff',
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, color: '#152337',
    fontSize: 14 },
  searchControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchCount: { flex: 1, color: '#536579', fontSize: 12 },
  resultButton: { backgroundColor: '#edf5ff', paddingHorizontal: 14,
    paddingVertical: 8, borderRadius: 8 },
  resultDisabled: { opacity: 0.4 },
  resultButtonText: { color: '#1769c2', fontWeight: '700', fontSize: 18 },
  subtitle: { fontSize: 12, color: '#63748b', marginTop: 2 },
  notice: { backgroundColor: '#eef4fb', paddingHorizontal: 16, paddingVertical: 7, gap: 3 },
  noticeText: { fontSize: 12, color: '#4c617d', textAlign: 'center' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 14, paddingVertical: 16, flexGrow: 1, justifyContent: 'flex-end', gap: 8 },
  empty: { color: '#6b7e97', textAlign: 'center', marginTop: 36, fontSize: 14 },
  dayHeader: { alignSelf: 'center', marginVertical: 10, color: '#6a7b91', fontSize: 12 },
  bubble: { maxWidth: '83%', borderRadius: 17, paddingHorizontal: 13, paddingVertical: 9, gap: 4 },
  ownBubble: { backgroundColor: '#1769c2', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  activeMatchBubble: { borderWidth: 2, borderColor: '#e8a72d' },
  searchHighlight: { backgroundColor: '#ffe59a', color: '#142437' },
  otherBubble: { backgroundColor: '#fff', alignSelf: 'flex-start', borderBottomLeftRadius: 4,
    borderWidth: 1, borderColor: '#e1e8f2' },
  sender: { fontWeight: '600', color: '#526784', fontSize: 12 },
  body: { fontSize: 15, lineHeight: 21, color: '#142437' },
  ownText: { color: 'white' },
  replyQuote: { borderLeftWidth: 3, borderLeftColor: '#8aafd8',
    backgroundColor: '#edf5ff', borderRadius: 5, paddingVertical: 5, paddingHorizontal: 8 },
  ownReplyQuote: { backgroundColor: '#347cc5', borderLeftColor: '#d8ecff' },
  replyQuoteName: { fontWeight: '700', fontSize: 11, color: '#2462a1' },
  replyQuoteBody: { fontSize: 12, color: '#526784' },
  bubbleFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 24 },
  replyAction: { fontSize: 11, fontWeight: '600', color: '#507eaf', paddingVertical: 3 },
  composerWrapper: { backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e2e8f0' },
  composerReply: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingTop: 9, paddingBottom: 3, gap: 12 },
  composerReplyText: { flex: 1, borderLeftWidth: 3, borderLeftColor: '#1769c2', paddingLeft: 9 },
  composerReplyName: { fontSize: 12, color: '#1769c2', fontWeight: '700' },
  composerReplyBody: { fontSize: 12, color: '#687b93' },
  cancelReply: { padding: 8 }, cancelReplyText: { fontSize: 16, color: '#687b93' },
  time: { alignSelf: 'flex-end', color: '#78899b', fontSize: 10 },
  ownTime: { color: '#e2efff' },
  jumpButton: { alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 9,
    borderRadius: 18, backgroundColor: '#e4efff', marginBottom: 6 },
  jumpText: { color: '#1769c2', fontWeight: '700', fontSize: 12 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', padding: 10, gap: 8,
    backgroundColor: 'white', borderTopWidth: 1, borderColor: '#e2e8f0' },
  messageInput: { flex: 1, minHeight: 42, maxHeight: 130, borderWidth: 1,
    borderColor: '#cfdae8', borderRadius: 22, paddingHorizontal: 15, paddingVertical: 9,
    color: '#152337', backgroundColor: '#f9fbfe', fontSize: 15 },
  send: { backgroundColor: '#1769c2', minHeight: 42, borderRadius: 22, paddingHorizontal: 16,
    alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { backgroundColor: '#9cb2cc' },
  sendText: { color: 'white', fontWeight: '700', fontSize: 14 },
  memberScroll: { flex: 1, backgroundColor: '#f7f9fc' },
  memberContent: { padding: 15, gap: 10, paddingBottom: 36 },
  memberHeading: { fontSize: 20, fontWeight: '700', color: '#172b4d' },
  memberSubtitle: { color: '#5c7088', fontSize: 12 },
  memberError: { color: '#9f2d2d', fontSize: 13 },
  memberRetry: { alignSelf: 'flex-start', backgroundColor: '#e0eefd', borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 10 },
  memberRetryText: { color: '#1769c2', fontWeight: '700' },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e1e8f2',
    borderRadius: 12, padding: 11 },
  memberAvatar: { height: 42, width: 42, borderRadius: 21, backgroundColor: '#dfeafb',
    alignItems: 'center', justifyContent: 'center' },
  memberInitial: { color: '#1769c2', fontSize: 18, fontWeight: '700' },
  memberDetails: { flex: 1, gap: 3 },
  memberName: { fontSize: 15, fontWeight: '600', color: '#172b4d' },
  memberRole: { color: '#687b93', fontSize: 12 },
  memberArrow: { color: '#7c90ab', fontSize: 23 },
  memberProfile: { padding: 15, gap: 8, backgroundColor: '#edf5ff',
    borderRadius: 12, borderWidth: 1, borderColor: '#cfdef2' },
  memberProfileTitle: { fontSize: 13, color: '#536a88', fontWeight: '600' },
  memberProfileName: { fontSize: 18, color: '#172b4d', fontWeight: '700' },
  memberNote: { fontSize: 12, color: '#687b93' },
  closed: { backgroundColor: '#fff', padding: 18 },
  closedText: { textAlign: 'center', color: '#657890' },
});
