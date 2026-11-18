import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MonthCalendarGrid46 from './MonthCalendarGrid46';
import {calendarEntries,eventsOnCalendarDay,localDayKey,monthCalendarDays} from './activityMapCalendar46';
import { displayEventTime } from './timeUI';
import type {MyEventActivity} from './myEvents';

type Props={
  joined:MyEventActivity[];
  organized:MyEventActivity[];
  saved:MyEventActivity[];
  onOpen:(id:string)=>void;
};

/** My Calendar v46.0: join / organize / save = one personal planning view. */
export default function MyCalendarPanel46({joined,organized,saved,onOpen}:Props) {
  const [selectedKey,setSelectedKey]=useState(()=>localDayKey(Date.now()));
  const entries=calendarEntries(joined,organized,saved);
  const selectedEntries=eventsOnCalendarDay(entries,selectedKey);
  const [monthKey,setMonthKey]=useState(()=>localDayKey(Date.now()).slice(0,7));
  // A new component key is used when changing month via day selection so the
  // reusable month grid always opens on the selected month.
  const monthAnchor=monthKey+'-01';
  const markerKeys=monthCalendarDays(new Date(monthAnchor+'T12:00:00'))
    .filter(day=>day.inMonth && eventsOnCalendarDay(entries,day.key).length>0)
    .map(day=>day.key);
  return <View style={styles.container}>
    <Text style={styles.heading}>My Calendar</Text>
    <Text style={styles.subheading}>
      Joined and organized events appear automatically. Saved ★ activities are plans, not bookings.
    </Text>
    <MonthCalendarGrid46 selectedKey={selectedKey} markedKeys={markerKeys}
      onMonthChange={month=>{setMonthKey(month);setSelectedKey(month+'-01');}}
      onSelect={day=>{setSelectedKey(day);setMonthKey(day.slice(0,7));}} />
    <Text accessibilityRole="header" style={styles.dayHeading}>
      {new Date(selectedKey+'T12:00:00').toLocaleDateString('en-GB',
        {weekday:'long',day:'numeric',month:'long'})}
    </Text>
    {!selectedEntries.length ? <View style={styles.empty}>
      <Text style={styles.emptyTitle}>No activities on this day</Text>
      <Text style={styles.emptyText}>Join an activity, organize one, or save ★ from Explore to plan ahead.</Text>
    </View> : selectedEntries.map(({activity,kind})=><Pressable key={activity.id}
      accessibilityRole="button"
      accessibilityLabel={`Open calendar event: ${activity.title}`}
      onPress={()=>onOpen(activity.id)} style={styles.event}>
      <View style={styles.top}>
        <Text numberOfLines={2} style={styles.title}>{activity.title}</Text>
        <Text style={[styles.kind,kind==='joined'?styles.joined:kind==='organized'?styles.organized:styles.saved]}>
          {kind==='joined'?'Joined':kind==='organized'?'Organizing':'Saved plan'}
        </Text>
      </View>
      <Text style={styles.detail}>◷ {displayEventTime(activity.start_at)}</Text>
      <Text numberOfLines={1} style={styles.detail}>⌖ {activity.location_name}</Text>
      {kind==='saved' && <Text style={styles.notice}>Not registered · Open details to join</Text>}
    </Pressable>)}
  </View>;
}
const styles=StyleSheet.create({
  container:{gap:13,paddingBottom:14},
  heading:{fontSize:22,fontWeight:'800',color:'#1c304b'},
  subheading:{fontSize:12,color:'#627b96',lineHeight:19},
  dayHeading:{fontSize:16,fontWeight:'800',color:'#223b59'},
  empty:{backgroundColor:'#f4f8fc',padding:20,borderRadius:15,gap:6},
  emptyTitle:{fontSize:14,fontWeight:'700',color:'#294461'},
  emptyText:{fontSize:12,color:'#667f99'},
  event:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dfe8f3',borderRadius:14,padding:13,gap:7},
  top:{flexDirection:'row',alignItems:'flex-start',gap:6},
  title:{flex:1,fontSize:15,fontWeight:'800',color:'#203a58'},
  kind:{fontSize:10,fontWeight:'800',paddingHorizontal:9,paddingVertical:5,borderRadius:8,overflow:'hidden'},
  joined:{backgroundColor:'#e7f7ed',color:'#26734d'},
  organized:{backgroundColor:'#e9f1ff',color:'#1769c2'},
  saved:{backgroundColor:'#fff5da',color:'#8c631a'},
  detail:{color:'#667b95',fontSize:12},
  notice:{fontSize:11,color:'#a27724',fontWeight:'700'},
});
