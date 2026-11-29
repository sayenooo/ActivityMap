import {NIGHT334} from './activityMapTheme108';
import React, {useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {buildDayTimeline51,timelineDuration51} from './calendarDayTimeline51';
import {timelineGapChoices57} from './timelineGapChoices57';
import {calendarVisibleDayRows62,calendarVisibleEventCount62} from './calendarCompact62';
import {calendarChatEligible64} from './calendarChatShortcut64';
import CalendarHourGrid58 from './CalendarHourGrid58';
import type {CalendarDuration59} from './calendarDuration59';
import type {CalendarEntry} from './activityMapCalendar46';
import type {MyEventActivity} from './myEvents';

type Props={
  entries:readonly CalendarEntry<MyEventActivity>[];
  dayKey:string;
  overlapIds:readonly string[];
  onOpen:(id:string)=>void;
  onOpenChat64?:(id:string)=>void;
  now?:number;
  schedulesReady?:boolean;
  onCreateAt?:(startMinutes:number)=>void;
  onCreateWithDuration59?:(startMinutes:number,durationMinutes:CalendarDuration59)=>void;
  initialDuration61?:CalendarDuration59;
  onDurationChange61?:(duration:CalendarDuration59)=>void;
};

/** v51: compact time-based agenda for the authenticated My Calendar. */
export default function DayTimelinePanel51({
  entries,dayKey,overlapIds,onOpen,onOpenChat64,now=Date.now(),
  schedulesReady=false,onCreateAt,onCreateWithDuration59,
  initialDuration61=120,onDurationChange61,
}:Props){
  const timeline=buildDayTimeline51(entries,dayKey);
  const [expandedGap,setExpandedGap]=useState<number|null>(null);
  const [slotPage,setSlotPage]=useState(0);
  // v62: a single primary day tool is visible on narrow phones.
  const [dayFocus62,setDayFocus62]=useState<'plan'|'events'>('plan');
  const [showFreeGaps62,setShowFreeGaps62]=useState(false);
  const canPick=schedulesReady&&!!onCreateAt;
  const visibleRows62=calendarVisibleDayRows62(timeline,showFreeGaps62);
  const eventCount62=calendarVisibleEventCount62(timeline);
  return <View style={styles.section}>
    <View style={styles.summary62}>
      <View style={styles.summaryTop62}>
        <Text style={styles.summaryTitle62}>Your day · {timeline.planningWindowLabel}</Text>
        <Text style={styles.summaryCount62}>
          {eventCount62} {eventCount62===1?'event':'events'}
        </Text>
      </View>
      <Text style={styles.summaryBody62}>
        {timelineDuration51(timeline.unbookedMinutes)} with no confirmed ActivityMap event
      </Text>
    </View>
    <View style={styles.focusTabs62} accessibilityRole="tablist">
      <Pressable accessibilityRole="tab" accessibilityLabel="Plan time view"
        accessibilityState={{selected:dayFocus62==='plan'}}
        onPress={()=>setDayFocus62('plan')}
        style={[styles.focusTab62,dayFocus62==='plan'&&styles.focusTabActive62]}>
        <Text style={[styles.focusText62,dayFocus62==='plan'&&styles.focusTextActive62]}>
          ◷ Plan time
        </Text>
      </Pressable>
      <Pressable accessibilityRole="tab" accessibilityLabel="My day events view"
        accessibilityState={{selected:dayFocus62==='events'}}
        onPress={()=>setDayFocus62('events')}
        style={[styles.focusTab62,dayFocus62==='events'&&styles.focusTabActive62]}>
        <Text style={[styles.focusText62,dayFocus62==='events'&&styles.focusTextActive62]}>
          ☷ My events ({eventCount62})
        </Text>
      </Pressable>
    </View>
    {dayFocus62==='plan'?<CalendarHourGrid58 key={dayKey} entries={entries} dayKey={dayKey}
      now={now} schedulesReady={schedulesReady} onCreateAt={onCreateAt}
      onCreateWithDuration59={onCreateWithDuration59}
      initialDuration61={initialDuration61} onDurationChange61={onDurationChange61} />:
    <View style={styles.agenda62}>
      <View style={styles.agendaHeader62}>
        <Text style={styles.agendaTitle62}>Event timeline</Text>
        <Pressable accessibilityRole="button"
          accessibilityLabel="Show free gaps in event timeline"
          accessibilityState={{expanded:showFreeGaps62}}
          onPress={()=>{setShowFreeGaps62(value=>!value);
            setExpandedGap(null);setSlotPage(0);}}
          style={styles.gapToggle62}>
          <Text style={styles.gapToggleText62}>
            {showFreeGaps62?'Hide free gaps ▴':'Show free gaps ▾'}
          </Text>
        </Pressable>
      </View>
      <Text style={styles.disclaimer}>
        Only joined/organized activities count as booked. Saved plans don't block time.
        Your other calendars and commitments aren't checked.
      </Text>
      {visibleRows62.length===0&&timeline.rows.length>0?
        <Text style={styles.empty}>No events on this day. Choose Plan time to schedule one.</Text>:
        timeline.rows.length===0 ? <Text style={styles.empty}>No valid day selected.</Text> :
      visibleRows62.map((row,index)=>row.type==='gap' ? (()=>{
        const choices=canPick?timelineGapChoices57(row,dayKey,now):[];
        const expanded=expandedGap===row.startMs;
        const pageCount=Math.ceil(choices.length/6);
        const safePage=Math.min(slotPage,Math.max(0,pageCount-1));
        return <View key={`gap-${row.startMs}-${index}`} style={styles.timelineRow}>
          <View style={styles.timeColumn}>
            <Text style={styles.timeLabel}>{new Date(row.startMs).toLocaleTimeString('en-GB',
              {hour:'2-digit',minute:'2-digit',hour12:false})}</Text>
            <View style={styles.line}/>
          </View>
          <View style={styles.freeCard}>
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Choose start time in free gap ${row.timeLabel}`}
              accessibilityHint={choices.length>0?
                'Expand the two-hour start times inside this ActivityMap gap':
                'No eligible two-hour start times are available here'}
              accessibilityState={{disabled:choices.length===0,expanded}}
              disabled={choices.length===0}
              onPress={()=>{
                setExpandedGap(current=>current===row.startMs?null:row.startMs);
                setSlotPage(0);
              }}
              style={[styles.gapButton57,expanded&&styles.gapButtonSelected57,
                choices.length===0&&styles.gapUnavailable57]}>
              <Text style={styles.freeTitle}>Free on ActivityMap · {timelineDuration51(row.minutes)}</Text>
              <Text style={styles.freeDetail}>{row.timeLabel} · No confirmed activity</Text>
              <Text style={styles.gapHint57}>
                {!schedulesReady?'Checking organizer schedule…':
                  !onCreateAt?'Planning only':
                  choices.length===0?'No two-hour starts available':
                  expanded?'Hide start times ▴':`Choose time · ${choices.length} options ▾`}
              </Text>
            </Pressable>
            {expanded&&choices.length>0&&
              <View style={styles.gapOptions57}>
                <Text style={styles.gapOptionsHeading57}>
                  Select a two-hour start · {safePage*6+1}–{Math.min((safePage+1)*6,choices.length)}
                  {' '}of {choices.length}
                </Text>
                <View style={styles.gapSlots57}>
                  {choices.slice(safePage*6,safePage*6+6).map(choice=>
                    <Pressable key={choice.startMinutes} accessibilityRole="button"
                      accessibilityLabel={`Create activity at ${choice.timeLabel}`}
                      accessibilityHint="Opens an unpublished ActivityMap event editor"
                      style={styles.gapSlot57}
                      onPress={()=>onCreateAt?.(choice.startMinutes)}>
                      <Text style={styles.gapSlotText57}>{choice.timeLabel}</Text>
                      <Text style={styles.gapSlotAction57}>Create ›</Text>
                    </Pressable>)}
                </View>
                {pageCount>1&&<View style={styles.gapPageRow57}>
                  <Pressable accessibilityRole="button"
                    accessibilityLabel="Earlier start times"
                    disabled={safePage===0}
                    style={[styles.gapPage57,safePage===0&&styles.gapPageDisabled57]}
                    onPress={()=>setSlotPage(current=>Math.max(0,current-1))}>
                    <Text style={styles.gapPageText57}>‹ Earlier</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button"
                    accessibilityLabel="Later start times"
                    disabled={safePage>=pageCount-1}
                    style={[styles.gapPage57,safePage>=pageCount-1&&styles.gapPageDisabled57]}
                    onPress={()=>setSlotPage(current=>Math.min(pageCount-1,current+1))}>
                    <Text style={styles.gapPageText57}>Later ›</Text>
                  </Pressable>
                </View>}
              </View>}
          </View>
        </View>;
      })() :
        <View key={`event-${row.entry.activity.id}`} style={styles.timelineRow}>
          <View style={styles.timeColumn}>
            <Text style={styles.timeLabel}>{row.timeLabel.slice(0,5)}</Text>
            <View style={[styles.dot,row.entry.kind==='saved'&&styles.dotTentative]}/>
            <View style={styles.line}/>
          </View>
          <View style={styles.eventActionColumn64}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={`Open calendar event: ${row.entry.activity.title}`}
            onPress={()=>onOpen(row.entry.activity.id)}
            style={[styles.eventCard,row.entry.kind==='saved'&&styles.tentativeCard]}>
            <View style={styles.eventHeader}>
              <Text style={styles.eventTitle} numberOfLines={2}>{row.entry.activity.title}</Text>
              <Text style={styles.category}>
                {row.entry.kind==='joined'?'Joined':
                  row.entry.kind==='organized'?'Organizing':'Saved plan'}
              </Text>
            </View>
            <Text style={styles.eventTime}>{row.timeLabel}</Text>
            {!!row.entry.activity.location_name &&
              <Text numberOfLines={1} style={styles.eventLocation}>
                ⌖ {row.entry.activity.location_name}
              </Text>}
            {row.continuesFromPrevious&&
              <Text style={styles.note}>Continues from the previous day</Text>}
            {row.continuesIntoNext&&
              <Text style={styles.note}>Continues into the next day</Text>}
            {row.entry.kind==='saved' ?
              <Text style={styles.saved}>Not registered · Open details to join</Text> :
              overlapIds.includes(row.entry.activity.id) ?
                <Text style={styles.conflict}>⚠ Overlaps another confirmed event</Text>:null}
            <Text style={styles.open}>View details ›</Text>
          </Pressable>
          {onOpenChat64&&calendarChatEligible64(
              row.entry.kind,row.entry.activity,now)&&
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Open chat for ${row.entry.activity.title}`}
              accessibilityHint="Opens existing authorized activity group chat"
              onPress={()=>onOpenChat64(row.entry.activity.id)}
              style={styles.chatShortcut64}>
              <Text style={styles.chatShortcutText64}>◌ Open chat ›</Text>
            </Pressable>}
          </View>
        </View>
      )}
    </View>}
  </View>;
}

const baseStyles335=StyleSheet.create({
  section:{gap:9},
  eventActionColumn64:{flex:1,gap:6,minWidth:0},
  chatShortcut64:{minHeight:44,alignItems:'center',
    justifyContent:'center',borderRadius:10,backgroundColor:'#e8f5ee'},
  chatShortcutText64:{color:'#22724d',fontSize:12,fontWeight:'800'},
  summary62:{backgroundColor:'#f0f5fb',borderRadius:12,padding:11,gap:5},
  summaryTop62:{flexDirection:'row',alignItems:'center',gap:7},
  summaryTitle62:{fontSize:13,fontWeight:'800',color:'#1e3c5a',flex:1},
  summaryCount62:{fontSize:11,fontWeight:'800',color:'#406a91'},
  summaryBody62:{fontSize:12,color:'#547390'},
  focusTabs62:{flexDirection:'row',gap:7,backgroundColor:'#ecf1f7',
    borderRadius:12,padding:4},
  focusTab62:{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:9,paddingHorizontal:3},
  focusTabActive62:{backgroundColor:'#fff',borderWidth:1,borderColor:'#d3e1f0'},
  focusText62:{fontSize:12,fontWeight:'800',color:'#6f8297'},
  focusTextActive62:{color:'#1769c2'},
  agenda62:{gap:9},
  agendaHeader62:{flexDirection:'row',alignItems:'center',gap:8},
  agendaTitle62:{fontSize:13,fontWeight:'800',color:'#284765',flex:1},
  gapToggle62:{minHeight:40,paddingHorizontal:12,justifyContent:'center',
    alignItems:'center',backgroundColor:'#ecf4fc',borderRadius:9},
  gapToggleText62:{fontSize:11,fontWeight:'800',color:'#23659f'},
  summary:{backgroundColor:'#eef5ff',borderRadius:13,padding:13,gap:5},
  summaryTitle:{fontSize:14,fontWeight:'800',color:'#1e3c5a'},
  summaryBody:{fontSize:13,fontWeight:'800',color:'#1769c2'},
  disclaimer:{fontSize:11,color:'#627b96',lineHeight:17},
  empty:{color:'#667b95',fontSize:12},
  timelineRow:{flexDirection:'row',gap:8,alignItems:'stretch'},
  timeColumn:{width:52,alignItems:'center',gap:5,paddingTop:11},
  timeLabel:{fontSize:11,fontWeight:'800',color:'#46627f'},
  dot:{width:8,height:8,borderRadius:4,backgroundColor:'#1769c2'},
  dotTentative:{backgroundColor:'#c79a36'},
  line:{flex:1,width:2,minHeight:10,backgroundColor:'#e3eaf2'},
  freeCard:{flex:1,backgroundColor:'#f3f8f5',borderRadius:12,padding:12,
    borderWidth:1,borderColor:'#dae9df',gap:5},
  freeTitle:{fontSize:13,fontWeight:'800',color:'#26734d'},
  freeDetail:{fontSize:11,color:'#53786c'},
  gapButton57:{gap:5,minHeight:52,justifyContent:'center'},
  gapButtonSelected57:{borderBottomWidth:1,borderBottomColor:'#c0ddcb',paddingBottom:9},
  gapUnavailable57:{opacity:0.76},
  gapHint57:{fontSize:11,fontWeight:'800',color:'#257a53'},
  gapOptions57:{gap:9,paddingTop:5},
  gapOptionsHeading57:{fontSize:11,fontWeight:'700',color:'#4d7562'},
  gapSlots57:{flexDirection:'row',flexWrap:'wrap',gap:7},
  gapSlot57:{minHeight:45,flexGrow:1,minWidth:108,
    paddingHorizontal:11,paddingVertical:8,borderRadius:10,
    borderColor:'#aed6bd',borderWidth:1,backgroundColor:'#fff',
    justifyContent:'center',gap:3},
  gapSlotText57:{fontSize:13,fontWeight:'800',color:'#176342'},
  gapSlotAction57:{fontSize:10,fontWeight:'800',color:'#28805a'},
  gapPageRow57:{flexDirection:'row',justifyContent:'space-between',gap:8},
  gapPage57:{flex:1,minHeight:40,alignItems:'center',justifyContent:'center',
    backgroundColor:'#e2f2e8',borderRadius:9},
  gapPageDisabled57:{opacity:0.35},
  gapPageText57:{fontSize:12,fontWeight:'800',color:'#287456'},
  eventCard:{flex:1,backgroundColor:'#fff',borderWidth:1,borderColor:'#dce6f2',
    borderLeftWidth:3,borderLeftColor:'#1769c2',borderRadius:12,padding:12,gap:6},
  tentativeCard:{borderLeftColor:'#c79a36',backgroundColor:'#fffdf6'},
  eventHeader:{flexDirection:'row',gap:5,alignItems:'flex-start'},
  eventTitle:{fontSize:14,fontWeight:'800',color:'#203a58',flex:1},
  category:{fontSize:10,fontWeight:'700',color:'#486680'},
  eventTime:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  eventLocation:{fontSize:12,color:'#607b96'},
  note:{fontSize:11,color:'#6c7790'},
  saved:{fontSize:11,fontWeight:'700',color:'#a27724'},
  conflict:{fontSize:11,fontWeight:'700',color:'#b27322'},
  open:{fontSize:11,fontWeight:'800',color:'#1769c2'},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  chatShortcut64:{...baseStyles335.chatShortcut64,backgroundColor:NIGHT334.greenSurface},
  chatShortcutText64:{...baseStyles335.chatShortcutText64,color:NIGHT334.greenText},
  summary62:{...baseStyles335.summary62,backgroundColor:NIGHT334.surface},
  summaryTitle62:{...baseStyles335.summaryTitle62,color:NIGHT334.text},
  summaryCount62:{...baseStyles335.summaryCount62,color:NIGHT334.accent},
  summaryBody62:{...baseStyles335.summaryBody62,color:NIGHT334.muted},
  focusTabs62:{...baseStyles335.focusTabs62,backgroundColor:NIGHT334.control},
  focusTabActive62:{...baseStyles335.focusTabActive62,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  focusText62:{...baseStyles335.focusText62,color:NIGHT334.muted},
  focusTextActive62:{...baseStyles335.focusTextActive62,color:NIGHT334.onAccent},
  agendaTitle62:{...baseStyles335.agendaTitle62,color:NIGHT334.text},
  gapToggle62:{...baseStyles335.gapToggle62,backgroundColor:NIGHT334.control},
  gapToggleText62:{...baseStyles335.gapToggleText62,color:NIGHT334.accent},
  summary:{...baseStyles335.summary,backgroundColor:NIGHT334.surface},
  summaryTitle:{...baseStyles335.summaryTitle,color:NIGHT334.text},
  summaryBody:{...baseStyles335.summaryBody,color:NIGHT334.accent},
  disclaimer:{...baseStyles335.disclaimer,color:NIGHT334.muted},
  empty:{...baseStyles335.empty,color:NIGHT334.muted},
  timeLabel:{...baseStyles335.timeLabel,color:NIGHT334.muted},
  dot:{...baseStyles335.dot,backgroundColor:NIGHT334.accent},
  dotTentative:{...baseStyles335.dotTentative,backgroundColor:NIGHT334.noticeText},
  line:{...baseStyles335.line,backgroundColor:NIGHT334.border},
  freeCard:{...baseStyles335.freeCard,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  freeTitle:{...baseStyles335.freeTitle,color:NIGHT334.greenText},
  freeDetail:{...baseStyles335.freeDetail,color:NIGHT334.greenText},
  gapButtonSelected57:{...baseStyles335.gapButtonSelected57,borderBottomColor:NIGHT334.border},
  gapHint57:{...baseStyles335.gapHint57,color:NIGHT334.greenText},
  gapOptionsHeading57:{...baseStyles335.gapOptionsHeading57,color:NIGHT334.greenText},
  gapSlot57:{...baseStyles335.gapSlot57,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  gapSlotText57:{...baseStyles335.gapSlotText57,color:NIGHT334.greenText},
  gapSlotAction57:{...baseStyles335.gapSlotAction57,color:NIGHT334.greenText},
  gapPage57:{...baseStyles335.gapPage57,backgroundColor:NIGHT334.greenSurface},
  gapPageText57:{...baseStyles335.gapPageText57,color:NIGHT334.greenText},
  eventCard:{...baseStyles335.eventCard,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderLeftColor:NIGHT334.accent},
  tentativeCard:{...baseStyles335.tentativeCard,backgroundColor:NIGHT334.notice,borderLeftColor:NIGHT334.noticeText},
  eventTitle:{...baseStyles335.eventTitle,color:NIGHT334.text},
  category:{...baseStyles335.category,color:NIGHT334.muted},
  eventTime:{...baseStyles335.eventTime,color:NIGHT334.accent},
  eventLocation:{...baseStyles335.eventLocation,color:NIGHT334.muted},
  note:{...baseStyles335.note,color:NIGHT334.muted},
  saved:{...baseStyles335.saved,color:NIGHT334.noticeText},
  conflict:{...baseStyles335.conflict,color:NIGHT334.noticeText},
  open:{...baseStyles335.open,color:NIGHT334.accent},
})};
