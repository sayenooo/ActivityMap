import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {api} from './api';
import {validDirectInbox} from './directMessages';
import type {DirectInboxRow, DirectPeer} from './directMessages';

type Props = {
  token: string;
  userId: string;
  isForeground: boolean;
  onOpen: (peer: DirectPeer) => void;
};

export default function DirectInboxPanel({token,userId,isForeground,onOpen}:Props) {
  const [rows,setRows]=useState<DirectInboxRow[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  const activeRef=useRef(0);
  useEffect(()=>{
    const id=++activeRef.current;
    setRows([]);setLoading(true);setError('');
    if(!isForeground) { setLoading(false); return ()=>{activeRef.current++}; }
    let busy=false;
    const load=async()=>{
      if(busy)return;
      busy=true;
      try{
        const result=await api<unknown>('/me/direct-messages',token);
        if(activeRef.current===id)
          setRows(Array.isArray(result)?result.filter(validDirectInbox):[]);
        if(activeRef.current===id)setError('');
      }catch(e){
        if(activeRef.current===id)
          setError(e instanceof Error?e.message:'Could not load private chats');
      }finally{
        busy=false;
        if(activeRef.current===id)setLoading(false);
      }
    };
    void load();
    const timer=setInterval(()=>{void load()},8000);
    return ()=>{activeRef.current++;clearInterval(timer)};
  },[token,userId,isForeground,refresh]);
  return <View style={styles.panel}>
    <View style={styles.heading}>
      <View style={styles.headingText}>
        <Text style={styles.title}>Direct messages</Text>
        <Text style={styles.subtitle}>Private conversations with accepted friends</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh direct messages"
        style={styles.refresh} onPress={()=>setRefresh(n=>n+1)}>
        <Text style={styles.refreshText}>Refresh</Text>
      </Pressable>
    </View>
    {!!error&&<Text style={styles.error}>{error}</Text>}
    {loading&&<ActivityIndicator size="small"/>}
    {!loading&&rows.length===0&&<Text style={styles.empty}>
      No private conversations yet. Open a friend's profile and tap Message.
    </Text>}
    {rows.map(row=><Pressable key={row.user_id} accessibilityRole="button"
      accessibilityLabel={`Open private chat with ${row.display_name}`}
      style={styles.person} onPress={()=>onOpen({user_id:row.user_id,display_name:row.display_name})}>
      <View style={styles.avatar}><Text style={styles.initial}>
        {row.display_name.charAt(0).toUpperCase()||'•'}</Text></View>
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.name}>{row.display_name}</Text>
        <Text numberOfLines={1} style={styles.preview}>{row.last_message}</Text>
      </View>
      {row.unread_count>0&&<View style={styles.count}>
        <Text style={styles.countText}>{row.unread_count>99?'99+':row.unread_count}</Text>
      </View>}
      <Text style={styles.chevron}>›</Text>
    </Pressable>)}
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
  person:{flexDirection:'row',alignItems:'center',gap:10,padding:10,
    backgroundColor:'#f6f9fd',borderRadius:12},
  avatar:{height:40,width:40,borderRadius:20,backgroundColor:'#e1edfc',
    alignItems:'center',justifyContent:'center'},
  initial:{fontSize:18,fontWeight:'800',color:'#1769c2'},
  info:{flex:1,gap:4},
  name:{fontSize:14,color:'#223a56',fontWeight:'700'},
  preview:{fontSize:12,color:'#66798e'},
  count:{backgroundColor:'#d63a57',borderRadius:12,paddingVertical:4,paddingHorizontal:8},
  countText:{color:'#fff',fontSize:11,fontWeight:'800'},
  chevron:{fontSize:20,color:'#7a91a8'},
  empty:{fontSize:12,color:'#6e8095',lineHeight:18},
  error:{fontSize:12,color:'#a23838'},
});
