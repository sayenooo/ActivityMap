import React,{useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Alert,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {api} from './api';
import {filterSavedMessages,validSavedMessage} from './savedMessages';
import type {SavedMessage} from './savedMessages';
type Props={token:string;accountId:string;onClose:()=>void};

/** A private cloud-backed inbox for explicitly saved text.
 * The source can close, be edited or be deleted without modifying a snapshot.
 */
export default function SavedMessagesPanel({token,accountId,onClose}:Props){
 const [items,setItems]=useState<SavedMessage[]>([]);
 const [search,setSearch]=useState('');
 const [loading,setLoading]=useState(true);
 const [busyId,setBusyId]=useState<string|null>(null);
 const [error,setError]=useState('');
 const [refresh,setRefresh]=useState(0);
 useEffect(()=>{
   let active=true;
   setLoading(true);setError('');setItems([]);setSearch('');
   void api<unknown>('/me/saved-messages',token).then(rows=>{
     if(!active)return;
     if(!Array.isArray(rows))throw Error('Saved messages response was invalid.');
     setItems(rows.filter(validSavedMessage));
   }).catch(reason=>{
     if(active)setError(reason instanceof Error?reason.message:'Could not load saved messages.');
   }).finally(()=>{if(active)setLoading(false);});
   return()=>{active=false;};
 },[token,accountId,refresh]);
 const visible=useMemo(()=>filterSavedMessages(items,search),[items,search]);
 async function remove(item:SavedMessage){
   if(busyId)return;
   setBusyId(item.id);
   try{
     const result=await api<{removed:boolean}>(
       `/me/saved-messages/${encodeURIComponent(item.id)}`,token,'DELETE');
     if(!result?.removed)throw Error('This saved message could not be removed.');
     setItems(old=>old.filter(row=>row.id!==item.id));setError('');
   }catch(reason){
     Alert.alert('Remove saved message',
       reason instanceof Error?reason.message:'Unable to remove.');
   }finally{setBusyId(null);}
 }
 function confirmRemove(item:SavedMessage){
   Alert.alert('Remove from Saved?','The original message will not be deleted.',[
     {text:'Cancel',style:'cancel'},
     {text:'Remove',style:'destructive',onPress:()=>void remove(item)},
   ]);
 }
 async function copy(item:SavedMessage){
   try{await Clipboard.setStringAsync(item.body,{android:{isSensitive:true}});}
   catch{Alert.alert('Copy','Unable to copy text.');}
 }
 return <Modal visible animationType="slide" presentationStyle="pageSheet"
   onRequestClose={onClose}>
   <View style={styles.root}>
     <View style={styles.header}>
       <View style={styles.heading}>
         <Text style={styles.title}>Saved Messages</Text>
         <Text style={styles.caption}>Private to your account · {items.length} saved</Text>
       </View>
       <Pressable accessibilityRole="button" accessibilityLabel="Close saved messages"
         onPress={onClose} style={styles.close}><Text style={styles.closeText}>Done</Text></Pressable>
     </View>
     <View style={styles.searchBox}>
       <TextInput accessibilityLabel="Search saved messages" placeholder="Search saved text or conversations"
         autoCapitalize="none" autoCorrect={false} style={styles.search}
         value={search} onChangeText={setSearch}/>
       <Pressable accessibilityRole="button" accessibilityLabel="Refresh saved messages"
         onPress={()=>setRefresh(value=>value+1)}><Text style={styles.refresh}>↻</Text></Pressable>
     </View>
     {!!error&&<Text style={styles.error}>{error}</Text>}
     {loading&&<ActivityIndicator size="small"/>}
     {!loading&&visible.length===0&&<View style={styles.empty}>
       <Text style={styles.emptyTitle}>{items.length===0?'No saved messages yet':'No matching saved messages'}</Text>
       <Text style={styles.emptyHint}>Long-press any text message in a group or private chat, then tap Save message.</Text>
     </View>}
     <ScrollView style={styles.list} keyboardShouldPersistTaps="handled"
       contentContainerStyle={styles.listContent}>
       {visible.map(item=><View key={item.id} style={styles.card}>
         <View style={styles.meta}>
           <Text style={styles.source} numberOfLines={1}>
             {item.source_kind==='group'?'👥':'✉️'} {item.source_label}
           </Text>
           <Text style={styles.date}>{new Date(item.saved_at).toLocaleDateString()}</Text>
         </View>
         <Text style={styles.body} selectable>{item.body}</Text>
         <View style={styles.actions}>
           <Pressable accessibilityRole="button" accessibilityLabel="Copy saved text"
             onPress={()=>void copy(item)} style={styles.action}>
             <Text style={styles.actionText}>Copy</Text>
           </Pressable>
           <Pressable accessibilityRole="button" accessibilityLabel="Remove saved message"
             disabled={busyId===item.id} onPress={()=>confirmRemove(item)} style={styles.action}>
             <Text style={[styles.actionText,styles.removeText]}>{busyId===item.id?'Removing…':'Remove'}</Text>
           </Pressable>
         </View>
       </View>)}
     </ScrollView>
   </View>
 </Modal>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#f7f9fc',paddingTop:16},
 header:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:16,paddingBottom:12},
 heading:{flex:1,gap:5},
 title:{fontSize:23,fontWeight:'800',color:'#1b3856'},
 caption:{fontSize:12,color:'#76889c'},
 close:{paddingVertical:9,paddingHorizontal:12},
 closeText:{color:'#2077cc',fontWeight:'800'},
 searchBox:{flexDirection:'row',marginHorizontal:15,backgroundColor:'#eaf1f9',
  borderRadius:12,alignItems:'center',paddingHorizontal:12},
 search:{flex:1,paddingVertical:12,color:'#1e3854',fontSize:14},
 refresh:{fontSize:22,color:'#2275c4',paddingHorizontal:8},
 error:{fontSize:12,color:'#b43f3f',paddingHorizontal:15,paddingVertical:9},
 empty:{marginTop:30,padding:25,gap:10,alignItems:'center'},
 emptyTitle:{fontSize:16,color:'#203e5c',fontWeight:'800'},
 emptyHint:{fontSize:13,color:'#70849a',textAlign:'center',lineHeight:20},
 list:{flex:1},
 listContent:{padding:14,gap:10,paddingBottom:45},
 card:{backgroundColor:'#fff',borderRadius:14,padding:13,borderWidth:1,borderColor:'#e0e8f2',gap:11},
 meta:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
 source:{fontSize:12,fontWeight:'800',color:'#337bb7',flex:1},
 date:{fontSize:11,color:'#8494a5'},
 body:{fontSize:15,color:'#20364d',lineHeight:22},
 actions:{flexDirection:'row',justifyContent:'flex-end',gap:15},
 action:{paddingVertical:6,paddingHorizontal:10},
 actionText:{fontSize:13,color:'#1774c6',fontWeight:'800'},
 removeText:{color:'#b24848'},
});
