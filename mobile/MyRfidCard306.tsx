import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,StyleSheet,Text,View} from 'react-native';
import {api} from './api';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import {cardStatus306} from './attendanceUi306';
import {displayEventTime} from './timeUI';

export default function MyRfidCard306({token}:{token:string}){
 const scope=useRef({token,epoch:0});
 if(scope.current.token!==token)scope.current={token,epoch:scope.current.epoch+1};
 const epoch=scope.current.epoch;
 return <CardSession306 key={epoch} token={token} sessionCurrent={()=>scope.current.epoch===epoch}/>;
}
function CardSession306({token,sessionCurrent}:{token:string;sessionCurrent:()=>boolean}){
 const [status,setStatus]=useState<ReturnType<typeof cardStatus306>>(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const live=useRef(false),inFlight=useRef(false);
 const currentToken=useRef(token);currentToken.current=token;
 useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
 useEffect(()=>{setStatus(null);setNotice('');},[token]);
 const current=()=>live.current&&sessionCurrent()&&currentToken.current===token;
 async function refresh(){
  if(!current()||inFlight.current)return;
  inFlight.current=true;setBusy(true);setStatus(null);setNotice('');
  try{
   const result=cardStatus306(await api<unknown>('/me/card',token));
   if(!result)throw Error('Invalid response');
   if(current())setStatus(result);
  }catch{if(current())setNotice('Card status unavailable. Refresh to retry.');}
  finally{inFlight.current=false;if(current())setBusy(false);}
 }
 function unlink(){
  if(!status?.linked||!status.link_id||busy||inFlight.current)return;
  const id=status.link_id;
  Alert.alert('Unlink RFID card?','This card will no longer confirm your arrival. Previous attendance remains recorded.',[
   {text:'Keep card',style:'cancel'},
   {text:'Unlink',style:'destructive',onPress:()=>{void revoke(id);}},
  ]);
 }
 async function revoke(id:string){
  if(!current()||inFlight.current)return;
  inFlight.current=true;setBusy(true);setNotice('');
  try{
   const result=await api<{revoked:boolean}>('/me/card/'+encodeURIComponent(id),token,'DELETE');
   if(result?.revoked!==true)throw Error('Unverified unlink');
   if(current()){setStatus({linked:false,link_id:null,linked_at:null});setNotice('Card unlinked.');}
  }catch{if(current()){setStatus(null);setNotice('Unlink not confirmed here. Refresh before retrying.');}}
  finally{inFlight.current=false;if(current())setBusy(false);}
 }
 return <View style={styles.card}>
  <Text style={styles.title}>My RFID card</Text>
  <Text style={styles.status}>{status===null?'Status not verified':status.linked?'Linked to your account':'No active card'}</Text>
  {status?.linked&&status.linked_at&&<Text style={styles.hint}>Linked {displayEventTime(status.linked_at)}</Text>}
  <Text style={styles.hint}>Card enrollment is supervised by the team administrator. No card is needed for events without RFID attendance.</Text>
  {busy&&<ActivityIndicator color={NIGHT334.accent}/>}
  {!!notice&&<Text accessibilityLiveRegion="polite" style={styles.hint}>{notice}</Text>}
  <Pressable accessibilityRole="button" disabled={busy} onPress={()=>void refresh()} style={styles.button}>
   <Text style={styles.link}>Refresh card status</Text></Pressable>
  {status?.linked&&<Pressable accessibilityRole="button" disabled={busy} onPress={unlink} style={styles.button}>
   <Text style={styles.danger}>Unlink card</Text></Pressable>}
 </View>;
}
const baseStyles337=StyleSheet.create({
 card:{gap:9,backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border,
  borderRadius:AM108.radius.card,padding:AM108.spacing.lg},
 title:{fontSize:18,fontWeight:'800',color:AM108.ink},
 status:{fontSize:15,fontWeight:'700',color:AM108.primaryDark},
 hint:{fontSize:13,lineHeight:19,color:AM108.textSecondary},
 button:{minHeight:44,justifyContent:'center',alignItems:'center',backgroundColor:AM108.canvas,borderRadius:12},
 link:{fontWeight:'700',color:AM108.primaryDark},danger:{fontWeight:'700',color:'#A12839'},
});

const styles={...baseStyles337,...StyleSheet.create({
 card:{...baseStyles337.card,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
 title:{...baseStyles337.title,color:NIGHT334.text},status:{...baseStyles337.status,color:NIGHT334.accent},hint:{...baseStyles337.hint,color:NIGHT334.muted},button:{...baseStyles337.button,backgroundColor:NIGHT334.control},link:{...baseStyles337.link,color:NIGHT334.accent},danger:{...baseStyles337.danger,color:NIGHT334.dangerText},
})};
