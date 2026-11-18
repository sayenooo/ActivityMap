import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MonthCalendarGrid46 from './MonthCalendarGrid46';
import {calendarEntries,eventsOnCalendarDay,localDayKey,monthCalendarDays} from './activityMapCalendar46';
import {calendarDayAgenda48,nextCalendarAgendaDay48} from './calendarAgenda48';
import {nextConfirmedEvent49} from './calendarNextUp49';
import { displayEventTime } from './timeUI';
import type {MyEventActivity} from './myEvents';

type Props={
  joined:MyEventActivity[];
  organized:MyEventActivity[];
  saved:MyEventActivity[];
  now:number;
  onOpen:(id:string)=>void;
};

/** My Calendar v46.0: join / organize / save = one personal planning view. */
export default function MyCalendarPanel46({joined,organized,saved,now,onOpen}:Props) {
  const [selectedKey,setSelectedKey]=useState(()=>localDayKey(Date.now()));
  const entries=calendarEntries(joined,organized,saved);
  const selectedEntries=eventsOnCalendarDay(entries,selectedKey);
  const [monthKey,setMonthKey]=useState(()=>localDayKey(Date.now()).slice(0,7));
  // Smart Calendar v48.0: one-tap Today/Next event and a real count per day.
  const todayKey=localDayKey(Date.now());
  const nextEventKey=nextCalendarAgendaDay48(entries,now);
  // Next Up v49.0: confirmed Joined/Organizing activities, never a Saved plan.
  const nextConfirmed=nextConfirmedEvent49(entries,now);
  const selectedAgenda=calendarDayAgenda48(entries,selectedKey);
  const monthAnchor=monthKey+'-01';
  const monthDays=monthCalendarDays(new Date(monthAnchor+'T12:00:00'));
  const markerKeys:string[]=[];
  const dayCounts:Record<string,number>={};
  const conflictKeys:string[]=[];
  for(const day of monthDays) {
    if(!day.inMonth)continue;
    const summary=calendarDayAgenda48(entries,day.key);
    if(!summary.total)continue;
    markerKeys.push(day.key);
    dayCounts[day.key]=summary.total;
    if(summary.overlapPairs>0)conflictKeys.push(day.key);
  }
  function jumpToDate(day:string) {
    setSelectedKey(day);
    setMonthKey(day.slice(0,7));
  }
  return <View style={styles.container}>
    <Text style={styles.heading}>My Calendar</Text>
    <Text style={styles.subheading}>
      Joined and organized events appear automatically. Saved ★ activities are plans, not bookings.
    </Text>
    {nextConfirmed ? <Pressable accessibilityRole="button"
      accessibilityLabel={`Open next confirmed event: ${nextConfirmed.entry.activity.title}`}
      accessibilityHint="Opens the existing activity details and chat options"
      onPress={()=>onOpen(nextConfirmed.entry.activity.id)}
      style={styles.nextUp}>
      <View style={styles.nextUpTop}>
        <Text style={styles.nextUpOverline}>NEXT UP · IN-APP REMINDER</Text>
        <Text style={styles.nextUpCategory}>
          {nextConfirmed.entry.kind==='joined'?'✓ Joined':'★ Organizing'}
        </Text>
      </View>
      <Text style={styles.nextUpTitle} numberOfLines={2}>
        {nextConfirmed.entry.activity.title}
      </Text>
      <Text style={[styles.nextUpTiming,
        nextConfirmed.phase==='starting-soon'&&styles.nextUpUrgent]}>
        {nextConfirmed.timing}
      </Text>
      <Text style={styles.nextUpMeta}>
        {displayEventTime(nextConfirmed.entry.activity.start_at)}
      </Text>
      <Text style={styles.nextUpLink}>View details ›</Text>
    </Pressable> : <View style={styles.noNextUp}>
      <Text style={styles.noNextUpText}>
        No confirmed upcoming events · Saved plans are not bookings.
      </Text>
    </View>}
    <View style={styles.jumpRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="Jump to today"
        style={[styles.jumpButton,selectedKey===todayKey&&styles.jumpSelected]}
        onPress={()=>jumpToDate(localDayKey(Date.now()))}>
        <Text style={styles.jumpText}>◷ Today</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Jump to next planned event"
        accessibilityState={{disabled:nextEventKey===null}}
        disabled={nextEventKey===null}
        style={[styles.jumpButton,!nextEventKey&&styles.jumpDisabled]}
        onPress={()=>{if(nextEventKey)jumpToDate(nextEventKey);}}>
        <Text style={styles.jumpText}>Next event ›</Text>
      </Pressable>
    </View>
    <MonthCalendarGrid46 key={monthKey} selectedKey={selectedKey}
      markedKeys={markerKeys} dayCounts={dayCounts} conflictKeys={conflictKeys}
      onMonthChange={month=>{setMonthKey(month);setSelectedKey(month+'-01');}}
      onSelect={day=>jumpToDate(day)} />
    <View style={styles.summaryRow}>
      <Text style={styles.summaryText}>
        {selectedAgenda.total} {selectedAgenda.total===1?'plan':'plans'} ·
        {' '}{selectedAgenda.joined} joined · {selectedAgenda.organized} organizing
        {' · '}{selectedAgenda.saved} saved
      </Text>
    </View>
    {selectedAgenda.overlapPairs>0 && <View style={styles.overlapBanner}>
      <Text style={styles.overlapText}>
        ⚠ {selectedAgenda.overlapIds.length} scheduled events overlap
        {' · '}Saved plans aren't bookings
      </Text>
    </View>}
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
      {kind!=='saved' && selectedAgenda.overlapIds.includes(activity.id) &&
        <Text style={styles.notice}>⚠ Overlaps with another scheduled event</Text>}
      {kind==='saved' && <Text style={styles.notice}>Not registered · Open details to join</Text>}
    </Pressable>)}
  </View>;
}
const styles=StyleSheet.create({
  container:{gap:13,paddingBottom:14},
  heading:{fontSize:22,fontWeight:'800',color:'#1c304b'},
  subheading:{fontSize:12,color:'#627b96',lineHeight:19},
  nextUp:{backgroundColor:'#edf6ff',borderColor:'#c5dff8',
    borderWidth:1,borderRadius:16,padding:15,gap:7},
  nextUpTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  nextUpOverline:{fontSize:10,fontWeight:'800',color:'#306996'},
  nextUpCategory:{fontSize:10,fontWeight:'800',color:'#23724e'},
  nextUpTitle:{fontSize:18,fontWeight:'800',color:'#1e3c5a'},
  nextUpTiming:{fontSize:14,fontWeight:'800',color:'#1769c2'},
  nextUpUrgent:{color:'#a45c1c'},
  nextUpMeta:{fontSize:12,color:'#55728e'},
  nextUpLink:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  noNextUp:{backgroundColor:'#f4f8fc',padding:12,borderRadius:12},
  noNextUpText:{color:'#667c92',fontSize:12},
  jumpRow:{flexDirection:'row',gap:8},
  jumpButton:{flex:1,minHeight:43,borderRadius:12,backgroundColor:'#ebf4ff',
    alignItems:'center',justifyContent:'center'},
  jumpSelected:{borderWidth:1,borderColor:'#1769c2'},
  jumpDisabled:{opacity:.4},
  jumpText:{fontSize:13,fontWeight:'800',color:'#1769c2'},
  summaryRow:{backgroundColor:'#f0f6fc',borderRadius:10,padding:11},
  summaryText:{color:'#416582',fontSize:12,fontWeight:'700',lineHeight:18},
  overlapBanner:{backgroundColor:'#fff4e6',borderWidth:1,borderColor:'#edcb99',
    borderRadius:10,padding:11},
  overlapText:{fontSize:12,fontWeight:'700',color:'#8d581d'},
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
