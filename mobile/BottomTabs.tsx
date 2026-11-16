import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export type MainTab = 'explore' | 'joined' | 'organize' | 'profile';

const TABS: { key: MainTab; title: string; glyph: string }[] = [
  { key: 'explore', title: 'Explore', glyph: '⌖' },
  { key: 'joined', title: 'My Events', glyph: '▣' },
  { key: 'organize', title: 'Organize', glyph: '+' },
  { key: 'profile', title: 'Profile', glyph: '●' },
];

type Props = { active: MainTab; onSelect: (tab: MainTab) => void };

export default function BottomTabs({ active, onSelect }: Props) {
  return <View style={styles.bar} accessibilityRole="tablist">
    {TABS.map(tab => <Pressable
      key={tab.key}
      accessibilityRole="tab"
      accessibilityLabel={tab.title}
      accessibilityState={{ selected: active === tab.key }}
      onPress={() => onSelect(tab.key)}
      style={[styles.tab, active === tab.key && styles.activeTab]}>
      <Text style={[styles.glyph, active === tab.key && styles.activeLabel]}>{tab.glyph}</Text>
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
  glyph: { color: '#6c7d91', fontSize: 21, lineHeight: 25, fontWeight: '600' },
  label: { color: '#6c7d91', fontSize: 11, fontWeight: '500' },
  activeLabel: { color: '#1769c2', fontWeight: '700' },
});
