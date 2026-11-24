import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Alert,KeyboardAvoidingView,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import type {InboxRow} from './chatInbox';
import type {DirectInboxRow} from './directMessages';
import {validDirectInbox} from './directMessages';
import {filterForwardTargets,forwardContent} from './messageForward';
import {currentForwardSelection232} from './forwardSelection232';
import {forwardGroupWritable233} from './forwardGroupWindow233';
import type {ForwardTarget} from './messageForward';

type Props={
 text:string;groups:InboxRow[];directs:DirectInboxRow[];
 onClose:()=>void;onSend:(target:ForwardTarget,content:string)=>Promise<void>;
};
export default function ForwardMessagePicker({text,groups,directs,onClose,onSend}:Props){
 const [query,setQuery]=useState('');
 const [chosen,setChosen]=useState<ForwardTarget|null>(null);
 const [busy,setBusy]=useState(false);
 const submitting=useRef(false);
 // A Forward modal may stay open across the activity's 20-hour cutoff.
 // Refresh eligibility periodically; recheck against the real clock on Send.
 const [now233,setNow233]=useState(()=>Date.now());
 useEffect(()=>{
   const timer=setInterval(()=>setNow233(Date.now()),15_000);
   return ()=>clearInterval(timer);
 },[]);
 const targets=useMemo(()=>{
   const validGroups:ForwardTarget[]=groups.filter(row=>
     forwardGroupWritable233(row.activity,now233)
   ).map(row=>({kind:'group' as const,id:row.activity.id,title:row.activity.title}));
   const friends:ForwardTarget[]=directs.filter(validDirectInbox).map(row=>({
     kind:'private' as const,id:row.user_id,title:row.display_name,
   }));
   return [...validGroups,...friends];
 },[groups,directs,now233]);
 const shown=useMemo(()=>filterForwardTargets(targets,query),[targets,query]);
 // If membership changes while this modal is open, invalidate the old
 // selection during render rather than relying on an effect after Send.
 const activeChosen232=currentForwardSelection232(chosen,shown);
 async function send(){
   const destination232=activeChosen232;
   if(!destination232||submitting.current)return;
   // The exact closing second can fall between periodic UI refreshes.
   if(destination232.kind==='group'&&!groups.some(row=>
       row.activity.id===destination232.id&&
       forwardGroupWritable233(row.activity,Date.now()))){
     setChosen(null);
     Alert.alert('Group chat unavailable','This group is no longer available for forwarding.');
     return;
   }
   submitting.current=true;setBusy(true);
   try{
     await onSend(destination232,forwardContent(text));
     onClose();
     Alert.alert('Forwarded',`Message sent to ${destination232.title}.`);
   }catch(reason){
     Alert.alert('Could not confirm forwarding',
       (reason instanceof Error?reason.message:'Please check the destination chat.')+
       '\nCheck the destination before trying again to avoid duplicates.');
   }finally{
     submitting.current=false;setBusy(false);
   }
 }
 return <Modal visible animationType="slide" presentationStyle="pageSheet"
     onRequestClose={()=>{if(!busy)onClose();}}>
   <KeyboardAvoidingView style={styles.root} behavior={Platform.OS==='ios'?'padding':undefined}>

     <View style={styles.header}>
       <View style={styles.heading}>
         <Text style={styles.title}>Forward message</Text>
         <Text style={styles.hint}>Select one conversation and confirm Send.</Text>
       </View>
       <Pressable accessibilityRole="button" accessibilityLabel="Cancel forwarding"
         disabled={busy} onPress={onClose} style={styles.close}>
         <Text style={styles.closeText}>Cancel</Text>
       </Pressable>
     </View>
     <View style={styles.preview}>
       <Text style={styles.previewTitle}>Message preview</Text>
       <Text style={styles.previewText} numberOfLines={4}>{text}</Text>
     </View>
     <TextInput accessibilityLabel="Search destinations" placeholder="Search groups or friends"
       value={query} onChangeText={value=>{setQuery(value);setChosen(null);}} autoCorrect={false} autoCapitalize="none"
       editable={!busy} style={styles.search}/>
     <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
       {shown.length===0&&<Text style={styles.empty}>
         {query.trim()?'No matching conversations. Try another search.':
           'No available conversations. Join a group or add a friend.'}
       </Text>}
       {shown.map(row=><Pressable key={row.kind+':'+row.id} accessibilityRole="button"
         accessibilityLabel={`Forward to ${row.kind} ${row.title}`}
         accessibilityState={{selected:activeChosen232?.kind===row.kind&&activeChosen232?.id===row.id}}
         disabled={busy} onPress={()=>setChosen(row)}
         style={[styles.destination,activeChosen232?.kind===row.kind&&activeChosen232?.id===row.id&&styles.selected]}>
         <Text style={styles.destinationIcon}>{row.kind==='group'?'👥':'✉'}</Text>
         <View style={styles.destinationText}>
           <Text numberOfLines={1} style={styles.destinationTitle}>{row.title}</Text>
           <Text style={styles.category}>{row.kind==='group'?'Activity group':'Private friend'}</Text>
         </View>
         {activeChosen232?.kind===row.kind&&activeChosen232?.id===row.id&&<Text style={styles.check}>✓</Text>}
       </Pressable>)}
     </ScrollView>
     <View style={styles.footer}>
       {!!chosen&&!activeChosen232&&<Text style={styles.selection}>
         That conversation is no longer available. Choose another.
       </Text>}
       {!!activeChosen232&&<Text numberOfLines={1} style={styles.selection}>To: {activeChosen232.title}</Text>}
       <Pressable accessibilityRole="button" accessibilityLabel="Confirm forward message"
         disabled={!activeChosen232||busy} onPress={()=>void send()}
         style={[styles.send,(!activeChosen232||busy)&&styles.disabled]}>
         {busy?<ActivityIndicator color="#fff"/>:<Text style={styles.sendText}>Send forwarded message</Text>}
       </Pressable>
     </View>
   </KeyboardAvoidingView>
 </Modal>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#101116',paddingTop:18},
 header:{flexDirection:'row',alignItems:'center',paddingHorizontal:18,marginBottom:12,gap:12},
 heading:{flex:1,gap:4},
 title:{fontWeight:'800',fontSize:22,color:'#F5F5FF'},
 hint:{fontSize:12,color:'#ADB1C4'},
 close:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center',paddingHorizontal:9},
 closeText:{fontSize:14,color:'#C6C8FF',fontWeight:'700'},
 preview:{backgroundColor:'#20232F',marginHorizontal:16,padding:12,borderRadius:14,gap:5},
 previewTitle:{fontSize:12,fontWeight:'800',color:'#BABDFF'},
 previewText:{fontSize:14,color:'#F0F1FA',lineHeight:20},
 search:{margin:16,borderRadius:13,backgroundColor:'#252831',padding:13,
   fontSize:15,color:'#F7F7FF'},
 list:{paddingHorizontal:15,paddingBottom:30,gap:8},
 empty:{color:'#BBC0D2',padding:12,fontSize:14},
 destination:{flexDirection:'row',alignItems:'center',gap:13,borderRadius:13,
   minHeight:60,padding:12,backgroundColor:'#202229',borderWidth:1,borderColor:'#393D4D'},
 selected:{borderColor:'#9294FF',backgroundColor:'#303354'},
 destinationIcon:{fontSize:23},
 destinationText:{flex:1,gap:5},
 destinationTitle:{color:'#F4F5FF',fontSize:15,fontWeight:'700'},
 category:{color:'#BBC0D2',fontSize:12},
 check:{fontSize:22,color:'#C5C7FF',fontWeight:'800'},
 footer:{borderTopWidth:1,borderTopColor:'#393D4D',padding:18,gap:9},
 selection:{color:'#D0D3FF',fontSize:13},
 send:{alignItems:'center',justifyContent:'center',minHeight:48,padding:13,borderRadius:14,backgroundColor:'#7677FF'},
 disabled:{backgroundColor:'#505263'},
 sendText:{color:'#FFFFFF',fontWeight:'800',fontSize:15},
});
