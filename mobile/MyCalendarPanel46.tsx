import React, { useEffect, useRef, useState } from 'react';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MonthCalendarGrid46 from './MonthCalendarGrid46';
import DayTimelinePanel51 from './DayTimelinePanel51';
import WeekPlannerPanel60 from './WeekPlannerPanel60';
import {calendarChatEligible64} from './calendarChatShortcut64';
import {DEFAULT_CALENDAR_PREFERENCES61} from './calendarPreferences61';
import type {CalendarPreferences61} from './calendarPreferences61';
import type {CalendarDuration59} from './calendarDuration59';
import {loadCalendarSettings61,saveCalendarSettings61} from './calendarPreferencesSecure61';
import {calendarEntries,eventsOnCalendarDay,localDayKey,monthCalendarDays} from './activityMapCalendar46';
import {calendarDayAgenda48,nextCalendarAgendaDay48} from './calendarAgenda48';
import {nextConfirmedEvent49} from './calendarNextUp49';
import {calendarWeekDays50,calendarWeekLabel50,shiftCalendarWeek50} from './calendarWeek50';
import { displayEventTime } from './timeUI';
import {calendarCreateAvailability55} from './calendarCreate55';
import {calendarFreeSlots56} from './calendarFreeSlots56';
import type {MyEventActivity} from './myEvents';

type Props={
  accountId:string;
  joined:MyEventActivity[];
  organized:MyEventActivity[];
  saved:MyEventActivity[];
  now:number;
  onOpen:(id:string)=>void;
  onOpenChat64?:(id:string)=>void;
  onCreateOnDay?:(dayKey:string,startMinutes?:number)=>void;
  onCreateWithDuration59?:(dayKey:string,startMinutes:number,durationMinutes:number)=>void;
  schedulesReady?:boolean;
  standalone63?:boolean;
  initialSelectedDay63?:string|null;
  onSelectedDayChange63?:(dayKey:string)=>void;
};

