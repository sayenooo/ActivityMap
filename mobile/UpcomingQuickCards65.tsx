import {NIGHT334} from './activityMapTheme108';
import React,{useState} from 'react';
import {Alert,Pressable,StyleSheet,Text,View} from 'react-native';
import {displayEventTime} from './timeUI';
import {canOpenMyEventChat,myEventStatus} from './myEvents';
import type {MyEventParticipation,MyEventRow} from './myEvents';
import {upcomingCalendarDay65,upcomingQuickCards65} from './upcomingQuickCardsModel65';

type Props<T extends MyEventParticipation>={
  upcoming:readonly MyEventRow<T>[];
  now:number;
  busy:boolean;
  chatEnabled:boolean;
  unreadCounts:Record<string,number>;
  onOpenChat:(row:MyEventRow<T>)=>void;
  onOpenDetails:(row:MyEventRow<T>)=>void;
  onOpenCalendarDate:(dayKey:string)=>void;
};

/** v65: One compact home for the next three verified joined events.
 * Each action has its own accessible 44pt surface (never nested presses).
 */
export default function UpcomingQuickCards65<T extends MyEventParticipation>({
  upcoming,now,busy,chatEnabled,unreadCounts,
  onOpenChat,onOpenDetails,onOpenCalendarDate,
}:Props<T>){
  const [expanded,setExpanded]=useState(true);
  const rows=upcomingQuickCards65(upcoming,now);
  if(rows.length===0)return null;
  return <View style={styles.section65}>
    <Pressable accessibilityRole="button"
      accessibilityLabel="Toggle Up next event shortcuts"
      accessibilityState={{expanded}}
      onPress={()=>setExpanded(value=>!value)}
      style={styles.headingButton65}>
      <View style={styles.headingText65}>
        <Text accessibilityRole="header" style={styles.heading65}>
          ◷ Up next
        </Text>
        <Text style={styles.caption65}>
          Your next {rows.length} joined {rows.length===1?'activity':'activities'}
        </Text>
      </View>
      <Text style={styles.fold65}>{expanded?'Hide ▴':'Show ▾'}</Text>
    </Pressable>
    {expanded&&<View style={styles.cards65}>
      {rows.map(row=>{
        const activity=row.activity;
        const chatAllowed=chatEnabled&&canOpenMyEventChat(row,now);
        const unread=Math.max(0,Math.floor(
          Number.isFinite(unreadCounts[row.activity_id])?
            unreadCounts[row.activity_id]:0));
        const dayKey=upcomingCalendarDay65(activity);
        return <View key={row.activity_id} style={styles.card65}>
          <View style={styles.cardTop65}>
            <Text style={styles.status65}>
              {myEventStatus(activity,now)}
            </Text>
            {chatAllowed&&unread>0&&
              <Text style={styles.unread65}>
                {unread>99?'99+':String(unread)} new
              </Text>}
          </View>
          <Text style={styles.title65} numberOfLines={2}>{activity.title}</Text>
          <Text style={styles.meta65} numberOfLines={2}>
            {displayEventTime(activity.start_at)} · {activity.location_name}
          </Text>
          <View style={styles.actions65}>
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Chat about ${activity.title}`}
              accessibilityState={{disabled:busy||!chatAllowed}}
              disabled={busy||!chatAllowed}
              onPress={()=>{
                if(!canOpenMyEventChat(row,Date.now())){
                  Alert.alert('Chat unavailable','This event chat has closed.');
                  return;
                }
                onOpenChat(row);
              }}
              style={[styles.action65,styles.chat65,
                (busy||!chatAllowed)&&styles.disabled65]}>
              <Text style={styles.chatText65}>◌ Chat</Text>
            </Pressable>
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Details for ${activity.title}`}
              disabled={busy}
              onPress={()=>onOpenDetails(row)}
              style={[styles.action65,styles.details65,busy&&styles.disabled65]}>
              <Text style={styles.detailsText65}>Details</Text>
            </Pressable>
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Show ${activity.title} in Calendar`}
              disabled={busy||!dayKey}
              onPress={()=>{
                const currentDay=upcomingCalendarDay65(activity);
                if(currentDay)onOpenCalendarDate(currentDay);
              }}
              style={[styles.action65,styles.calendar65,
                (busy||!dayKey)&&styles.disabled65]}>
              <Text style={styles.calendarText65}>▦ Calendar</Text>
            </Pressable>
          </View>
        </View>;
      })}
    </View>}
  </View>;
}
const baseStyles335=StyleSheet.create({
  section65:{backgroundColor:'#f0f6ff',borderRadius:15,padding:10,gap:9},
  headingButton65:{flexDirection:'row',alignItems:'center',
    minHeight:44,paddingHorizontal:3,gap:9},
  headingText65:{flex:1,gap:3},
  heading65:{color:'#203a58',fontSize:15,fontWeight:'800'},
  caption65:{color:'#687f98',fontSize:11},
  fold65:{fontSize:12,color:'#236ab0',fontWeight:'800'},
  cards65:{gap:8},
  card65:{borderRadius:12,borderWidth:1,borderColor:'#d9e6f5',
    backgroundColor:'#fff',padding:11,gap:6},
  cardTop65:{flexDirection:'row',gap:8,alignItems:'center'},
  status65:{color:'#23734c',fontSize:11,fontWeight:'800',flex:1},
  unread65:{backgroundColor:'#cf4059',color:'#fff',overflow:'hidden',
    borderRadius:10,paddingHorizontal:7,paddingVertical:3,
    fontSize:10,fontWeight:'800'},
  title65:{fontSize:14,fontWeight:'800',color:'#203a58'},
  meta65:{fontSize:11,color:'#58718d',lineHeight:17},
  actions65:{flexDirection:'row',gap:6},
  action65:{flex:1,minWidth:0,minHeight:44,justifyContent:'center',
    alignItems:'center',borderRadius:9,paddingHorizontal:2},
  chat65:{backgroundColor:'#e9f5ed'},
  details65:{backgroundColor:'#eaf3fe'},
  calendar65:{backgroundColor:'#f0ebfa'},
  chatText65:{color:'#26764f',fontSize:11,fontWeight:'800'},
  detailsText65:{color:'#2369b0',fontSize:11,fontWeight:'800'},
  calendarText65:{color:'#7251a0',fontSize:11,fontWeight:'800'},
  disabled65:{opacity:.45},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  section65:{...baseStyles335.section65,backgroundColor:NIGHT334.surface,borderRadius:18},
  heading65:{...baseStyles335.heading65,color:NIGHT334.text},
  caption65:{...baseStyles335.caption65,color:NIGHT334.muted},
  fold65:{...baseStyles335.fold65,color:NIGHT334.accent},
  card65:{...baseStyles335.card65,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:14},
  status65:{...baseStyles335.status65,color:NIGHT334.greenText},
  unread65:{...baseStyles335.unread65,backgroundColor:NIGHT334.dangerSurface,color:NIGHT334.text},
  title65:{...baseStyles335.title65,color:NIGHT334.text},
  meta65:{...baseStyles335.meta65,color:NIGHT334.muted},
  chat65:{...baseStyles335.chat65,backgroundColor:NIGHT334.greenSurface},
  details65:{...baseStyles335.details65,backgroundColor:NIGHT334.control},
  calendar65:{...baseStyles335.calendar65,backgroundColor:NIGHT334.control},
  chatText65:{...baseStyles335.chatText65,color:NIGHT334.greenText},
  detailsText65:{...baseStyles335.detailsText65,color:NIGHT334.accent},
  calendarText65:{...baseStyles335.calendarText65,color:NIGHT334.accent},
})};
