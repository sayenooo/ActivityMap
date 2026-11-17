import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { friendRequestBadge } from './friendRequests38';

export type MainTab = 'explore' | 'joined' | 'chats' | 'organize' | 'profile';

const TABS: { key: MainTab; title: string; glyph: string }[] = [
  { key: 'explore', title: 'Explore', glyph: '⌖' },
  { key: 'joined', title: 'My Events', glyph: '▣' },
  { key: 'chats', title: 'Chats', glyph: '◌' },
  { key: 'organize', title: 'Organize', glyph: '+' },
  { key: 'profile', title: 'Profile', glyph: '●' },
];

type Props = { active: MainTab; onSelect: (tab: MainTab) => void;
  joinedUnread?: number; organizerUnread?: number; totalUnread?: number;
  profileRequests?: number | null };

export default function BottomTabs({ active, onSelect, joinedUnread = 0, organizerUnread = 0,
  totalUnread = 0, profileRequests = null }: Props) {
  return <View style={styles.bar} accessibilityRole="tablist">
    {TABS.map(tab => <Pressable
      key={tab.key}
      accessibilityRole="tab"
      accessibilityLabel={tab.title}
      accessibilityState={{ selected: active === tab.key }}
      onPress={() => onSelect(tab.key)}
      style={[styles.tab, active === tab.key && styles.activeTab]}>
      <View style={styles.glyphRow}>
        <Text style={[styles.glyph, active === tab.key && styles.activeLabel]}>{tab.glyph}</Text>
        {((tab.key === 'joined' ? joinedUnread : tab.key === 'organize' ? organizerUnread : tab.key === 'chats' ? totalUnread : 0) > 0 ||
          (tab.key === 'profile' && friendRequestBadge(profileRequests) !== null)) &&
          <View style={styles.unreadBadge}>
            <Text style={styles.badgeText}>
              {tab.key === 'profile' ? friendRequestBadge(profileRequests) :
                (tab.key === 'joined' ? joinedUnread : tab.key === 'organize' ? organizerUnread : totalUnread) > 99 ? '99+' :
                  String(tab.key === 'joined' ? joinedUnread : tab.key === 'organize' ? organizerUnread : totalUnread)}
            </Text>
          </View>}
      </View>
      <Text style={[styles.label, active === tab.key && styles.activeLabel]} numberOfLines={1}>{tab.title}</Text>
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', minHeight: 65, borderTopWidth: 1, borderColor: '#dce4ef',
    backgroundColor: '#fff', paddingHorizontal: 6, paddingTop: 5, paddingBottom: 7 },
  tab: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 3,
    borderRadius: 11, paddingHorizontal: 2 },
  activeTab: { backgroundColor: '#edf5ff' },
  glyphRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  unreadBadge: { minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9,
    backgroundColor: '#d83a51', justifyContent: 'center', alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  glyph: { color: '#6c7d91', fontSize: 21, lineHeight: 25, fontWeight: '600' },
  label: { color: '#6c7d91', fontSize: 11, fontWeight: '500' },
  activeLabel: { color: '#1769c2', fontWeight: '700' },
});
