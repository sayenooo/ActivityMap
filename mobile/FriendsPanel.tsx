import {NIGHT334} from './activityMapTheme108';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from './api';
import { friendActionLabel, friendGroups, isFriendEntry } from './friends';
import type { FriendAction, FriendEntry, Friendship } from './friends';
import type { DirectPeer } from './directMessages';
import { memberAvatarInitial } from './memberProfile';
import { connectionCounts, filterFriendConnections } from './friendConnections37';
import { friendsHub69 } from './friendsHub69';
import type { ConnectionView } from './friendConnections37';
import { isBlockedMember } from './blocks';
import type { BlockedMember } from './blocks';
import {FriendActionGate317,friendActionAllowed317} from './friendActionGate317';

type Props = { token: string; userId?: string; onMessage: (peer: DirectPeer) => void;
  initialView?: ConnectionView; focusRequestsTick?: number; onChanged?: () => void };

export default function FriendsPanel({ token, userId, onMessage,
  initialView = 'all', focusRequestsTick = 0, onChanged }: Props) {
  const [rows, setRows] = useState<FriendEntry[]>([]);
  const [blocked, setBlocked] = useState<BlockedMember[]>([]);
  const [blockedLoaded, setBlockedLoaded] = useState(false);
  const [friendsLoadFailed, setFriendsLoadFailed] = useState(false);
  const [blockedLoadFailed, setBlockedLoadFailed] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');
  const [connectionView, setConnectionView] = useState<ConnectionView>(initialView);
  // Social Requests v38.0: a deliberate Profile shortcut focuses pending requests.
  useEffect(() => { if (focusRequestsTick > 0) setConnectionView('requests'); }, [focusRequestsTick]);
  const [showBlocked, setShowBlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const generation = useRef(0);
  const [loadedGeneration317,setLoadedGeneration317]=useState(-1);
  const gate317=useRef(new FriendActionGate317());
  const scope317=useRef({token,userId});
  if(scope317.current.token!==token||scope317.current.userId!==userId){
    scope317.current={token,userId};
    generation.current+=1;
    gate317.current.invalidate();
  }
  const renderGeneration317=generation.current;
  const currentList317=loadedGeneration317===renderGeneration317;
  const view317=useRef({rows,blocked,loading,blockedLoaded,friendsLoadFailed,blockedLoadFailed,loadedGeneration317});
  view317.current={rows,blocked,loading,blockedLoaded,friendsLoadFailed,blockedLoadFailed,loadedGeneration317};
  function allowed317(peerId:string,action:FriendAction|'block'|'unblock',ticket:number){
    const view=view317.current;
    return ticket===generation.current&&view.loadedGeneration317===ticket&&peerId!==userId&&friendActionAllowed317(action,
      view.rows.find(row=>row.user_id===peerId)?.status??null,
      view.blocked.some(row=>row.user_id===peerId),
      !view.loading&&!view.friendsLoadFailed,view.blockedLoaded&&!view.blockedLoadFailed);
  }

  useEffect(() => {
    const current = ++generation.current;
    gate317.current.invalidate();setWorkingId(null);setLoadedGeneration317(current);
    setRows([]); setBlocked([]); setBlockedLoaded(false); setLoading(true); setError('');
    setFriendsLoadFailed(false); setBlockedLoadFailed(false);
    void api<unknown>('/me/friends', token).then(result => {
      if (generation.current !== current) return;
      if (!Array.isArray(result)) {
        setFriendsLoadFailed(true);
        setError('Friends list unavailable. Refresh to retry.');
        return;
      }
      setRows(result.filter(isFriendEntry));
    }).catch(reason => {
      if (generation.current === current) {
        setFriendsLoadFailed(true);
        setError(reason instanceof Error ? reason.message : 'Unable to load friends.');
      }
    }).finally(() => {
      if (generation.current === current) setLoading(false);
    });
    void api<unknown>('/me/blocks', token).then(result => {
      if (generation.current !== current) return;
      if (!Array.isArray(result)) {
        setBlockedLoadFailed(true);
        setError(previous => previous || 'Blocked members unavailable. Refresh to retry.');
        return;
      }
      setBlocked(result.filter(isBlockedMember));
    }).catch(() => {
      if (generation.current === current) {
        setBlockedLoadFailed(true);
        setError(previous => previous || 'Unable to load blocked members.');
      }
    }).finally(() => {
      if (generation.current === current) setBlockedLoaded(true);
    });
    return () => { generation.current += 1; gate317.current.invalidate(); };
  }, [token, userId, refresh]);

  async function performAction(peerId: string, action: FriendAction, current=renderGeneration317) {
    if(!allowed317(peerId,action,current))return;
    const ticket=gate317.current.acquire();if(!ticket)return;
    setWorkingId(peerId); setError('');
    try {
      await api<Friendship>('/me/friends/action', token, 'POST', {
        target_id: peerId, action,
      });
      if (current === generation.current&&gate317.current.owns(ticket)) {
        generation.current+=1; // Reject stale alerts and earlier reads before refresh.
        setRows(previous=>previous.filter(row=>row.user_id!==peerId));
        setLoading(true);setBlockedLoaded(false);
        setRefresh(value => value + 1);
        onChanged?.();
      }
    } catch (reason) {
      if (current === generation.current&&gate317.current.owns(ticket)) {
        setError(reason instanceof Error ? reason.message : 'Could not update friendship.');
      }
    } finally {
      if(gate317.current.release(ticket))setWorkingId(null);
    }
  }

  async function performBlock(peerId: string, action: 'block' | 'unblock', current=renderGeneration317) {
    if(!allowed317(peerId,action,current))return;
    const ticket=gate317.current.acquire();if(!ticket)return;
    setWorkingId(peerId); setError('');
    try {
      const saved=await api<{status: 'blocked' | 'none'}>('/me/blocks/action', token, 'POST', {
        target_id: peerId, action,
      });
      if(saved?.status!==(action==='block'?'blocked':'none'))throw Error('Block status was not confirmed. Refresh to retry.');
      if (current === generation.current&&gate317.current.owns(ticket)) {
        generation.current+=1;
        setRows(previous=>previous.filter(row=>row.user_id!==peerId));
        setBlocked(previous=>previous.filter(row=>row.user_id!==peerId));
        setLoading(true);setBlockedLoaded(false);
        setRefresh(value => value + 1);
        onChanged?.();
      }
    } catch (reason) {
      if (current === generation.current&&gate317.current.owns(ticket))
        setError(reason instanceof Error ? reason.message : 'Unable to update block.');
    } finally {
      if(gate317.current.release(ticket))setWorkingId(null);
    }
  }

  function confirmBlock(peerId: string, name: string) {
    if(!allowed317(peerId,'block',renderGeneration317))return;
    Alert.alert('Block this person?',
      `${name} will not be able to send you friend requests or direct messages. Your friendship will end. Existing group chats remain unchanged.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: () => { void performBlock(peerId, 'block',renderGeneration317); } },
    ]);
  }

  function confirmAction(peerId: string, action: FriendAction) {
    if(!allowed317(peerId,action,renderGeneration317))return;
    if (action !== 'remove') { void performAction(peerId, action); return; }
    Alert.alert('Remove friend?', 'You can send another request later.', [
      { text: 'Keep friend', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { void performAction(peerId, 'remove',renderGeneration317); } },
    ]);
  }

  function openMessage317(peerId:string){
    if(gate317.current.busy()||!allowed317(peerId,'remove',renderGeneration317))return;
    const entry=view317.current.rows.find(row=>row.user_id===peerId);
    if(entry)onMessage({user_id:entry.user_id,display_name:entry.display_name});
  }

  // Social Connections v37.0. Only filter verified /me/friends entries.
  // No public name search, profiles lookup or inference from chat members.
  const counts = connectionCounts(rows);
  const highlights69 = friendsHub69(rows);
  const visibleFriends = filterFriendConnections(rows, friendSearch, connectionView);
  const groups = friendGroups(visibleFriends);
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
                onPress={() => openMessage317(entry.user_id)}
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
        disabled={loading||!!workingId} style={styles.refresh}
        onPress={() => {if(!gate317.current.busy()&&renderGeneration317===generation.current){generation.current+=1;setLoading(true);setBlockedLoaded(false);setRefresh(value => value + 1);}}}>
        <Text style={styles.refreshText}>Refresh</Text>
      </Pressable>
    </View>
    {loading && <ActivityIndicator color={NIGHT334.accent} size="small" />}
    {!!error && <Text style={styles.error}>{error}</Text>}
    {currentList317&&!loading && !friendsLoadFailed && <>
      <View style={styles.connectionMetrics}>
        <View style={styles.connectionMetric}>
          <Text style={styles.connectionNumber}>{counts.friends}</Text>
          <Text style={styles.connectionMetricLabel}>Friends</Text>
        </View>
        <View style={styles.connectionMetric}>
          <Text style={styles.connectionNumber}>{counts.incoming}</Text>
          <Text style={styles.connectionMetricLabel}>Incoming</Text>
        </View>
        <View style={styles.connectionMetric}>
          <Text style={styles.connectionNumber}>{counts.outgoing}</Text>
          <Text style={styles.connectionMetricLabel}>Sent</Text>
        </View>
      </View>
      {connectionView === 'all' && !friendSearch.trim() &&
        (highlights69.incomingTotal > 0 || highlights69.friendsTotal > 0) &&
        <View style={styles.quickHub69}>
          <View style={styles.quickHubHeader69}>
            <Text style={styles.quickHubHeading69}>Quick connections</Text>
            <Text style={styles.quickHubHint69}>
              Requests to review and friends to message
            </Text>
          </View>
          {highlights69.incomingTotal > 0 && <View style={styles.quickHubSection69}>
            <View style={styles.quickHubSectionHeader69}>
              <Text style={styles.quickHubSectionTitle69}>Requests waiting for you</Text>
              <Text style={styles.quickHubCount69}>{highlights69.incomingTotal} incoming</Text>
            </View>
            {highlights69.incoming.map(entry => <View key={entry.user_id}
              style={styles.quickHubPerson69}>
              <View style={styles.quickHubIdentity69}>
                <View style={styles.quickHubAvatar69}>
                  <Text style={styles.quickHubAvatarText69}>
                    {memberAvatarInitial(entry.display_name)}
                  </Text>
                </View>
                <View style={styles.quickHubPersonCopy69}>
                  <Text numberOfLines={1} style={styles.quickHubName69}>{entry.display_name}</Text>
                  <Text style={styles.quickHubSub69}>Sent you a friend request</Text>
                </View>
              </View>
              <View style={styles.quickHubActions69}>
                <Pressable accessibilityRole="button"
                  accessibilityLabel={`Accept request from ${entry.display_name}`}
                  disabled={!!workingId}
                  onPress={() => confirmAction(entry.user_id,'accept')}
                  style={[styles.quickHubAction69,styles.quickHubPrimary69,
                    !!workingId&&styles.disabled]}>
                  <Text style={styles.quickHubPrimaryText69}>Accept</Text>
                </Pressable>
                <Pressable accessibilityRole="button"
                  accessibilityLabel={`Decline request from ${entry.display_name}`}
                  disabled={!!workingId}
                  onPress={() => confirmAction(entry.user_id,'decline')}
                  style={[styles.quickHubAction69,!!workingId&&styles.disabled]}>
                  <Text style={styles.quickHubActionText69}>Decline</Text>
                </Pressable>
              </View>
            </View>)}
            {highlights69.incomingTotal > highlights69.incoming.length &&
              <Pressable accessibilityRole="button"
                accessibilityLabel="Review all friend requests"
                onPress={()=>setConnectionView('requests')}
                style={styles.quickHubMore69}>
                <Text style={styles.quickHubMoreText69}>
                  Review all {highlights69.incomingTotal} requests ›
                </Text>
              </Pressable>}
          </View>}
          {highlights69.friendsTotal > 0 && <View style={styles.quickHubSection69}>
            <View style={styles.quickHubSectionHeader69}>
              <Text style={styles.quickHubSectionTitle69}>Quick message</Text>
              <Text style={styles.quickHubCount69}>{highlights69.friendsTotal} friends</Text>
            </View>
            {highlights69.quickChats.map(entry => <View key={entry.user_id}
              style={styles.quickHubChatRow69}>
              <View style={styles.quickHubAvatar69}>
                <Text style={styles.quickHubAvatarText69}>
                  {memberAvatarInitial(entry.display_name)}
                </Text>
              </View>
              <Text numberOfLines={1} style={[styles.quickHubName69,styles.quickHubChatName69]}>
                {entry.display_name}
              </Text>
              <Pressable accessibilityRole="button"
                accessibilityLabel={`Message ${entry.display_name} from quick connections`}
                disabled={!!workingId}
                onPress={()=>openMessage317(entry.user_id)}
                style={[styles.quickHubAction69,styles.quickHubPrimary69,
                  !!workingId&&styles.disabled]}>
                <Text style={styles.quickHubPrimaryText69}>Message</Text>
              </Pressable>
            </View>)}
            {highlights69.friendsTotal > highlights69.quickChats.length &&
              <Pressable accessibilityRole="button"
                accessibilityLabel="View all friends"
                onPress={()=>setConnectionView('friends')}
                style={styles.quickHubMore69}>
                <Text style={styles.quickHubMoreText69}>
                  View all {highlights69.friendsTotal} friends ›
                </Text>
              </Pressable>}
          </View>}
        </View>}
      <View style={styles.connectionTabs}>
        {([['all', 'All'], ['requests', 'Requests'], ['friends', 'Friends']] as const).map(([view, label]) =>
          <Pressable key={view} accessibilityRole="button"
            accessibilityLabel={`Show ${label.toLowerCase()} connections`}
            accessibilityState={{ selected: connectionView === view }}
            onPress={() => setConnectionView(view)}
            style={[styles.connectionTab, connectionView === view && styles.connectionTabActive]}>
            <Text style={[styles.connectionTabText, connectionView === view && styles.connectionTabTextActive]}>
              {label}{view === 'requests' && counts.incoming ? ` · ${counts.incoming} new` : ''}
            </Text>
          </Pressable>)}
      </View>
      <View style={styles.friendSearchRow}>
        <TextInput accessibilityLabel="Search my friends and requests"
          placeholder="Search friends and requests by name"
          style={styles.friendSearchInput} autoCorrect={false}
          value={friendSearch} maxLength={80} onChangeText={setFriendSearch} placeholderTextColor={NIGHT334.muted} />
        {!!friendSearch && <Pressable accessibilityRole="button"
          accessibilityLabel="Clear friends search" style={styles.friendSearchClear}
          onPress={() => setFriendSearch('')}>
          <Text style={styles.friendSearchClearText}>✕</Text>
        </Pressable>}
      </View>
      <Text style={styles.connectionStatus}>
        Showing {visibleFriends.length} of {rows.length} confirmed friends and request records
      </Text>
      {visibleFriends.length === 0 && rows.length > 0 &&
        <Text style={styles.empty}>No matching connections. Try another name or tab.</Text>}
      {connectionView !== 'friends' && renderGroup('Incoming requests', groups.incoming)}
      {connectionView !== 'requests' && renderGroup('Friends', groups.friends)}
      {connectionView !== 'friends' && renderGroup('Sent requests', groups.outgoing)}
    </>}
    <View style={styles.group}>
      <Pressable accessibilityRole="button" accessibilityLabel="Toggle blocked users"
        accessibilityState={{ expanded: showBlocked }} style={styles.blockedToggle}
        onPress={() => setShowBlocked(open => !open)}>
        <Text style={styles.groupTitle}>Blocked users {!currentList317?'(loading)':blockedLoadFailed ? '(unavailable)' : blockedLoaded ? `(${blocked.length})` : '(loading)'}</Text>
        <Text style={styles.toggleArrow}>{showBlocked ? '⌃' : '⌄'}</Text>
      </Pressable>
      {showBlocked && (!currentList317||!blockedLoaded) && <ActivityIndicator color={NIGHT334.accent} size="small" />}
      {showBlocked && currentList317&&blockedLoadFailed && <Text style={styles.empty}>Blocked members unavailable. Refresh to retry.</Text>}
      {showBlocked && currentList317&&blockedLoaded && !blockedLoadFailed && (blocked.length === 0
        ? <Text style={styles.empty}>No blocked users.</Text>
        : blocked.map(member => <View key={member.user_id} style={styles.person}>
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
        </View>))}
    </View>
    <Text style={styles.foot}>To add someone, open their profile from a shared activity group chat. Search stays within your existing connections.</Text>
  </View>;
}

const baseStyles337=StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#dbe6f2', borderRadius: 16, padding: 15, gap: 14 },
  header: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  heading: { flex: 1, gap: 6 }, title: { color: '#1c304b', fontSize: 17, fontWeight: '800' },
  hint: { color: '#647b93', fontSize: 12, lineHeight: 18 },
  refresh: { paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#eaf3ff', borderRadius: 10 },
  refreshText: { color: '#1769c2', fontSize: 12, fontWeight: '700' },
  connectionMetrics: { flexDirection: 'row', gap: 7 },
  connectionMetric: { flex: 1, minWidth: 0, borderRadius: 11, backgroundColor: '#edf5ff',
    paddingVertical: 11, alignItems: 'center', gap: 4 },
  connectionNumber: { color: '#1769c2', fontSize: 21, fontWeight: '800' },
  connectionMetricLabel: { color: '#55708c', fontSize: 11, fontWeight: '700' },
  quickHub69:{gap:11,borderRadius:14,padding:13,backgroundColor:'#f3f8ff',
    borderWidth:1,borderColor:'#d8e9fc'},
  quickHubHeader69:{gap:3},
  quickHubHeading69:{fontSize:16,fontWeight:'800',color:'#174573'},
  quickHubHint69:{fontSize:11,color:'#55728f'},
  quickHubSection69:{gap:8},
  quickHubSectionHeader69:{flexDirection:'row',flexWrap:'wrap',
    justifyContent:'space-between',gap:5,alignItems:'center'},
  quickHubSectionTitle69:{fontSize:13,fontWeight:'800',color:'#1c3856'},
  quickHubCount69:{fontSize:11,color:'#536e8b'},
  quickHubPerson69:{gap:8,backgroundColor:'#fff',padding:10,borderRadius:12},
  quickHubIdentity69:{flexDirection:'row',gap:9,alignItems:'center'},
  quickHubAvatar69:{width:35,height:35,borderRadius:18,backgroundColor:'#dfeafb',
    justifyContent:'center',alignItems:'center'},
  quickHubAvatarText69:{color:'#1769c2',fontSize:15,fontWeight:'800'},
  quickHubPersonCopy69:{flex:1,gap:2},
  quickHubName69:{fontSize:13,fontWeight:'800',color:'#213c5a'},
  quickHubSub69:{fontSize:11,color:'#607993'},
  quickHubActions69:{flexDirection:'row',gap:8,flexWrap:'wrap'},
  quickHubAction69:{minHeight:44,paddingHorizontal:14,borderRadius:10,
    backgroundColor:'#e5edf7',justifyContent:'center',alignItems:'center'},
  quickHubPrimary69:{backgroundColor:'#1769c2'},
  quickHubPrimaryText69:{fontSize:12,fontWeight:'800',color:'#fff'},
  quickHubActionText69:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  quickHubMore69:{minHeight:44,justifyContent:'center',alignSelf:'flex-start'},
  quickHubMoreText69:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  quickHubChatRow69:{flexDirection:'row',alignItems:'center',gap:9,
    backgroundColor:'#fff',padding:8,borderRadius:11},
  quickHubChatName69:{flex:1,minWidth:0},
  connectionTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  connectionTab: { minHeight: 43, paddingHorizontal: 11, borderRadius: 10,
    justifyContent: 'center', backgroundColor: '#eef3fa' },
  connectionTabActive: { backgroundColor: '#dceeff', borderWidth: 1, borderColor: '#a9cceb' },
  connectionTabText: { color: '#5b708a', fontSize: 12, fontWeight: '700' },
  connectionTabTextActive: { color: '#1769c2', fontWeight: '800' },
  friendSearchRow: { flexDirection: 'row', borderWidth: 1, borderColor: '#dce7f4',
    backgroundColor: '#f4f8fd', minHeight: 46, borderRadius: 11, alignItems: 'center',
    paddingHorizontal: 11 },
  friendSearchInput: { flex: 1, fontSize: 13, color: '#243953', paddingVertical: 10 },
  friendSearchClear: { paddingHorizontal: 8, minHeight: 40, justifyContent: 'center' },
  friendSearchClearText: { color: '#56718c', fontSize: 16 },
  connectionStatus: { color: '#61778f', fontSize: 11 },
  blockedToggle: { flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', borderRadius: 11, backgroundColor: '#f3f6fa',
    paddingVertical: 13, paddingHorizontal: 12 },
  toggleArrow: { color: '#1769c2', fontSize: 18, fontWeight: '800' },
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

// v337: shared night presentation, no account or friendship behavior changes.
const styles={...baseStyles337,...StyleSheet.create({
  card:{...baseStyles337.card,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:18},
  title:{...baseStyles337.title,color:NIGHT334.text},
  hint:{...baseStyles337.hint,color:NIGHT334.muted},
  refresh:{...baseStyles337.refresh,backgroundColor:NIGHT334.control,minHeight:44,justifyContent:'center'},
  refreshText:{...baseStyles337.refreshText,color:NIGHT334.accent},
  connectionMetric:{...baseStyles337.connectionMetric,backgroundColor:NIGHT334.control},
  connectionNumber:{...baseStyles337.connectionNumber,color:NIGHT334.accent},
  connectionMetricLabel:{...baseStyles337.connectionMetricLabel,color:NIGHT334.muted},
  quickHub69:{...baseStyles337.quickHub69,backgroundColor:NIGHT334.canvas,borderColor:NIGHT334.border,borderRadius:16},
  quickHubHeading69:{...baseStyles337.quickHubHeading69,color:NIGHT334.text},
  quickHubHint69:{...baseStyles337.quickHubHint69,color:NIGHT334.muted},
  quickHubSectionTitle69:{...baseStyles337.quickHubSectionTitle69,color:NIGHT334.text},
  quickHubCount69:{...baseStyles337.quickHubCount69,color:NIGHT334.muted},
  quickHubPerson69:{...baseStyles337.quickHubPerson69,backgroundColor:NIGHT334.surface},
  quickHubAvatar69:{...baseStyles337.quickHubAvatar69,backgroundColor:NIGHT334.selection},
  quickHubAvatarText69:{...baseStyles337.quickHubAvatarText69,color:NIGHT334.accent},
  quickHubName69:{...baseStyles337.quickHubName69,color:NIGHT334.text},
  quickHubSub69:{...baseStyles337.quickHubSub69,color:NIGHT334.muted},
  quickHubAction69:{...baseStyles337.quickHubAction69,backgroundColor:NIGHT334.control},
  quickHubPrimary69:{...baseStyles337.quickHubPrimary69,backgroundColor:NIGHT334.accent},
  quickHubPrimaryText69:{...baseStyles337.quickHubPrimaryText69,color:NIGHT334.onAccent},
  quickHubActionText69:{...baseStyles337.quickHubActionText69,color:NIGHT334.accent},
  quickHubMoreText69:{...baseStyles337.quickHubMoreText69,color:NIGHT334.accent},
  quickHubChatRow69:{...baseStyles337.quickHubChatRow69,backgroundColor:NIGHT334.surface},
  connectionTab:{...baseStyles337.connectionTab,backgroundColor:NIGHT334.control,borderRadius:99},
  connectionTabActive:{...baseStyles337.connectionTabActive,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  connectionTabText:{...baseStyles337.connectionTabText,color:NIGHT334.muted},
  connectionTabTextActive:{...baseStyles337.connectionTabTextActive,color:NIGHT334.onAccent},
  friendSearchRow:{...baseStyles337.friendSearchRow,borderColor:NIGHT334.border,backgroundColor:NIGHT334.search,borderRadius:19},
  friendSearchInput:{...baseStyles337.friendSearchInput,color:NIGHT334.text},
  friendSearchClearText:{...baseStyles337.friendSearchClearText,color:NIGHT334.accent},
  connectionStatus:{...baseStyles337.connectionStatus,color:NIGHT334.muted},
  blockedToggle:{...baseStyles337.blockedToggle,backgroundColor:NIGHT334.control},
  toggleArrow:{...baseStyles337.toggleArrow,color:NIGHT334.accent},
  groupTitle:{...baseStyles337.groupTitle,color:NIGHT334.text},
  empty:{...baseStyles337.empty,color:NIGHT334.muted},
  person:{...baseStyles337.person,borderBottomColor:NIGHT334.border},
  avatar:{...baseStyles337.avatar,backgroundColor:NIGHT334.selection},
  avatarText:{...baseStyles337.avatarText,color:NIGHT334.accent},
  personName:{...baseStyles337.personName,color:NIGHT334.text},
  personStatus:{...baseStyles337.personStatus,color:NIGHT334.muted},
  action:{...baseStyles337.action,backgroundColor:NIGHT334.control,minHeight:44,justifyContent:'center'},
  actionText:{...baseStyles337.actionText,color:NIGHT334.accent},
  primary:{...baseStyles337.primary,backgroundColor:NIGHT334.accent},
  primaryText:{...baseStyles337.primaryText,color:NIGHT334.onAccent},
  error:{...baseStyles337.error,color:NIGHT334.dangerText},
  dangerText:{...baseStyles337.dangerText,color:NIGHT334.dangerText},
  foot:{...baseStyles337.foot,color:NIGHT334.muted},
})};
