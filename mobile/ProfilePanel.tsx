import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  email: string;
  displayName?: string | null;
  userId?: string;
  activeEvents: number;
  checkedInEvents: number;
  onSignOut: () => void;
};

export default function ProfilePanel({ email, displayName, userId, activeEvents, checkedInEvents, onSignOut }: Props) {
  const preferredName = displayName?.trim() || '';
  const initial = (preferredName || email).trim().charAt(0).toUpperCase() || '?';
  return <View style={styles.panel}>
    <Text style={styles.heading}>Your profile</Text>
    <View style={styles.identity}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initial}</Text></View>
      <View style={styles.details}>
        <Text style={styles.identityLabel}>Signed in</Text>
        {!!preferredName && <Text style={styles.displayName} numberOfLines={2}>{preferredName}</Text>}
        <Text style={styles.email} numberOfLines={2}>{email.trim() || 'Your ActivityMap account'}</Text>
        <Text style={styles.hint}>{userId ? 'Account connected' : 'Checking your account…'}</Text>
      </View>
    </View>
    <View style={styles.stats}>
      <View style={styles.stat}>
        <Text style={styles.count}>{activeEvents}</Text>
        <Text style={styles.statLabel}>Joined events</Text>
      </View>
      <View style={styles.stat}>
        <Text style={styles.count}>{checkedInEvents}</Text>
        <Text style={styles.statLabel}>Check-ins</Text>
      </View>
    </View>
    <Text style={styles.hint}>Profile photos and editing will be available in a later version.</Text>
    <Pressable style={styles.signOut} accessibilityRole="button" accessibilityLabel="Sign out"
      onPress={onSignOut}>
      <Text style={styles.signOutText}>Sign out</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  panel: { gap: 18, backgroundColor: '#fff', padding: 14, borderColor: '#dce4ef', borderWidth: 1,
    borderRadius: 16 },
  heading: { fontSize: 20, fontWeight: '700', color: '#162b46' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 58, height: 58, backgroundColor: '#dcecff', borderRadius: 29,
    alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#1769c2', fontSize: 24, fontWeight: '700' },
  details: { flex: 1, gap: 3 },
  identityLabel: { fontSize: 12, color: '#56718c' },
  displayName: { fontSize: 18, fontWeight: '700', color: '#162b46' },
  email: { fontSize: 14, fontWeight: '500', color: '#536b86' },
  hint: { color: '#6b7c8f', fontSize: 12, lineHeight: 17 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: '#f4f8fd', padding: 14, borderRadius: 12, gap: 6 },
  count: { color: '#1769c2', fontWeight: '700', fontSize: 24 },
  statLabel: { color: '#5a6f85', fontSize: 12 },
  signOut: { borderColor: '#d6e0ea', borderWidth: 1, borderRadius: 11, padding: 13,
    alignItems: 'center' },
  signOutText: { color: '#a23838', fontWeight: '600', fontSize: 14 },
});
