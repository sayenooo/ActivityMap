import React from 'react';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import MyCalendarPanel46 from './MyCalendarPanel46';
import {groupMyEvents} from './myEvents';
import type {MyEventActivity,MyEventParticipation} from './myEvents';

type Props={
  accountId:string;
  participations:MyEventParticipation[];
  organized:MyEventActivity[];
  saved:MyEventActivity[];
  schedulesReady:boolean;
  now:number;
  onBack:()=>void;
  onRefresh:()=>void;
  onOpen:(activityId:string)=>void;
  onOpenChat64?:(activityId:string)=>void;
  onOpenChats64?:()=>void;
  onCreateOnDay:(dayKey:string,startMinutes?:number)=>void;
  onCreateWithDuration59:(dayKey:string,startMinutes:number,durationMinutes:number)=>void;
  refreshing:boolean;
  initialSelectedDay63?:string|null;
  onSelectedDayChange63?:(dayKey:string)=>void;
};

/**
 * v63: standalone in-app Calendar page. Shares the exact v46–v62
 * calendar and account-scoped v61 settings, without embedding them
 * beneath the My Events membership list.
 *
 * The authenticated groups deliberately exclude left memberships.
 * The parent alone retrieves protected organizer and favorite rows.
 */
export default function CalendarScreen63({
  accountId,participations,organized,saved,schedulesReady,now,
  onBack,onRefresh,onOpen,onOpenChat64,onOpenChats64,onCreateOnDay,onCreateWithDuration59,refreshing,
  initialSelectedDay63=null,onSelectedDayChange63,
}:Props){
  const groups=groupMyEvents(participations,now);
  const joined=[...groups.upcoming,...groups.past]
    .map(row=>row.activity);
  return <View style={styles.root63}>
    <View style={styles.header63}>
      <View pointerEvents="none" style={styles.headerOrbit112}/>
      <View pointerEvents="none" style={styles.headerOrbitSmall112}/>
      <View style={styles.titleGroup63}>
        <Text style={styles.eyebrow112}>ACTIVITYMAP  /  YOUR PLANS</Text>
        <Text accessibilityRole="header" style={styles.title63}>Calendar</Text>
        <Text style={styles.subtitle63}>
          Your events, saved plans and available time in one place
        </Text>
      </View>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Refresh calendar"
        disabled={refreshing} accessibilityState={{disabled:refreshing}}
        onPress={onRefresh} style={[styles.refresh63,refreshing&&styles.disabled63]}>
        <Text style={styles.refreshText63}>↻</Text>
      </Pressable>
    </View>
    <View style={styles.shortcuts64}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to My Events"
        onPress={onBack} style={styles.back63}>
        <Text style={styles.backText63}>‹ My Events</Text>
      </Pressable>
      {onOpenChats64&&<Pressable accessibilityRole="button"
        accessibilityLabel="Open Chats inbox"
        onPress={onOpenChats64} style={styles.chatsButton64}>
        <Text style={styles.chatsText64}>◌ Chats ›</Text>
      </Pressable>}
    </View>
    <View style={styles.rule63}/>
    <MyCalendarPanel46 key={accountId} accountId={accountId}
      standalone63
      initialSelectedDay63={initialSelectedDay63}
      onSelectedDayChange63={onSelectedDayChange63}
      joined={joined} organized={organized} saved={saved} now={now}
      schedulesReady={schedulesReady}
      onOpen={onOpen} onOpenChat64={onOpenChat64}
      onCreateOnDay={onCreateOnDay}
      onCreateWithDuration59={onCreateWithDuration59}/>
  </View>;
}
const baseStyles335=StyleSheet.create({
  root63:{gap:15,paddingBottom:19},
  header63:{flexDirection:'row',alignItems:'center',gap:9,
    padding:20,backgroundColor:AM108.ink,borderRadius:24,
    overflow:'hidden',minHeight:160,position:'relative'},
  headerOrbit112:{position:'absolute',width:180,height:180,borderRadius:90,
    right:-66,top:-84,backgroundColor:AM108.primary,opacity:.85},
  headerOrbitSmall112:{position:'absolute',width:75,height:75,borderRadius:38,
    right:25,top:45,backgroundColor:'#6E67EF',opacity:.67},
  titleGroup63:{flex:1,gap:9},
  eyebrow112:{fontSize:9,fontWeight:'900',letterSpacing:1.3,color:AM108.lime},
  title63:{fontSize:32,fontWeight:'900',color:'#FFFFFF',letterSpacing:-.6},
  subtitle63:{fontSize:12,lineHeight:18,color:'#D9E3F7',fontWeight:'600',maxWidth:'90%'},
  refresh63:{height:46,width:46,borderRadius:16,backgroundColor:'#FFFFFF',
    alignItems:'center',justifyContent:'center'},
  refreshText63:{fontSize:24,fontWeight:'800',color:AM108.primary},
  disabled63:{opacity:.45},
  shortcuts64:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},
  chatsButton64:{minHeight:46,paddingHorizontal:15,backgroundColor:AM108.primarySoft,
    borderRadius:15,alignItems:'center',justifyContent:'center'},
  chatsText64:{fontSize:13,fontWeight:'900',color:AM108.primaryDark},
  back63:{alignSelf:'flex-start',minHeight:46,paddingHorizontal:14,
    borderRadius:15,backgroundColor:AM108.surface,justifyContent:'center',
    borderColor:AM108.border,borderWidth:1},
  backText63:{fontSize:13,fontWeight:'900',color:AM108.ink},
  rule63:{height:1,backgroundColor:AM108.border},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  root63:{...baseStyles335.root63,gap:12},
  header63:{...baseStyles335.header63,backgroundColor:NIGHT334.canvas,borderRadius:0,minHeight:0,padding:0},
  headerOrbit112:{...baseStyles335.headerOrbit112,backgroundColor:NIGHT334.surface,opacity:0},
  headerOrbitSmall112:{...baseStyles335.headerOrbitSmall112,backgroundColor:NIGHT334.surface,opacity:0},
  titleGroup63:{...baseStyles335.titleGroup63,gap:4},
  eyebrow112:{...baseStyles335.eyebrow112,color:NIGHT334.accent},
  title63:{...baseStyles335.title63,color:NIGHT334.text},
  subtitle63:{...baseStyles335.subtitle63,color:NIGHT334.muted},
  refresh63:{...baseStyles335.refresh63,backgroundColor:NIGHT334.control,borderRadius:24,width:44,height:44},
  refreshText63:{...baseStyles335.refreshText63,color:NIGHT334.accent},
  chatsButton64:{...baseStyles335.chatsButton64,backgroundColor:NIGHT334.control},
  chatsText64:{...baseStyles335.chatsText64,color:NIGHT334.accent},
  back63:{...baseStyles335.back63,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  backText63:{...baseStyles335.backText63,color:NIGHT334.text},
  rule63:{...baseStyles335.rule63,backgroundColor:NIGHT334.border},
})};
