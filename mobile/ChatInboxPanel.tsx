import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { displayEventTime } from './timeUI';
import { filterChatInbox } from './chatInbox';
import type { InboxRow } from './chatInbox';

type Props = {
  rows: InboxRow[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onOpen: (row: InboxRow) => void;
};

export default function ChatInboxPanel({ rows, loading, error, onRefresh, onOpen }: Props) {
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const visible = filterChatInbox(rows, search, unreadOnly);
  const unreadChats = rows.filter(row => row.unread > 0).length;
  return <View style={styles.section}>
    <View style={styles.header}>
      <View style={styles.headingArea}>
        <Text style={styles.title}>Chats</Text>
        <Text style={styles.subtitle}>{rows.length} group conversations · {unreadChats} unread</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh chats"
        disabled={loading} onPress={onRefresh} style={styles.refresh}>
        <Text style={styles.refreshText}>{loading ? 'Loading…' : 'Refresh'}</Text>
      </Pressable>
    </View>
    <TextInput style={styles.search} value={search} onChangeText={setSearch}
      autoCapitalize="none" placeholder="Search your group chats"
      accessibilityLabel="Search group chats" />
    <View style={styles.filters}>
      <Pressable accessibilityRole="button"
        accessibilityState={{ selected: !unreadOnly }}
        onPress={() => setUnreadOnly(false)}
        style={[styles.chip, !unreadOnly && styles.selectedChip]}>
        <Text style={[styles.chipLabel, !unreadOnly && styles.selectedText]}>All chats</Text>
      </Pressable>
      <Pressable accessibilityRole="button"
        accessibilityState={{ selected: unreadOnly }}
        onPress={() => setUnreadOnly(true)}
        style={[styles.chip, unreadOnly && styles.selectedChip]}>
        <Text style={[styles.chipLabel, unreadOnly && styles.selectedText]}>Unread ({unreadChats})</Text>
      </Pressable>
    </View>
    {!!error && <Text style={styles.error}>{error}</Text>}
    {visible.length === 0
      ? <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{loading && rows.length === 0 ? 'Loading group chats…'
            : rows.length === 0 ? 'No group chats yet' : 'No matching chats'}</Text>
          <Text style={styles.subtitle}>{loading && rows.length === 0 ? 'Checking your joined and organized events.'
            : rows.length === 0
            ? 'Join or organize an activity to find its group chat here.'
            : 'Try clearing your search or selecting All chats.'}</Text>
        </View>
      : visible.map(row => <Pressable key={row.activity.id} accessibilityRole="button"
          accessibilityLabel={`Open chat: ${row.activity.title}`}
          onPress={() => onOpen(row)}
          style={styles.chatCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{row.activity.title.charAt(0).toUpperCase() || '#'}</Text>
          </View>
          <View style={styles.chatInfo}>
            <View style={styles.titleRow}>
              <Text style={styles.eventName} numberOfLines={1}>{row.activity.title}</Text>
              {!!row.unread && <View style={styles.badge}>
                <Text style={styles.badgeText}>{row.unread > 99 ? '99+' : row.unread}</Text>
              </View>}
            </View>
            <Text style={styles.meta} numberOfLines={1}>{row.role} · {displayEventTime(row.activity.start_at)}</Text>
            <Text style={styles.last} numberOfLines={1}>{row.lastIncomingAt
              ? `Last incoming message · ${displayEventTime(row.lastIncomingAt)}`
              : 'No recent incoming messages'}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>)}
    <Text style={styles.footnote}>Chats are available until their scheduled closure. Message access is verified by the server.</Text>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 13, padding: 12, borderWidth: 1, borderColor: '#dce4ed', borderRadius: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headingArea: { flex: 1, gap: 3 },
  title: { fontSize: 22, fontWeight: '700', color: '#172b4d' },
  subtitle: { fontSize: 12, color: '#62738b', lineHeight: 18 },
  refresh: { padding: 10, borderRadius: 10, backgroundColor: '#edf5ff' },
  refreshText: { color: '#1769c2', fontSize: 12, fontWeight: '700' },
  search: { borderWidth: 1, borderColor: '#cedbec', borderRadius: 10,
    padding: 12, backgroundColor: '#fff', fontSize: 14, color: '#1e324a' },
  filters: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 18, backgroundColor: '#f3f6fb' },
  selectedChip: { backgroundColor: '#dcecff' },
  chipLabel: { fontSize: 12, fontWeight: '600', color: '#587089' },
  selectedText: { color: '#1769c2' },
  error: { fontSize: 12, color: '#a23838' },
  empty: { padding: 20, alignItems: 'center', gap: 6 },
  emptyTitle: { fontWeight: '700', color: '#223c56' },
  chatCard: { flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#f6f9fd', borderRadius: 12, padding: 12 },
  avatar: { height: 44, width: 44, borderRadius: 22, backgroundColor: '#deebfc',
    alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 19, fontWeight: '700', color: '#1769c2' },
  chatInfo: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  eventName: { flexShrink: 1, color: '#182d45', fontWeight: '700', fontSize: 15 },
  meta: { color: '#60758d', fontSize: 11 },
  last: { color: '#445b74', fontSize: 12 },
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4,
    backgroundColor: '#d63a57' },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 11 },
  chevron: { fontSize: 24, color: '#728aa6' },
  footnote: { color: '#718197', fontSize: 11, lineHeight: 16 },
});
