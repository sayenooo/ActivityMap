import {NIGHT334} from './activityMapTheme108';
import React,{useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {api} from './api';
import {inviteFriends70} from './inviteFriends70';
import type {FriendEntry} from './friends';
import type {DirectPeer} from './directMessages';

type Props={token:string;onClose:()=>void;onChoose:(peer:DirectPeer)=>void};

/** v70: picker consults only the current JWT's confirmed friend graph. */
export default function ActivityInvitePicker70({token,onClose,onChoose}:Props){
  const [rows,setRows]=useState<FriendEntry[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [query,setQuery]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    setRows([]);setLoading(true);setError('');
    void api<unknown>('/me/friends',token).then(result=>{
      if(!active)return;
      if(!Array.isArray(result))throw new Error('Friends list is unavailable.');
      setRows(inviteFriends70(result,''));
    }).catch(reason=>{
      if(active)setError(reason instanceof Error?reason.message:'Unable to load friends.');
    }).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[token,refresh]);
  const friends=useMemo(()=>inviteFriends70(rows,query),[rows,query]);
  function choose(friend:FriendEntry){
    if(loading||error||!friends.some(row=>row.user_id===friend.user_id))return;
    // Only an accepted friend returned from this authenticated API is eligible.
    onChoose({user_id:friend.user_id,display_name:friend.display_name});
  }
  return <Modal visible animationType="slide" presentationStyle="pageSheet"
    onRequestClose={onClose}>
    <View style={styles.root}>
      <View style={styles.head}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>Invite a friend</Text>
          <Text style={styles.hint}>Pick a confirmed friend. You'll review the message before sending.</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel friend invitation"
          onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>Cancel</Text>
        </Pressable>
      </View>
      <TextInput placeholderTextColor={NIGHT334.muted} accessibilityLabel="Find a friend to invite"
        placeholder="Search your friends…" value={query} maxLength={80}
        autoCorrect={false} autoCapitalize="none"
        onChangeText={setQuery} style={styles.search}/>
      {loading&&<ActivityIndicator color={NIGHT334.accent} size="small"/>}
      {!!error&&<View style={styles.message}>
        <Text style={styles.error}>{error}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Retry loading invitation friends"
          onPress={()=>setRefresh(value=>value+1)} style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>}
      {!loading&&!error&&friends.length===0&&
        <View style={styles.message}>
          <Text style={styles.empty}>{rows.length?
            'No confirmed friends match this search.':'No confirmed friends yet. Meet people in an activity to connect.'}</Text>
        </View>}
      {!loading&&!error&&<ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}>
        {friends.map(friend=><Pressable key={friend.user_id} accessibilityRole="button"
          accessibilityLabel={`Prepare invitation for ${friend.display_name}`}
          onPress={()=>choose(friend)} style={styles.person}>
          <View style={styles.avatar}><Text style={styles.avatarText}>
            {Array.from(friend.display_name)[0]?.toLocaleUpperCase()??'?'}
          </Text></View>
          <View style={styles.friendText}>
            <Text style={styles.name} numberOfLines={1}>{friend.display_name}</Text>
            <Text style={styles.status}>Confirmed friend · opens private chat</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>)}
      </ScrollView>}
      <Text style={styles.footer}>Nothing is sent automatically. Existing private messages and drafts stay yours.</Text>
    </View>
  </Modal>;
}
const baseStyles338=StyleSheet.create({
  root:{flex:1,backgroundColor:'#fff',paddingTop:18,gap:12},
  head:{flexDirection:'row',alignItems:'flex-start',paddingHorizontal:16,gap:10},
  heading:{flex:1,gap:5},
  title:{fontSize:21,color:'#1c3857',fontWeight:'800'},
  hint:{fontSize:12,color:'#617991',lineHeight:18},
  close:{minHeight:44,justifyContent:'center',paddingHorizontal:8},
  closeText:{fontSize:13,fontWeight:'800',color:'#1769c2'},
  search:{marginHorizontal:16,minHeight:48,backgroundColor:'#eef4fa',
    borderRadius:12,paddingHorizontal:14,color:'#203954',fontSize:14},
  message:{paddingHorizontal:18,gap:12},
  error:{color:'#a23838',fontSize:13},
  empty:{color:'#60748d',fontSize:13,lineHeight:20},
  retry:{minHeight:44,alignSelf:'flex-start',justifyContent:'center',
    paddingHorizontal:16,borderRadius:10,backgroundColor:'#e2f0ff'},
  retryText:{color:'#1769c2',fontWeight:'800'},
  list:{paddingHorizontal:16,paddingBottom:20,gap:7},
  person:{flexDirection:'row',alignItems:'center',gap:12,padding:12,
    minHeight:62,borderRadius:13,borderWidth:1,borderColor:'#dce7f3'},
  avatar:{width:37,height:37,borderRadius:19,backgroundColor:'#dfeafb',
    alignItems:'center',justifyContent:'center'},
  avatarText:{color:'#1769c2',fontWeight:'800',fontSize:16},
  friendText:{flex:1,gap:4},
  name:{fontSize:14,color:'#1c3857',fontWeight:'800'},
  status:{fontSize:11,color:'#678099'},
  arrow:{fontSize:23,color:'#1769c2'},
  footer:{paddingHorizontal:17,paddingVertical:14,
    borderTopWidth:1,borderTopColor:'#e7eef6',fontSize:11,color:'#607891'},
});

// v338: match the shared night design for details and invitations.
const styles={...baseStyles338,...StyleSheet.create({
  root:{...baseStyles338.root,backgroundColor:NIGHT334.canvas},
  title:{...baseStyles338.title,color:NIGHT334.text},
  hint:{...baseStyles338.hint,color:NIGHT334.muted},
  closeText:{...baseStyles338.closeText,color:NIGHT334.accent},
  search:{...baseStyles338.search,backgroundColor:NIGHT334.search,color:NIGHT334.muted,borderRadius:19},
  error:{...baseStyles338.error,color:NIGHT334.dangerText},
  empty:{...baseStyles338.empty,color:NIGHT334.muted},
  retry:{...baseStyles338.retry,backgroundColor:NIGHT334.control},
  retryText:{...baseStyles338.retryText,color:NIGHT334.accent},
  person:{...baseStyles338.person,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  avatar:{...baseStyles338.avatar,backgroundColor:NIGHT334.selection},
  avatarText:{...baseStyles338.avatarText,color:NIGHT334.accent},
  name:{...baseStyles338.name,color:NIGHT334.text},
  status:{...baseStyles338.status,color:NIGHT334.muted},
  arrow:{...baseStyles338.arrow,color:NIGHT334.accent},
  footer:{...baseStyles338.footer,color:NIGHT334.muted,borderTopColor:NIGHT334.border},
})};