/** My Calendar v46.0: join / organize / save = one personal planning view. */
export default function MyCalendarPanel46({
  accountId,joined,organized,saved,now,onOpen,onOpenChat64,onCreateOnDay,onCreateWithDuration59,schedulesReady=false,
  standalone63=false,initialSelectedDay63=null,onSelectedDayChange63,
}:Props) {
  const [selectedKey,setSelectedKey]=useState(()=>initialSelectedDay63??localDayKey(Date.now()));
  // Week v50.0 is a compact alternative to the full month on small phones.
  const [viewMode,setViewMode]=useState<'month'|'week'>('month');
  // Day Timeline v51.0 keeps the existing event-card agenda as an option.
  const [dayMode,setDayMode]=useState<'timeline'|'cards'>('timeline');
  const [duration61,setDuration61]=useState<CalendarDuration59>(120);
  const [showSuggestions62,setShowSuggestions62]=useState(false);
  const [preferencesReady61,setPreferencesReady61]=useState(false);
  const [preferencesNotice61,setPreferencesNotice61]=useState('');
  const preferencesRef61=useRef<CalendarPreferences61>(
    {...DEFAULT_CALENDAR_PREFERENCES61});

  useEffect(()=>{
    let alive=true;
    setPreferencesReady61(false);
    setPreferencesNotice61('');
    void loadCalendarSettings61(accountId).then(saved=>{
      if(!alive)return;
      preferencesRef61.current=saved;
      setViewMode(saved.viewMode);
      setDayMode(saved.dayMode);
      setDuration61(saved.duration);
    }).catch(()=>{
      if(!alive)return;
      preferencesRef61.current={...DEFAULT_CALENDAR_PREFERENCES61};
      setViewMode('month');
      setDayMode('timeline');
      setDuration61(120);
      setPreferencesNotice61('Calendar settings could not be restored on this device.');
    }).finally(()=>{
      if(alive)setPreferencesReady61(true);
    });
    return ()=>{alive=false;};
  },[accountId]);

  function changeCalendarPreference61(patch:Partial<CalendarPreferences61>){
    if(!preferencesReady61)return;
    const updated={...preferencesRef61.current,...patch};
    preferencesRef61.current=updated;
    setPreferencesNotice61('');
    void saveCalendarSettings61(accountId,updated).catch(()=>{
      setPreferencesNotice61('Calendar settings could not be saved on this device.');
    });
  }

  const entries=calendarEntries(joined,organized,saved);
  const selectedEntries=eventsOnCalendarDay(entries,selectedKey);
  const [monthKey,setMonthKey]=useState(()=>(initialSelectedDay63??localDayKey(Date.now())).slice(0,7));
  // Smart Calendar v48.0: one-tap Today/Next event and a real count per day.
  const todayKey=localDayKey(Date.now());
  const nextEventKey=nextCalendarAgendaDay48(entries,now);
  // Next Up v49.0: confirmed Joined/Organizing activities, never a Saved plan.
  const nextConfirmed=nextConfirmedEvent49(entries,now);
  const selectedAgenda=calendarDayAgenda48(entries,selectedKey);
  const createAvailability=calendarCreateAvailability55(selectedKey,now);
  // Only present "free" slots once organizer-owned commitments were fetched.
  const freeSlots56=schedulesReady?
    calendarFreeSlots56(entries,selectedKey,now):[];
  const weekDays=calendarWeekDays50(selectedKey);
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
    onSelectedDayChange63?.(day);
  }
  function changeWeek(direction:-1|1) {
    const next=shiftCalendarWeek50(selectedKey,direction);
    if(next)jumpToDate(next);
  }
  if(!preferencesReady61)return <View style={styles.container}>
    {!standalone63&&<Text style={styles.heading}>My Calendar</Text>}
    <Text style={styles.subheading}>Loading your calendar settings…</Text>
  </View>;
  return <View style={styles.container}>
    {!standalone63&&<Text style={styles.heading}>My Calendar</Text>}
    {preferencesNotice61!==''&&<Text style={styles.preferenceNotice61}>
      {preferencesNotice61}
    </Text>}
    <Text style={styles.subheading}>
      Joined and organized events appear automatically. Saved ★ activities are plans, not bookings.
    </Text>
    <View style={styles.planLabelRow112}>
      <Text style={styles.planLabel112}>YOUR SCHEDULE</Text>
      <View style={styles.planLabelLine112}/>
    </View>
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
    <View style={styles.viewModes}>
      <Pressable accessibilityRole="button" accessibilityLabel="Month calendar view"
        accessibilityState={{selected:viewMode==='month'}}
        onPress={()=>{setViewMode('month');changeCalendarPreference61({viewMode:'month'});}}
        style={[styles.viewModeButton,viewMode==='month'&&styles.viewModeSelected]}>
        <Text style={[styles.viewModeText,viewMode==='month'&&styles.viewModeTextSelected]}>▦ Month</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Week calendar view"
        accessibilityState={{selected:viewMode==='week'}}
        onPress={()=>{setViewMode('week');changeCalendarPreference61({viewMode:'week'});}}
        style={[styles.viewModeButton,viewMode==='week'&&styles.viewModeSelected]}>
        <Text style={[styles.viewModeText,viewMode==='week'&&styles.viewModeTextSelected]}>◫ Week</Text>
      </Pressable>
    </View>
    {viewMode==='month' ? <MonthCalendarGrid46 key={monthKey} selectedKey={selectedKey}
      markedKeys={markerKeys} dayCounts={dayCounts} conflictKeys={conflictKeys}
      onMonthChange={month=>{setMonthKey(month);setSelectedKey(month+'-01');
        onSelectedDayChange63?.(month+'-01');}}
      onSelect={day=>jumpToDate(day)} /> : <View style={styles.weekPanel}>
      <View style={styles.weekHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week"
          style={styles.weekNav} onPress={()=>changeWeek(-1)}>
          <Text style={styles.weekArrow}>‹</Text>
        </Pressable>
        <Text style={styles.weekLabel}>{calendarWeekLabel50(selectedKey)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week"
          style={styles.weekNav} onPress={()=>changeWeek(1)}>
          <Text style={styles.weekArrow}>›</Text>
        </Pressable>
      </View>
      <View style={styles.weekDays}>
        {weekDays.map(day=>{
          const summary=calendarDayAgenda48(entries,day.key);
          const selected=selectedKey===day.key;
          const today=todayKey===day.key;
          return <Pressable key={day.key} accessibilityRole="button"
            accessibilityLabel={`Select ${day.weekday} ${day.key}`}
            accessibilityHint={summary.overlapPairs>0?'Overlapping confirmed activities':
              summary.total>0?`${summary.total} activities planned`:'No activities planned'}
            accessibilityState={{selected}}
            onPress={()=>jumpToDate(day.key)}
            style={[styles.weekDay,selected&&styles.weekDaySelected,
              today&&!selected&&styles.weekDayToday]}>
            <Text style={[styles.weekdayText,selected&&styles.weekSelectedText]}>{day.weekday}</Text>
            <Text style={[styles.weekNumber,selected&&styles.weekSelectedText]}>{day.day}</Text>
            {summary.total>0 ? <View style={[styles.weekBadge,
              summary.overlapPairs>0&&styles.weekBadgeConflict,
              selected&&styles.weekBadgeSelected]}>
              <Text style={[styles.weekBadgeText,selected&&styles.weekBadgeSelectedText]}>
                {summary.overlapPairs>0?'!':summary.total>9?'9+':String(summary.total)}
              </Text>
            </View> : <View style={styles.weekBadgeSpacer}/>}
          </Pressable>;
        })}
      </View>
      <Text style={styles.weekCaption}>Your phone's local time · ! marks confirmed overlaps</Text>
    </View>}
    {viewMode==='week'&&
      <WeekPlannerPanel60 entries={entries} selectedDayKey={selectedKey}
        now={now} schedulesReady={schedulesReady}
        initialDuration61={duration61}
        onDurationChange61={value=>{
          setDuration61(value);
          changeCalendarPreference61({duration:value});
        }}
        onSelectDay={jumpToDate}
        onCreateTwoHours={onCreateOnDay?
          (day,startMinutes)=>onCreateOnDay(day,startMinutes):undefined}
        onCreateDuration={onCreateWithDuration59?
          (day,startMinutes,durationMinutes)=>
            onCreateWithDuration59(day,startMinutes,durationMinutes):undefined} />}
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
    <View style={styles.selectedDayRow}>
      <Text accessibilityRole="header" style={styles.dayHeading}>
        {new Date(selectedKey+'T12:00:00').toLocaleDateString('en-GB',
          {weekday:'long',day:'numeric',month:'long'})}
      </Text>
      {onCreateOnDay&&<Pressable accessibilityRole="button"
        accessibilityLabel={`Create activity on ${selectedKey}`}
        accessibilityHint={createAvailability.reason}
        accessibilityState={{disabled:!createAvailability.enabled}}
        disabled={!createAvailability.enabled}
        onPress={()=>onCreateOnDay(selectedKey)}
        style={[styles.createOnDayButton,
          !createAvailability.enabled&&styles.createOnDayDisabled]}>
        <Text style={styles.createOnDayText}>＋ Create event</Text>
      </Pressable>}
    </View>
    {onCreateOnDay&&<Text style={styles.createOnDayHint}>
      {createAvailability.reason}
    </Text>}
    {onCreateOnDay&&<View style={styles.freeSlotsSection56}>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Toggle suggested free time"
        accessibilityState={{expanded:showSuggestions62}}
        onPress={()=>setShowSuggestions62(value=>!value)}
        style={styles.suggestionsHeader62}>
        <Text style={styles.freeSlotsHeading56}>✨ Suggested free time</Text>
        <Text style={styles.suggestionsToggle62}>
          {showSuggestions62?'Hide ▴':'Show ▾'}
        </Text>
      </Pressable>
      {showSuggestions62&&<>
      <Text style={styles.freeSlotsInfo56}>
        Two-hour openings based on loaded ActivityMap joined and organized
        activities only. Saved ★ plans and other calendars do not block time.
      </Text>
      {!schedulesReady?
        <Text style={styles.freeSlotsEmpty56}>
          Loading your organized schedule before suggesting free time…
        </Text>:
        freeSlots56.length===0?
        <Text style={styles.freeSlotsEmpty56}>
          No 2-hour opening between 08:00 and 22:00 on this day.
          You can still pick another time manually.
        </Text>:
        <View style={styles.freeSlotsRow56}>
          {freeSlots56.map(slot=><Pressable key={slot.startMinutes}
            accessibilityRole="button"
            accessibilityLabel={`Create event ${slot.period.toLowerCase()} ${slot.label}`}
            accessibilityHint="Opens an unpublished event draft. Schedule is rechecked before publishing."
            onPress={()=>onCreateOnDay(selectedKey,slot.startMinutes)}
            style={styles.freeSlotButton56}>
            <Text style={styles.freeSlotPeriod56}>{slot.period}</Text>
            <Text style={styles.freeSlotTime56}>{slot.label}</Text>
            <Text style={styles.freeSlotAction56}>Use time ›</Text>
          </Pressable>)}
        </View>}
      </>}
    </View>}
    <View style={styles.dayModes}>
      <Pressable accessibilityRole="button" accessibilityLabel="Day timeline view"
        accessibilityState={{selected:dayMode==='timeline'}}
        onPress={()=>{setDayMode('timeline');changeCalendarPreference61({dayMode:'timeline'});}}
        style={[styles.dayModeButton,dayMode==='timeline'&&styles.dayModeSelected]}>
        <Text style={[styles.dayModeText,dayMode==='timeline'&&styles.dayModeTextSelected]}>◷ Timeline</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Day cards view"
        accessibilityState={{selected:dayMode==='cards'}}
        onPress={()=>{setDayMode('cards');changeCalendarPreference61({dayMode:'cards'});}}
        style={[styles.dayModeButton,dayMode==='cards'&&styles.dayModeSelected]}>
        <Text style={[styles.dayModeText,dayMode==='cards'&&styles.dayModeTextSelected]}>☷ Cards</Text>
      </Pressable>
    </View>
    {dayMode==='timeline' ? <DayTimelinePanel51
      entries={entries} dayKey={selectedKey}
      overlapIds={selectedAgenda.overlapIds} onOpen={onOpen}
      onOpenChat64={onOpenChat64}
      now={now} schedulesReady={schedulesReady}
      initialDuration61={duration61}
      onDurationChange61={value=>{
        setDuration61(value);
        changeCalendarPreference61({duration:value});
      }}
      onCreateAt={onCreateOnDay?
        minutes=>onCreateOnDay(selectedKey,minutes):undefined}
      onCreateWithDuration59={onCreateWithDuration59?
        (minutes,durationMinutes)=>onCreateWithDuration59(selectedKey,minutes,durationMinutes):
        undefined}/> :
    !selectedEntries.length ? <View style={styles.empty}>
      <Text style={styles.emptyTitle}>No activities on this day</Text>
      <Text style={styles.emptyText}>Join an activity, organize one, or save ★ from Explore to plan ahead.</Text>
    </View> : selectedEntries.map(({activity,kind})=><View key={activity.id}
      style={styles.event}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={`Open calendar event: ${activity.title}`}
        onPress={()=>onOpen(activity.id)} style={styles.eventDetailButton64}>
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
      </Pressable>
      {onOpenChat64&&calendarChatEligible64(kind,activity,now)&&
        <Pressable accessibilityRole="button"
          accessibilityLabel={`Open chat for ${activity.title}`}
          accessibilityHint="Opens the existing server-authorized group chat"
          onPress={()=>onOpenChat64(activity.id)}
          style={styles.chatShortcut64}>
          <Text style={styles.chatShortcutText64}>◌ Open chat ›</Text>
        </Pressable>}
    </View>)}
  </View>;
}
const baseStyles335=StyleSheet.create({
  preferenceNotice61:{fontSize:11,color:'#a05b25',lineHeight:16},
  eventDetailButton64:{gap:7},
  chatShortcut64:{alignSelf:'flex-start',minHeight:44,
    paddingHorizontal:14,justifyContent:'center',borderRadius:10,
    backgroundColor:'#e8f5ee',marginTop:4},
  chatShortcutText64:{color:'#22724d',fontSize:12,fontWeight:'800'},
  suggestionsHeader62:{flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',gap:8,minHeight:42},
  suggestionsToggle62:{fontSize:11,fontWeight:'800',color:'#2369a6'},
  planLabelRow112:{flexDirection:'row',alignItems:'center',gap:10,marginTop:4},
  planLabel112:{fontSize:10,fontWeight:'900',color:AM108.primary,
    letterSpacing:1.2},
  planLabelLine112:{flex:1,height:1,backgroundColor:AM108.border},
  container:{gap:15,paddingBottom:14},
  heading:{fontSize:24,fontWeight:'900',color:AM108.ink,letterSpacing:-.5},
  subheading:{fontSize:12,color:AM108.muted,lineHeight:19},
  nextUp:{backgroundColor:AM108.ink,borderColor:AM108.ink,
    borderWidth:1,borderRadius:23,padding:18,gap:9},
  nextUpTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  nextUpOverline:{fontSize:10,fontWeight:'900',color:AM108.lime,letterSpacing:.6},
  nextUpCategory:{fontSize:10,fontWeight:'900',color:'#FFFFFF'},
  nextUpTitle:{fontSize:20,fontWeight:'900',color:'#FFFFFF',lineHeight:26},
  nextUpTiming:{fontSize:14,fontWeight:'900',color:AM108.lime},
  nextUpUrgent:{color:'#FFD5A5'},
  nextUpMeta:{fontSize:12,color:'#D6E0F4'},
  nextUpLink:{fontSize:12,fontWeight:'900',color:'#FFFFFF'},
  noNextUp:{backgroundColor:AM108.surface,padding:16,borderRadius:19,
    borderColor:AM108.border,borderWidth:1},
  noNextUpText:{color:AM108.muted,fontSize:12,lineHeight:18},
  jumpRow:{flexDirection:'row',gap:8},
  jumpButton:{flex:1,minHeight:46,borderRadius:15,backgroundColor:AM108.surface,
    borderColor:AM108.border,borderWidth:1,
    alignItems:'center',justifyContent:'center'},
  jumpSelected:{borderWidth:1,borderColor:AM108.primary,
    backgroundColor:AM108.primarySoft},
  jumpDisabled:{opacity:.4},
  jumpText:{fontSize:13,fontWeight:'900',color:AM108.primaryDark},
  viewModes:{flexDirection:'row',gap:8,backgroundColor:'#E9EDF6',
    padding:5,borderRadius:19},
  viewModeButton:{flex:1,minHeight:45,alignItems:'center',justifyContent:'center',borderRadius:15},
  viewModeSelected:{backgroundColor:AM108.primary},
  viewModeText:{fontSize:13,fontWeight:'900',color:AM108.inkSoft},
  viewModeTextSelected:{color:'#fff'},
  weekPanel:{backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border,
    borderRadius:22,padding:11,gap:12},
  weekHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:4},
  weekNav:{height:44,width:44,borderRadius:14,backgroundColor:AM108.primarySoft,
    alignItems:'center',justifyContent:'center'},
  weekArrow:{fontSize:25,fontWeight:'800',color:AM108.primaryDark},
  weekLabel:{fontSize:14,fontWeight:'900',color:AM108.ink,textAlign:'center',flex:1},
  weekDays:{flexDirection:'row',gap:2},
  weekDay:{flex:1,alignItems:'center',justifyContent:'center',minHeight:86,
    borderRadius:13,paddingVertical:8,gap:3},
  weekDaySelected:{backgroundColor:AM108.ink},
  weekDayToday:{borderWidth:1,borderColor:AM108.primary},
  weekdayText:{fontSize:10,fontWeight:'700',color:'#74899e'},
  weekNumber:{fontSize:16,fontWeight:'900',color:AM108.ink},
  weekSelectedText:{color:'#fff'},
  weekBadge:{minWidth:17,minHeight:15,paddingHorizontal:2,borderRadius:8,
    alignItems:'center',justifyContent:'center',backgroundColor:'#e5f5ed'},
  weekBadgeSpacer:{height:15},
  weekBadgeConflict:{backgroundColor:'#ffe5b8'},
  weekBadgeSelected:{backgroundColor:'#fff'},
  weekBadgeText:{fontSize:9,fontWeight:'800',color:'#26734d'},
  weekBadgeSelectedText:{color:AM108.primaryDark},
  weekCaption:{fontSize:10,color:'#8998a9',textAlign:'center'},
  dayModes:{flexDirection:'row',gap:7,backgroundColor:'#E9EDF6',borderRadius:17,padding:5},
  dayModeButton:{flex:1,minHeight:45,borderRadius:13,alignItems:'center',
    justifyContent:'center'},
  dayModeSelected:{backgroundColor:AM108.ink},
  dayModeText:{fontSize:12,fontWeight:'800',color:'#5b748f'},
  dayModeTextSelected:{color:'#fff'},
  summaryRow:{backgroundColor:AM108.primarySoft,borderRadius:15,padding:13},
  summaryText:{color:AM108.primaryDark,fontSize:12,fontWeight:'800',lineHeight:18},
  overlapBanner:{backgroundColor:'#fff4e6',borderWidth:1,borderColor:'#edcb99',
    borderRadius:10,padding:11},
  overlapText:{fontSize:12,fontWeight:'700',color:'#8d581d'},
  dayHeading:{flex:1,fontSize:19,fontWeight:'900',color:AM108.ink,
    letterSpacing:-.3},
  freeSlotsSection56:{gap:9,padding:15,borderRadius:20,borderWidth:1,
    borderColor:AM108.border,backgroundColor:AM108.surface},
  freeSlotsHeading56:{fontSize:14,fontWeight:'800',color:'#254c68'},
  freeSlotsInfo56:{fontSize:11,lineHeight:17,color:'#637d93'},
  freeSlotsEmpty56:{fontSize:12,lineHeight:19,color:'#607a91'},
  freeSlotsRow56:{flexDirection:'row',flexWrap:'wrap',gap:8},
  freeSlotButton56:{flexGrow:1,minWidth:95,minHeight:48,paddingHorizontal:11,paddingVertical:11,
    borderRadius:15,backgroundColor:AM108.mint,borderWidth:1,
    borderColor:'#B3E8D6',gap:3},
  freeSlotPeriod56:{fontSize:10,fontWeight:'700',color:'#4d8068'},
  freeSlotTime56:{fontSize:13,fontWeight:'800',color:'#176342'},
  freeSlotAction56:{fontSize:11,fontWeight:'800',color:'#217d5b'},
  selectedDayRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:9},
  createOnDayButton:{minHeight:48,paddingHorizontal:15,borderRadius:15,
    backgroundColor:AM108.primary,alignItems:'center',justifyContent:'center'},
  createOnDayDisabled:{backgroundColor:'#92a7bd'},
  createOnDayText:{fontSize:12,fontWeight:'800',color:'#fff'},
  createOnDayHint:{fontSize:11,lineHeight:17,color:'#617e99'},
  empty:{backgroundColor:AM108.surface,padding:20,borderRadius:20,
    borderColor:AM108.border,borderWidth:1,gap:6},
  emptyTitle:{fontSize:14,fontWeight:'700',color:'#294461'},
  emptyText:{fontSize:12,color:'#667f99'},
  event:{backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border,
    borderRadius:20,padding:16,gap:9},
  top:{flexDirection:'row',alignItems:'flex-start',gap:6},
  title:{flex:1,fontSize:16,fontWeight:'900',color:AM108.ink},
  kind:{fontSize:10,fontWeight:'800',paddingHorizontal:9,paddingVertical:5,borderRadius:8,overflow:'hidden'},
  joined:{backgroundColor:'#e7f7ed',color:'#26734d'},
  organized:{backgroundColor:'#e9f1ff',color:'#1769c2'},
  saved:{backgroundColor:'#fff5da',color:'#8c631a'},
  detail:{color:'#667b95',fontSize:12},
  notice:{fontSize:11,color:'#a27724',fontWeight:'700'},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  preferenceNotice61:{...baseStyles335.preferenceNotice61,color:NIGHT334.noticeText},
  chatShortcut64:{...baseStyles335.chatShortcut64,backgroundColor:NIGHT334.greenSurface},
  chatShortcutText64:{...baseStyles335.chatShortcutText64,color:NIGHT334.greenText},
  suggestionsToggle62:{...baseStyles335.suggestionsToggle62,color:NIGHT334.accent},
  planLabel112:{...baseStyles335.planLabel112,color:NIGHT334.accent},
  planLabelLine112:{...baseStyles335.planLabelLine112,backgroundColor:NIGHT334.border},
  container:{...baseStyles335.container,gap:12},
  heading:{...baseStyles335.heading,color:NIGHT334.text},
  subheading:{...baseStyles335.subheading,color:NIGHT334.muted},
  nextUp:{...baseStyles335.nextUp,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18,padding:14},
  nextUpOverline:{...baseStyles335.nextUpOverline,color:NIGHT334.accent},
  nextUpCategory:{...baseStyles335.nextUpCategory,color:NIGHT334.text},
  nextUpTitle:{...baseStyles335.nextUpTitle,color:NIGHT334.text},
  nextUpTiming:{...baseStyles335.nextUpTiming,color:NIGHT334.accent},
  nextUpUrgent:{...baseStyles335.nextUpUrgent,color:NIGHT334.noticeText},
  nextUpMeta:{...baseStyles335.nextUpMeta,color:NIGHT334.muted},
  nextUpLink:{...baseStyles335.nextUpLink,color:NIGHT334.accent},
  noNextUp:{...baseStyles335.noNextUp,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  noNextUpText:{...baseStyles335.noNextUpText,color:NIGHT334.muted},
  jumpButton:{...baseStyles335.jumpButton,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border},
  jumpSelected:{...baseStyles335.jumpSelected,borderColor:NIGHT334.accent,backgroundColor:NIGHT334.control},
  jumpText:{...baseStyles335.jumpText,color:NIGHT334.accent},
  viewModes:{...baseStyles335.viewModes,backgroundColor:NIGHT334.control},
  viewModeSelected:{...baseStyles335.viewModeSelected,backgroundColor:NIGHT334.accent},
  viewModeText:{...baseStyles335.viewModeText,color:NIGHT334.muted},
  viewModeTextSelected:{...baseStyles335.viewModeTextSelected,color:NIGHT334.onAccent},
  weekPanel:{...baseStyles335.weekPanel,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  weekNav:{...baseStyles335.weekNav,backgroundColor:NIGHT334.control},
  weekArrow:{...baseStyles335.weekArrow,color:NIGHT334.accent},
  weekLabel:{...baseStyles335.weekLabel,color:NIGHT334.text},
  weekDaySelected:{...baseStyles335.weekDaySelected,backgroundColor:NIGHT334.accent},
  weekDayToday:{...baseStyles335.weekDayToday,borderColor:NIGHT334.accent},
  weekdayText:{...baseStyles335.weekdayText,color:NIGHT334.muted},
  weekNumber:{...baseStyles335.weekNumber,color:NIGHT334.text},
  weekSelectedText:{...baseStyles335.weekSelectedText,color:NIGHT334.onAccent},
  weekBadge:{...baseStyles335.weekBadge,backgroundColor:NIGHT334.greenSurface},
  weekBadgeConflict:{...baseStyles335.weekBadgeConflict,backgroundColor:NIGHT334.notice},
  weekBadgeSelected:{...baseStyles335.weekBadgeSelected,backgroundColor:NIGHT334.surface},
  weekBadgeText:{...baseStyles335.weekBadgeText,color:NIGHT334.greenText},
  weekBadgeSelectedText:{...baseStyles335.weekBadgeSelectedText,color:NIGHT334.accent},
  weekCaption:{...baseStyles335.weekCaption,color:NIGHT334.muted},
  dayModes:{...baseStyles335.dayModes,backgroundColor:NIGHT334.control},
  dayModeSelected:{...baseStyles335.dayModeSelected,backgroundColor:NIGHT334.accent},
  dayModeText:{...baseStyles335.dayModeText,color:NIGHT334.muted},
  dayModeTextSelected:{...baseStyles335.dayModeTextSelected,color:NIGHT334.onAccent},
  summaryRow:{...baseStyles335.summaryRow,backgroundColor:NIGHT334.control},
  summaryText:{...baseStyles335.summaryText,color:NIGHT334.accent},
  overlapBanner:{...baseStyles335.overlapBanner,backgroundColor:NIGHT334.notice,borderColor:NIGHT334.border},
  overlapText:{...baseStyles335.overlapText,color:NIGHT334.noticeText},
  dayHeading:{...baseStyles335.dayHeading,color:NIGHT334.text},
  freeSlotsSection56:{...baseStyles335.freeSlotsSection56,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  freeSlotsHeading56:{...baseStyles335.freeSlotsHeading56,color:NIGHT334.text},
  freeSlotsInfo56:{...baseStyles335.freeSlotsInfo56,color:NIGHT334.muted},
  freeSlotsEmpty56:{...baseStyles335.freeSlotsEmpty56,color:NIGHT334.muted},
  freeSlotButton56:{...baseStyles335.freeSlotButton56,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  freeSlotPeriod56:{...baseStyles335.freeSlotPeriod56,color:NIGHT334.greenText},
  freeSlotTime56:{...baseStyles335.freeSlotTime56,color:NIGHT334.greenText},
  freeSlotAction56:{...baseStyles335.freeSlotAction56,color:NIGHT334.greenText},
  createOnDayButton:{...baseStyles335.createOnDayButton,backgroundColor:NIGHT334.accent},
  createOnDayDisabled:{...baseStyles335.createOnDayDisabled,backgroundColor:NIGHT334.control},
  createOnDayText:{...baseStyles335.createOnDayText,color:NIGHT334.onAccent},
  createOnDayHint:{...baseStyles335.createOnDayHint,color:NIGHT334.muted},
  empty:{...baseStyles335.empty,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  emptyTitle:{...baseStyles335.emptyTitle,color:NIGHT334.text},
  emptyText:{...baseStyles335.emptyText,color:NIGHT334.muted},
  event:{...baseStyles335.event,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  title:{...baseStyles335.title,color:NIGHT334.text},
  joined:{...baseStyles335.joined,backgroundColor:NIGHT334.greenSurface,color:NIGHT334.greenText},
  organized:{...baseStyles335.organized,backgroundColor:NIGHT334.control,color:NIGHT334.accent},
  saved:{...baseStyles335.saved,backgroundColor:NIGHT334.notice,color:NIGHT334.noticeText},
  detail:{...baseStyles335.detail,color:NIGHT334.muted},
  notice:{...baseStyles335.notice,color:NIGHT334.noticeText},
})};
