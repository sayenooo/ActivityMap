import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from './api';
import { friendActionLabel, friendGroups, isFriendEntry } from './friends';
import type { FriendAction, FriendEntry, Friendship } from './friends';
import type { DirectPeer } from './directMessages';
import { memberAvatarInitial } from './memberProfile';
import { isBlockedMember } from './blocks';
import type { BlockedMember } from './blocks';

type Props = { token: string; userId?: string; onMessage: (peer: DirectPeer) => void };

export default function FriendsPanel({ token, userId, onMessage }: Props) {
  const [rows, setRows] = useState<FriendEntry[]>([]);
  const [blocked, setBlocked] = useState<BlockedMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const current = ++generation.current;
    setRows([]); setBlocked([]); setLoading(true); setError('');
    void api<unknown>('/me/friends', token).then(result => {
      if (generation.current !== current) return;
      setRows(Array.isArray(result) ? result.filter(isFriendEntry) : []);
    }).catch(reason => {
      if (generation.current === current) {
        setError(reason instanceof Error ? reason.message : 'Unable to load friends.');
      }
    }).finally(() => {
      if (generation.current === current) setLoading(false);
    });
    void api<unknown>('/me/blocks', token).then(result => {
      if (generation.current !== current) return;
      setBlocked(Array.isArray(result) ? result.filter(isBlockedMember) : []);
    }).catch(() => {
      if (generation.current === current) {
        setError(previous => previous || 'Unable to load blocked members.');
      }
    });
    return () => { generation.current += 1; };
  }, [token, userId, refresh]);

  async function performAction(peerId: string, action: FriendAction) {
    if (workingId) return;
    setWorkingId(peerId); setError('');
    const current = generation.current;
    try {
      await api<Friendship>('/me/friends/action', token, 'POST', {
        target_id: peerId, action,
      });
      if (current === generation.current) setRefresh(value => value + 1);
    } catch (reason) {
      if (current === generation.current) {
        setError(reason instanceof Error ? reason.message : 'Could not update friendship.');
      }
    } finally {
      if (current === generation.current) setWorkingId(null);
    }
  }

  async function performBlock(peerId: string, action: 'block' | 'unblock') {
    if (workingId) return;
    setWorkingId(peerId); setError('');
    const current = generation.current;
    try {
      await api<{status: 'blocked' | 'none'}>('/me/blocks/action', token, 'POST', {
        target_id: peerId, action,
      });
      if (current === generation.current) setRefresh(value => value + 1);
    } catch (reason) {
      if (current === generation.current)
        setError(reason instanceof Error ? reason.message : 'Unable to update block.');
    } finally {
      if (current === generation.current) setWorkingId(null);
    }
  }

  function confirmBlock(peerId: string, name: string) {
    Alert.alert('Block this person?',
      `${name} will not be able to send you friend requests or direct messages. Your friendship will end. Existing group chats remain unchanged.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: () => { void performBlock(peerId, 'block'); } },
    ]);
  }

  function confirmAction(peerId: string, action: FriendAction) {
    if (action !== 'remove') { void performAction(peerId, action); return; }
    Alert.alert('Remove friend?', 'You can send another request later.', [
      { text: 'Keep friend', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { void performAction(peerId, 'remove'); } },
    ]);
  }

  const groups = friendGroups(rows);
  function renderGroup(title: string, entries: FriendEntry[]) {
    return <View style={styles.group}>
      <Text style={styles.groupTitle}>{title} ({entries.length})</Text>
      {entries.length === 0 ? <Text style={styles.empty}>Nothing here yet.</Text> :
        entries.map(entry => {
          const actions: FriendAction[] = entry.status === 'incoming' ? ['accept','decline']
            : entry.status === 'outgoing' ? ['cancel'] : ['remove'];
          return <View key={entry.user_id} style={styles.person}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{memberAvatarInitial(entry.display_name)}</Text>
            </View>
            <View style={styles.nameGroup}>
              <Text style={styles.personName} numberOfLines={2}>{entry.display_name || 'ActivityMap member'}</Text>
              <Text style={styles.personStatus}>{entry.status === 'friends' ? 'Friend'
                : entry.status === 'incoming' ? 'Wants to connect' : 'Waiting for response'}</Text>
            </View>
            <View style={styles.actions}>
              {entry.status === 'friends' && <Pressable accessibilityRole="button"
                accessibilityLabel={`Message ${entry.display_name}`}
                disabled={!!workingId}
                onPress={() => onMessage({user_id:entry.user_id,display_name:entry.display_name})}
                style={[styles.action,styles.primary,!!workingId&&styles.disabled]}>
                <Text style={styles.primaryText}>Message</Text>
              </Pressable>}
              <Pressable accessibilityRole="button"
                accessibilityLabel={`Block ${entry.display_name}`}
                disabled={!!workingId}
                onPress={() => confirmBlock(entry.user_id, entry.display_name)}
                style={[styles.action,!!workingId && styles.disabled]}>
                <Text style={styles.dangerText}>Block</Text>
              </Pressable>
              {actions.map(action => <Pressable key={action} accessibilityRole="button"
                accessibilityLabel={`${friendActionLabel(action)}: ${entry.display_name}`}
                disabled={!!workingId} onPress={() => confirmAction(entry.user_id, action)}
                style={[styles.action, action === 'accept' && styles.primary,
                  !!workingId && styles.disabled]}>
                <Text style={[styles.actionText, action === 'accept' && styles.primaryText]}>
                  {friendActionLabel(action)}
                </Text>
              </Pressable>)}
            </View>
          </View>;
        })}
    </View>;
  }

  return <View style={styles.card}>
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>Friends & requests</Text>
        <Text style={styles.hint}>Connect with people you meet in activities. Requests require approval.</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh friends and requests"
        disabled={loading} style={styles.refresh}
        onPress={() => setRefresh(value => value + 1)}>
        <Text style={styles.refreshText}>Refresh</Text>
      </Pressable>
    </View>
    {loading && <ActivityIndicator size="small" />}
    {!!error && <Text style={styles.error}>{error}</Text>}
    {!loading && <>
      {renderGroup('Incoming requests', groups.incoming)}
      {renderGroup('Friends', groups.friends)}
      {renderGroup('Sent requests', groups.outgoing)}
    </>}
    <View style={styles.group}>
      <Text style={styles.groupTitle}>Blocked users ({blocked.length})</Text>
      {blocked.length === 0 ? <Text style={styles.empty}>No blocked users.</Text> :
        blocked.map(member => <View key={member.user_id} style={styles.person}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{memberAvatarInitial(member.display_name)}</Text>
          </View>
          <View style={styles.nameGroup}>
            <Text numberOfLines={2} style={styles.personName}>{member.display_name}</Text>
            <Text style={styles.personStatus}>Friend requests and direct messages disabled</Text>
          </View>
          <Pressable accessibilityRole="button"
            accessibilityLabel={`Unblock ${member.display_name}`}
            disabled={!!workingId}
            style={[styles.action,!!workingId && styles.disabled]}
            onPress={() => { void performBlock(member.user_id,'unblock'); }}>
            <Text style={styles.actionText}>Unblock</Text>
          </Pressable>
        </View>)}
    </View>
    <Text style={styles.foot}>To add someone, open their profile from a shared activity group chat.</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#dbe6f2', borderRadius: 16, padding: 15, gap: 14 },
  header: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  heading: { flex: 1, gap: 6 }, title: { color: '#1c304b', fontSize: 17, fontWeight: '800' },
  hint: { color: '#647b93', fontSize: 12, lineHeight: 18 },
  refresh: { paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#eaf3ff', borderRadius: 10 },
  refreshText: { color: '#1769c2', fontSize: 12, fontWeight: '700' },
  group: { gap: 9 },
  groupTitle: { color: '#263c54', fontWeight: '800', fontSize: 14 },
  empty: { fontSize: 12, color: '#8b98a7' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 9,
    borderBottomWidth: 1, borderBottomColor: '#eaf0f7' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1769c2',
    alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  nameGroup: { flex: 1, gap: 3 },
  personName: { color: '#1f3855', fontWeight: '700', fontSize: 13 },
  personStatus: { color: '#72859a', fontSize: 11 },
  actions: { alignItems: 'flex-end', gap: 5 },
  action: { borderRadius: 8, backgroundColor: '#edf3fb', paddingHorizontal: 10, paddingVertical: 7 },
  actionText: { color: '#1769c2', fontSize: 11, fontWeight: '700' },
  primary: { backgroundColor: '#1769c2' }, primaryText: { color: '#fff' },
  disabled: { opacity: 0.5 },
  error: { color: '#a23838', fontSize: 12 },
  dangerText: { color: '#b53b4e', fontSize: 11, fontWeight: '700' },
  foot: { color: '#74869b', fontSize: 11, lineHeight: 16 },
});
