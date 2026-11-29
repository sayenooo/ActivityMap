import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import {correctionReason306,validRevision306} from './attendanceUi306';
import type {AttendanceState306} from './attendanceUi306';
import {displayEventTime} from './timeUI';

type Request=<T>(path:string,token?:string,method?:string,body?:unknown)=>Promise<T>;
type History={revision:number;actor_id:string|null;action:'ARRIVAL'|'CORRECTION';reason:string|null;
 previous_status:AttendanceState306;new_status:AttendanceState306;recorded_at:string;method:string};
type Props={activityId:string;userId:string;token:string;revision:number;status:AttendanceState306;
 canCorrect:boolean;canConfirmNow:()=>boolean;disabled:boolean;request:Request;onChanged:()=>void};

export default function AttendanceCorrection306(props:Props){
 const scope=useRef({token:props.token,epoch:0});
 if(scope.current.token!==props.token)scope.current={token:props.token,epoch:scope.current.epoch+1};
 const epoch=scope.current.epoch;
 return <AttendanceSession306 key={epoch} {...props} sessionCurrent={()=>scope.current.epoch===epoch}/>;
}

function AttendanceSession306({activityId,userId,token,revision,status,canCorrect,
 canConfirmNow,disabled,request,onChanged,sessionCurrent}:Props&{sessionCurrent:()=>boolean}){
 const [open,setOpen]=useState(false);
 const [reason,setReason]=useState('');
 const [rows,setRows]=useState<History[]>([]);
 const [loaded,setLoaded]=useState(false);
 const [more,setMore]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [saved,setSaved]=useState(false);
 const live=useRef(false);
 const inFlight=useRef(false);
 const latest=useRef({disabled,canCorrect,canConfirmNow,saved});
 latest.current={disabled,canCorrect,canConfirmNow,saved};
 const scope=useRef({activityId,userId,token,revision});
 scope.current={activityId,userId,token,revision};
 useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
 const current=(snapshot:typeof scope.current)=>live.current&&sessionCurrent()&&scope.current.activityId===snapshot.activityId&&
   scope.current.userId===snapshot.userId&&scope.current.token===snapshot.token&&scope.current.revision===snapshot.revision;
 const path='/activities/'+encodeURIComponent(activityId)+'/attendance/'+encodeURIComponent(userId);
 const target=status==='CHECKED_IN'?'JOINED':'CHECKED_IN';
 const clean=correctionReason306(reason);
 async function loadHistory(before?:number){
  if(inFlight.current||disabled)return;
  const snapshot=scope.current;
  inFlight.current=true;setBusy(true);setNotice('');
  try{
   const result=await request<History[]>(path+'/history'+(before===undefined?'':'?before_revision='+before),token);
   if(!current(snapshot))return;
   if(!Array.isArray(result)||result.length>100||result.some(r=>!r||!validRevision306(r.revision)||r.revision<1||
     (before!==undefined&&r.revision>=before)||!['ARRIVAL','CORRECTION'].includes(r.action)||
     !['JOINED','CHECKED_IN'].includes(r.previous_status)||!['JOINED','CHECKED_IN'].includes(r.new_status)||
     typeof r.recorded_at!=='string'||!Number.isFinite(Date.parse(r.recorded_at))||
     !(r.actor_id===null||typeof r.actor_id==='string')||!(r.reason===null||typeof r.reason==='string')))
     throw Error('Invalid history response');
   const ordered=[...result].sort((a,b)=>b.revision-a.revision);
   setRows(old=>before===undefined?ordered:[...old,...ordered.filter(r=>!old.some(x=>x.revision===r.revision))]);
   setMore(result.length===100);setLoaded(true);
  }catch{if(current(snapshot))setNotice('History unavailable. Refresh to retry.');}
  finally{inFlight.current=false;if(current(snapshot))setBusy(false);}
 }
 function confirm(){
  if(!clean||!canCorrect||disabled||saved||inFlight.current||!validRevision306(revision)||
   (target==='CHECKED_IN'&&!canConfirmNow()))return;
  const snapshot=scope.current;
  Alert.alert('Save attendance correction?',status+' → '+target+'\nReason: '+clean,[
   {text:'Cancel',style:'cancel'},
   {text:'Save correction',onPress:()=>{void save(snapshot,clean);}},
  ]);
 }
 async function save(snapshot:typeof scope.current,why:string){
  if(!current(snapshot)||inFlight.current||latest.current.disabled||latest.current.saved||!latest.current.canCorrect||
    (target==='CHECKED_IN'&&!latest.current.canConfirmNow()))return;
  inFlight.current=true;setBusy(true);setNotice('');
  try{
   const r=await request<{activity_id:string;user_id:string;attendance_status:string;attendance_revision:number}>(
     path+'/correction',token,'POST',{expected_revision:revision,new_status:target,reason:why});
   if(!current(snapshot))return;
   if(!r||r.activity_id!==activityId||r.user_id!==userId||r.attendance_status!==target||
      r.attendance_revision!==revision+1)throw Error('Unverified result');
   latest.current.saved=true;setSaved(true);setReason('');onChanged();
  }catch{if(current(snapshot)){latest.current.saved=true;setSaved(true);setNotice('Correction not confirmed here. Refresh the roster before retrying.');}}
  finally{inFlight.current=false;if(current(snapshot))setBusy(false);}
 }
 return <View style={styles.root}>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} disabled={disabled||busy}
   onPress={()=>{if(open){setOpen(false);setReason('');setRows([]);setLoaded(false);setMore(false);setNotice('');}
     else{setOpen(true);void loadHistory();}}} style={styles.secondary}>
   <Text style={styles.link}>{open?'Hide attendance history':'Attendance history & correction'}</Text>
  </Pressable>
  {open&&<View style={styles.panel}>
    <Text style={styles.title}>Attendance history</Text>
    {busy&&<ActivityIndicator color={NIGHT334.accent}/>}
    {loaded&&rows.length===0&&<Text style={styles.hint}>No audit entries recorded. Older records may predate auditing.</Text>}
    {rows.map(row=><View key={row.revision} style={styles.entry}>
      <Text style={styles.title}>{row.previous_status} → {row.new_status}</Text>
      <Text style={styles.hint}>{displayEventTime(row.recorded_at)} · {row.method}</Text>
      <Text style={styles.hint}>{row.actor_id?'Actor: '+row.actor_id:'Device-recorded arrival'}</Text>
      {!!row.reason&&<Text style={styles.hint}>Reason: {row.reason}</Text>}
    </View>)}
    {more&&rows.length>0&&<Pressable accessibilityRole="button" disabled={busy||disabled}
      style={styles.secondary} onPress={()=>void loadHistory(rows[rows.length-1].revision)}>
      <Text style={styles.link}>Load older entries</Text></Pressable>}
    <Pressable accessibilityRole="button" disabled={busy||disabled} style={styles.secondary}
      onPress={()=>void loadHistory()}><Text style={styles.link}>Refresh history</Text></Pressable>
    {canCorrect&&!saved&&<View style={styles.form}>
      <Text style={styles.title}>{target==='JOINED'?'Undo mistaken check-in':'Correct to checked in'}</Text>
      <Text style={styles.hint}>This changes the arrival status, not membership. A reason is required.</Text>
      <TextInput accessibilityLabel="Attendance correction reason" placeholder="Reason for correction"
       placeholderTextColor={NIGHT334.muted} value={reason} onChangeText={setReason}
       maxLength={500} multiline editable={!busy&&!disabled} style={styles.input}/>
      <Pressable accessibilityRole="button" disabled={!clean||busy||disabled}
       onPress={confirm} style={[styles.primary,(!clean||busy||disabled)&&styles.disabled]}>
       <Text style={styles.primaryText}>Review correction</Text></Pressable>
    </View>}
    {!!notice&&<Text accessibilityLiveRegion="polite" style={styles.hint}>{notice}</Text>}
  </View>}
 </View>;
}
const baseStyles336=StyleSheet.create({
 root:{gap:8},panel:{gap:10,padding:12,borderRadius:AM108.radius.button,backgroundColor:AM108.surface,
  borderWidth:1,borderColor:AM108.border},entry:{gap:4,borderBottomWidth:1,borderColor:AM108.border,paddingBottom:8},
 title:{fontSize:14,fontWeight:'700',color:AM108.ink},hint:{fontSize:12,lineHeight:18,color:AM108.textSecondary},
 form:{gap:8},input:{minHeight:72,borderWidth:1,borderColor:AM108.line,borderRadius:12,padding:10,
  color:AM108.ink,fontSize:15,textAlignVertical:'top'},
 secondary:{minHeight:44,justifyContent:'center',paddingHorizontal:10,backgroundColor:AM108.primarySoft,borderRadius:12},
 link:{fontWeight:'700',color:AM108.primaryDark,fontSize:13},primary:{minHeight:46,alignItems:'center',
  justifyContent:'center',borderRadius:12,backgroundColor:AM108.primary},primaryText:{color:AM108.surface,fontWeight:'700'},
 disabled:{opacity:0.45},
});

const styles={...baseStyles336,...StyleSheet.create({
 panel:{...baseStyles336.panel,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
 entry:{...baseStyles336.entry,borderColor:NIGHT334.border},
 title:{...baseStyles336.title,color:NIGHT334.text},
 hint:{...baseStyles336.hint,color:NIGHT334.muted},
 input:{...baseStyles336.input,color:NIGHT334.text,backgroundColor:NIGHT334.search,borderColor:NIGHT334.border},
 secondary:{...baseStyles336.secondary,backgroundColor:NIGHT334.control},
 link:{...baseStyles336.link,color:NIGHT334.accent},
 primary:{...baseStyles336.primary,backgroundColor:NIGHT334.accent},
 primaryText:{...baseStyles336.primaryText,color:NIGHT334.onAccent},
})};
