import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,KeyboardAvoidingView,Modal,Platform,Pressable,
  ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {api} from './api';
import {isFriendEntry} from './friends';
import {chatAvatarInitial261} from './chatInboxRow261';
import type {FriendEntry} from './friends';
import type {DirectPeer} from './directMessages';

type PickerState291={
  accountId:string;token:string;loaded:boolean;error:string;friends:FriendEntry[];
};
type Props={
  accountId:string;token:string;isForeground:boolean;
  onClose:()=>void;onSelect:(peer:DirectPeer)=>void;
};

/** Only existing accepted, authenticated friend entries may open a new DM.
 * This screen does not create friends, expose arbitrary user search, send
 * anything, or claim that a conversation already exists.
 */
export default function NewMessagePicker291({
  accountId,token,isForeground,onClose,onSelect,
}:Props){
  const [search,setSearch]=useState('');
  const [retry,setRetry]=useState(0);
  const [state,setState]=useState<PickerState291>({
    accountId,token,loaded:false,error:'',friends:[],
  });
  const generation=useRef(0);
  const selected=useRef(false);
  useEffect(()=>{
    const epoch=++generation.current;
    selected.current=false;
    setState({accountId,token,loaded:false,error:'',friends:[]});
    if(!isForeground||!accountId||!token)
      return()=>{generation.current++;};
    void api<unknown>('/me/friends',token).then(result=>{
      if(generation.current!==epoch)return;
      if(!Array.isArray(result)){
        setState({accountId,token,loaded:true,error:'Unable to verify friends.',friends:[]});
        return;
      }
      // The API owns the friendship decision, not stored names or an old DM list.
      const friends=result.filter(isFriendEntry).filter(entry=>
        entry.status==='friends'&&entry.user_id!==accountId);
      setState({accountId,token,loaded:true,error:'',friends});
    }).catch(()=>{
      if(generation.current===epoch)
        setState({accountId,token,loaded:true,error:'Could not load friends. Retry.',friends:[]});
    });
    return()=>{generation.current++;};
  },[accountId,token,isForeground,retry]);

  const authorized=state.accountId===accountId&&state.token===token&&
    state.loaded&&isForeground&&!state.error;
  const query=search.trim().toLocaleLowerCase();
  const matches=useMemo(()=>authorized?state.friends.filter(friend=>
    friend.display_name.toLocaleLowerCase().includes(query)):[],
    [authorized,state.friends,query]);
  function choose(friend:FriendEntry){
    if(!authorized||selected.current||!state.friends.some(row=>
      row.user_id===friend.user_id&&row.status==='friends'&&
      row.display_name===friend.display_name))return;
    selected.current=true;
    onSelect({user_id:friend.user_id,display_name:friend.display_name});
  }

  return <Modal visible transparent animationType="slide" presentationStyle="overFullScreen"
    onRequestClose={onClose} accessibilityLabel="Start a new private conversation">
    <KeyboardAvoidingView style={styles.overlay}
      behavior={Platform.OS==='ios'?'padding':undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close new message picker"
        onPress={onClose} style={styles.backdrop}/>
      <View style={styles.sheet} accessibilityViewIsModal>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>New message</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close new message picker"
            onPress={onClose} style={styles.close}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>Choose an accepted friend to start chatting.</Text>
        <View style={styles.searchWrap}>
          <TextInput value={search} onChangeText={value=>setSearch(value.slice(0,80))}
            accessibilityLabel="Search accepted friends"
            placeholder="Search friends" placeholderTextColor="#93939E"
            autoCorrect={false} autoCapitalize="none" style={styles.search}/>
          {!!search&&<Pressable accessibilityRole="button"
            accessibilityLabel="Clear friend search" style={styles.clear}
            onPress={()=>setSearch('')}>
            <Text style={styles.clearText}>×</Text>
          </Pressable>}
        </View>
        {!authorized&&!state.error&&<ActivityIndicator color="#C5ADFF"/>}
        {state.accountId===accountId&&state.token===token&&!!state.error&&
          <View style={styles.status}>
            <Text accessibilityLiveRegion="polite" style={styles.error}>{state.error}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Retry loading friends"
              style={styles.retry} onPress={()=>setRetry(value=>value+1)}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>}
        {authorized&&<ScrollView style={styles.list} nestedScrollEnabled
          keyboardShouldPersistTaps="handled">
          {matches.length===0&&<Text style={styles.empty}>
            {state.friends.length===0
              ?'No accepted friends yet. Meet people in an activity and connect first.'
              :'No matching friends.'}
          </Text>}
          {matches.slice(0,100).map(friend=>
            <Pressable key={friend.user_id} accessibilityRole="button"
              accessibilityLabel={`Message ${friend.display_name}`}
              onPress={()=>choose(friend)} style={styles.person}>
              <View style={styles.avatar}>
                <Text style={styles.initial}>{chatAvatarInitial261(friend.display_name)}</Text>
              </View>
              <View style={styles.personBody}>
                <Text numberOfLines={1} style={styles.name}>{friend.display_name}</Text>
                <Text style={styles.friendLabel}>Friend</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>)}
          {matches.length>100&&<Text style={styles.empty}>Refine your search to find more friends.</Text>}
        </ScrollView>}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles=StyleSheet.create({
  overlay:{flex:1,justifyContent:'flex-end'},
  backdrop:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(0,0,0,0.58)'},
  sheet:{maxHeight:'80%',minHeight:300,backgroundColor:'#17171E',
    borderTopLeftRadius:26,borderTopRightRadius:26,
    paddingTop:19,paddingHorizontal:18,paddingBottom:30,gap:12},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  title:{fontSize:23,fontWeight:'800',color:'#F9F8FC'},
  close:{width:44,height:44,borderRadius:22,backgroundColor:'#313039',
    justifyContent:'center',alignItems:'center'},
  closeText:{fontSize:27,color:'#F6F4FB'},
  hint:{fontSize:13,color:'#ADAAB7'},
  searchWrap:{flexDirection:'row',alignItems:'center',minHeight:50,
    borderRadius:16,backgroundColor:'#272730',paddingLeft:14},
  search:{flex:1,minHeight:48,color:'#FAFAFC',fontSize:15},
  clear:{width:44,height:44,justifyContent:'center',alignItems:'center'},
  clearText:{fontSize:23,color:'#D5CDE3'},
  list:{flexGrow:0,maxHeight:340},
  status:{paddingVertical:18,gap:12,alignItems:'center'},
  error:{color:'#FFC9C9',fontSize:13},
  retry:{minHeight:44,paddingHorizontal:20,justifyContent:'center',
    backgroundColor:'#4D4172',borderRadius:15},
  retryText:{color:'#FFFFFF',fontSize:13,fontWeight:'700'},
  empty:{color:'#B0AABA',padding:18,fontSize:13,textAlign:'center'},
  person:{flexDirection:'row',alignItems:'center',minHeight:68,
    paddingVertical:8,gap:12},
  avatar:{height:48,width:48,borderRadius:24,backgroundColor:'#463858',
    alignItems:'center',justifyContent:'center'},
  initial:{color:'#F4EBFF',fontSize:19,fontWeight:'800'},
  personBody:{flex:1,gap:3},
  name:{fontSize:15,fontWeight:'700',color:'#F8F7FA'},
  friendLabel:{fontSize:12,color:'#AAA2B6'},
  chevron:{fontSize:25,color:'#B8A7DD'},
});
