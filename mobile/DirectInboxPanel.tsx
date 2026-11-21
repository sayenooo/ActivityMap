import React, {useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {directUnreadTotal,directUnreadInvitations76,filterDirectInbox} from './directMessages';
import {isInvitationPreview75,INVITATION_PREVIEW_LABEL75} from './invitationInbox75';
import type {DirectInboxRow, DirectPeer} from './directMessages';

type Props = {
  rows: DirectInboxRow[];
  loading: boolean;
  error: string;
  isForeground: boolean;
  onRefresh: () => void;
  onOpen: (peer: DirectPeer) => void;
};

export default function DirectInboxPanel({
  rows, loading, error, isForeground, onRefresh, onOpen,
}: Props) {
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const visible = filterDirectInbox(rows,search,unreadOnly);
  const unreadCount = directUnreadTotal(rows);
  return <View style={styles.panel}>
    <View style={styles.heading}>
      <View style={styles.headingText}>
        <Text accessibilityRole="header" style={styles.title}>Direct messages</Text>
        <Text style={styles.subtitle}>Private conversations with accepted friends</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh direct messages"
        style={styles.refresh} disabled={!isForeground || loading} onPress={onRefresh}>
        <Text style={styles.refreshText}>Refresh</Text>
      </Pressable>
    </View>
    <TextInput style={styles.search} value={search} onChangeText={setSearch}
      autoCapitalize="none" autoCorrect={false}
      accessibilityLabel="Search private conversations" placeholder="Search private chats"/>
    <View style={styles.filters}>
      <Pressable accessibilityRole="button"
        accessibilityState={{selected: !unreadOnly}}
        onPress={() => setUnreadOnly(false)} style={[styles.chip,!unreadOnly&&styles.selectedChip]}>
        <Text style={[styles.chipText,!unreadOnly&&styles.selectedText]}>All</Text>
      </Pressable>
      <Pressable accessibilityRole="button"
        accessibilityState={{selected: unreadOnly}}
        onPress={() => setUnreadOnly(true)} style={[styles.chip,unreadOnly&&styles.selectedChip]}>
        <Text style={[styles.chipText,unreadOnly&&styles.selectedText]}>Unread ({unreadCount})</Text>
      </Pressable>
    </View>
    {!!error && <Text style={styles.error}>{error}</Text>}
    {loading && rows.length===0 && <ActivityIndicator size="small"/>}
    {!loading && visible.length===0 && <Text style={styles.empty}>
      {rows.length === 0 ? 'No private conversations yet. Open a friend\'s profile and tap Message.'
        : 'No matching private conversations. Try clearing search or showing all.'}
    </Text>}
    {visible.map(row=><Pressable key={row.user_id} accessibilityRole="button"
      accessibilityLabel={`Open private chat with ${row.display_name}`}
      style={styles.person} onPress={()=>onOpen({user_id:row.user_id,display_name:row.display_name})}>
      <View style={styles.avatar}><Text style={styles.initial}>
        {row.display_name.charAt(0).toUpperCase()||'•'}</Text></View>
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.name}>{row.display_name}</Text>
        <Text numberOfLines={1} style={[styles.preview,
          (directUnreadInvitations76(row)>0||isInvitationPreview75(row.last_message))&&styles.invitePreview75]}>
          {directUnreadInvitations76(row)>0
            ?`✦ ${directUnreadInvitations76(row)} new invitation${directUnreadInvitations76(row)===1?'':'s'} · Open chat`
            :isInvitationPreview75(row.last_message)?INVITATION_PREVIEW_LABEL75:row.last_message}
        </Text>
      </View>
      {row.unread_count>0&&<View style={styles.count}>
        <Text style={styles.countText}>{row.unread_count>99?'99+':row.unread_count}</Text>
      </View>}
      <Text style={styles.chevron}>›</Text>
    </Pressable>)}
    <Text style={styles.foot}>Search runs on your phone. New messages refresh while ActivityMap is open.</Text>
  </View>;
}
const styles=StyleSheet.create({
  panel:{padding:14,gap:12,borderWidth:1,borderColor:'#dce6f2',borderRadius:16},
  heading:{flexDirection:'row',alignItems:'center',gap:12},
  headingText:{flex:1,gap:4},
  title:{fontWeight:'800',fontSize:19,color:'#1a3554'},
  subtitle:{fontSize:12,color:'#677d94'},
  refresh:{padding:10,backgroundColor:'#eef5fe',borderRadius:9},
  refreshText:{fontSize:12,fontWeight:'700',color:'#1769c2'},
  search:{borderWidth:1,borderColor:'#cedbec',borderRadius:10,
    padding:12,backgroundColor:'#fff',fontSize:14,color:'#1e324a'},
  filters:{flexDirection:'row',gap:8},
  chip:{paddingVertical:8,paddingHorizontal:13,borderRadius:18,backgroundColor:'#f3f6fb'},
  selectedChip:{backgroundColor:'#dcecff'},
  chipText:{fontSize:12,fontWeight:'700',color:'#587089'},
  selectedText:{color:'#1769c2'},
  person:{flexDirection:'row',alignItems:'center',gap:10,padding:10,
    backgroundColor:'#f6f9fd',borderRadius:12},
  avatar:{height:40,width:40,borderRadius:20,backgroundColor:'#e1edfc',
    alignItems:'center',justifyContent:'center'},
  initial:{fontSize:18,fontWeight:'800',color:'#1769c2'},
  info:{flex:1,gap:4},
  name:{fontSize:14,color:'#223a56',fontWeight:'700'},
  preview:{fontSize:12,color:'#66798e'},
  invitePreview75:{color:'#186abb',fontWeight:'800'},
  count:{backgroundColor:'#d63a57',borderRadius:12,paddingVertical:4,paddingHorizontal:8},
  countText:{color:'#fff',fontSize:11,fontWeight:'800'},
  chevron:{fontSize:20,color:'#7a91a8'},
  empty:{fontSize:12,color:'#6e8095',lineHeight:18},
  error:{fontSize:12,color:'#a23838'},
  foot:{fontSize:11,color:'#74869b',lineHeight:17},
});
