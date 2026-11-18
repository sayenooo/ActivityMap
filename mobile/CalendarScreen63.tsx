import React from 'react';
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
      <View style={styles.titleGroup63}>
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
const styles=StyleSheet.create({
  root63:{gap:12,paddingBottom:18},
  header63:{flexDirection:'row',alignItems:'center',gap:10},
  titleGroup63:{flex:1,gap:3},
  title63:{fontSize:24,fontWeight:'800',color:'#203b58'},
  subtitle63:{fontSize:11,lineHeight:16,color:'#6e849b'},
  refresh63:{height:44,width:44,borderRadius:11,backgroundColor:'#eef5fd',
    alignItems:'center',justifyContent:'center'},
  refreshText63:{fontSize:24,fontWeight:'700',color:'#1769c2'},
  disabled63:{opacity:.45},
  shortcuts64:{flexDirection:'row',alignItems:'center',gap:8},
  chatsButton64:{minHeight:44,paddingHorizontal:14,backgroundColor:'#eaf6ef',
    borderRadius:10,alignItems:'center',justifyContent:'center'},
  chatsText64:{fontSize:13,fontWeight:'800',color:'#22744d'},
  back63:{alignSelf:'flex-start',minHeight:44,paddingHorizontal:14,
    borderRadius:10,backgroundColor:'#eaf3ff',justifyContent:'center'},
  backText63:{fontSize:13,fontWeight:'800',color:'#2468a5'},
  rule63:{height:1,backgroundColor:'#e2eaf4'},
});
