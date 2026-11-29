import {NIGHT334} from './activityMapTheme108';
import React,{useEffect,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {buildCalendarHourGrid58} from './hourGridModel58';
import {CALENDAR_DURATIONS59} from './calendarDuration59';
import type {CalendarDuration59} from './calendarDuration59';
import type {CalendarEntry} from './activityMapCalendar46';
import type {MyEventActivity} from './myEvents';

type Props={
  entries:readonly CalendarEntry<MyEventActivity>[];
  dayKey:string;
  now:number;
  schedulesReady:boolean;
  onCreateAt?:(minutes:number)=>void;
  onCreateWithDuration59?:(minutes:number,durationMinutes:CalendarDuration59)=>void;
  initialDuration61?:CalendarDuration59;
  onDurationChange61?:(duration:CalendarDuration59)=>void;
};

/** V58 compact 08–22 half-hour grid; tap a start, then explicitly confirm. */
export default function CalendarHourGrid58({
  entries,dayKey,now,schedulesReady,onCreateAt,onCreateWithDuration59,
  initialDuration61=120,onDurationChange61,
}:Props){
  const [durationMinutes,setDurationMinutes]=useState<CalendarDuration59>(initialDuration61);
  const [expanded,setExpanded]=useState(true);
  const [selectedStart,setSelectedStart]=useState<number|null>(null);
  const [expired,setExpired]=useState(false);
  useEffect(()=>{
    setDurationMinutes(initialDuration61);
    setSelectedStart(null);
    setExpired(false);
  },[initialDuration61]);
  // Never label unverified organizer time as available.
  const model=schedulesReady?buildCalendarHourGrid58(entries,dayKey,now,durationMinutes):
    {rows:[],choices:[]};
  const chosen=model.choices.find(choice=>choice.startMinutes===selectedStart)??null;
  const interactive=schedulesReady&&!!onCreateAt;

  function confirm(){
    if(!interactive||!chosen)return;
    // Date.now() instead of rendered now: validation can expire while the
    // user is reading the page. The existing organizer handoff checks again.
    const latest=durationMinutes===120?
      buildCalendarHourGrid58(entries,dayKey,Date.now()):
      buildCalendarHourGrid58(entries,dayKey,Date.now(),durationMinutes);
    if(!latest.choices.some(choice=>choice.startMinutes===chosen.startMinutes)){
      setSelectedStart(null);
      setExpired(true);
      return;
    }
    setExpired(false);
    // v55–v58 keep the established two-hour route without mutation.
    if(durationMinutes===120)onCreateAt?.(chosen.startMinutes);
    else onCreateWithDuration59?.(chosen.startMinutes,durationMinutes);
  }
  return <View style={styles.container58}>
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle hourly calendar grid"
      accessibilityState={{expanded}}
      onPress={()=>setExpanded(value=>!value)} style={styles.header58}>
      <View style={styles.headerCopy58}>
        <Text style={styles.heading58}>Time grid · 08:00–22:00</Text>
        <Text style={styles.subtitle58}>
          Tap a free start · choose 30 min to 4 hours
        </Text>
      </View>
      <Text style={styles.chevron58}>{expanded?'Hide ▴':'Show ▾'}</Text>
    </Pressable>
    {expanded&&<>
      <View style={styles.legend58}>
        <Text style={styles.legendFree58}>● Free start</Text>
        <Text style={styles.legendBusy58}>● Booked</Text>
        <Text style={styles.legendTentative58}>★ Saved = tentative</Text>
      </View>
      <Text style={styles.durationLabel59}>Duration · choose before selecting a start</Text>
      <View style={styles.durationOptions59}>
        {CALENDAR_DURATIONS59.map(option=>
          <Pressable key={option.minutes} accessibilityRole="button"
            accessibilityLabel={`Duration ${option.label}`}
            accessibilityState={{selected:durationMinutes===option.minutes}}
            onPress={()=>{
              setDurationMinutes(option.minutes);
              onDurationChange61?.(option.minutes);
              setSelectedStart(null);
              setExpired(false);
            }}
            style={[styles.durationChip59,
              durationMinutes===option.minutes&&styles.durationActive59]}>
            <Text style={[styles.durationChipText59,
              durationMinutes===option.minutes&&styles.durationActiveText59]}>
              {option.label}
            </Text>
          </Pressable>)}
      </View>
      {!schedulesReady ? <Text style={styles.waiting58}>
        Loading your organized events before offering time slots…
      </Text> : model.rows.length===0 ? <Text style={styles.waiting58}>
        No valid day to display.
      </Text> : <>
        <View style={styles.hourRows58}>
          {model.rows.map(row=>
            <View key={row.hourLabel} style={styles.hourRow58}>
              <Text style={styles.hourLabel58}>{row.hourLabel}</Text>
              {row.cells.map(cell=>{
                const canTap=interactive&&!!cell.choice&&
                  (durationMinutes===120||!!onCreateWithDuration59);
                const selected=!!chosen&&cell.minutes===chosen.startMinutes;
                const inBlock=!!chosen&&cell.minutes>=chosen.startMinutes&&
                  (durationMinutes===120?
                    cell.minutes<chosen.startMinutes+120:
                    cell.minutes<chosen.startMinutes+durationMinutes);
                const statusLabel=selected?'Start ✓':
                  inBlock?'Selected block':
                  cell.status==='busy'?'Booked':
                  cell.status==='available'?cell.saved?'Free · ★':'Free start':
                  cell.status==='end-only'?'End only':
                  cell.status==='past'?'Past':'No room';
                return <Pressable key={cell.minutes} accessibilityRole="button"
                  accessibilityLabel={`${cell.label}: ${statusLabel}`}
                  accessibilityHint={canTap?
                    `Select a ${durationMinutes}-minute activity starting at ${cell.label}`:
                    'This half-hour has no eligible two-hour start'}
                  accessibilityState={{disabled:!canTap,selected}}
                  disabled={!canTap}
                  onPress={()=>{setSelectedStart(cell.minutes);setExpired(false);}}
                  style={[styles.cell58,
                    cell.status==='busy'&&styles.busy58,
                    cell.status==='available'&&styles.available58,
                    !canTap&&cell.status!=='busy'&&styles.inactive58,
                    inBlock&&styles.inBlock58,
                    selected&&styles.start58]}>
                  <Text style={[styles.cellTime58,
                    cell.status==='busy'&&styles.busyText58,
                    inBlock&&styles.blockText58,
                    selected&&styles.selectedText58]}>{cell.label}</Text>
                  <Text numberOfLines={1} style={[styles.cellStatus58,
                    cell.status==='busy'&&styles.busyText58,
                    inBlock&&styles.blockText58,
                    selected&&styles.selectedText58]}>{statusLabel}</Text>
                </Pressable>;
              })}
            </View>)}
        </View>
        {chosen ? <View style={styles.confirmPanel58}>
          <View style={styles.confirmCopy58}>
            <Text style={styles.confirmTitle58}>Selected · {chosen.timeLabel}</Text>
            <Text style={styles.confirmDetail58}>
              Highlights {durationMinutes/30} half-hour blocks. Review before creating.
            </Text>
          </View>
          <Pressable accessibilityRole="button"
            accessibilityLabel={`Create activity ${chosen.timeLabel}`}
            accessibilityHint="Opens the unpublished organizer draft"
            onPress={confirm} style={styles.confirmButton58}>
            <Text style={styles.confirmText58}>Create ›</Text>
          </Pressable>
        </View> : <Text style={styles.prompt58}>
          {onCreateAt?'Select a green start above to preview your event.':
            'This calendar is currently read-only.'}
        </Text>}
        {expired&&<Text style={styles.expired58}>
          That start time is no longer valid. Choose another green slot.
        </Text>}
        <Text style={styles.footnote58}>
          Only confirmed ActivityMap joined / organized events count as booked.
          Saved ★ and other calendars do not block this grid.
        </Text>
      </>}
    </>}
  </View>;
}

const baseStyles335=StyleSheet.create({
  container58:{borderRadius:14,backgroundColor:'#fff',borderWidth:1,
    borderColor:'#d9e5ef',padding:11,gap:10},
  header58:{flexDirection:'row',alignItems:'center',gap:8,minHeight:45},
  headerCopy58:{flex:1,gap:3},
  heading58:{fontSize:15,fontWeight:'800',color:'#203b59'},
  subtitle58:{fontSize:11,color:'#677f94'},
  chevron58:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  legend58:{flexDirection:'row',flexWrap:'wrap',gap:11},
  legendFree58:{fontSize:10,fontWeight:'700',color:'#238059'},
  legendBusy58:{fontSize:10,fontWeight:'700',color:'#b7633e'},
  legendTentative58:{fontSize:10,fontWeight:'700',color:'#96762f'},
  durationLabel59:{fontSize:12,fontWeight:'800',color:'#284b6e'},
  durationOptions59:{flexDirection:'row',flexWrap:'wrap',gap:6},
  durationChip59:{borderWidth:1,borderColor:'#cddde9',backgroundColor:'#f6f9fc',
    borderRadius:10,paddingHorizontal:11,minHeight:42,justifyContent:'center'},
  durationActive59:{backgroundColor:'#1769c2',borderColor:'#1769c2'},
  durationChipText59:{fontSize:12,fontWeight:'700',color:'#375573'},
  durationActiveText59:{color:'#fff'},
  waiting58:{fontSize:12,color:'#6d7f95',paddingVertical:10},
  hourRows58:{gap:3},
  hourRow58:{flexDirection:'row',alignItems:'stretch',gap:6,minHeight:43},
  hourLabel58:{width:44,textAlign:'right',paddingTop:11,paddingRight:2,
    fontSize:11,fontWeight:'800',color:'#708398'},
  cell58:{flex:1,alignItems:'center',justifyContent:'center',gap:2,
    borderRadius:8,borderWidth:1,borderColor:'#e5ebf2',
    backgroundColor:'#f6f8fb',paddingHorizontal:3,minHeight:43},
  available58:{backgroundColor:'#e8f6ed',borderColor:'#bbdfca'},
  busy58:{backgroundColor:'#f9e9e5',borderColor:'#edc7bb'},
  inactive58:{opacity:0.78},
  inBlock58:{backgroundColor:'#dfedff',borderColor:'#a8c7f0'},
  start58:{backgroundColor:'#1769c2',borderColor:'#1769c2'},
  cellTime58:{fontSize:12,fontWeight:'800',color:'#25405d'},
  cellStatus58:{fontSize:10,color:'#537b68',fontWeight:'700'},
  busyText58:{color:'#a25d43'},
  blockText58:{color:'#1d4d8b'},
  selectedText58:{color:'#fff'},
  confirmPanel58:{flexDirection:'row',gap:9,alignItems:'center',
    backgroundColor:'#eaf3ff',borderRadius:10,padding:10},
  confirmCopy58:{flex:1,gap:3},
  confirmTitle58:{fontSize:13,fontWeight:'800',color:'#1d4d8b'},
  confirmDetail58:{fontSize:10,color:'#506f91'},
  confirmButton58:{backgroundColor:'#1769c2',paddingHorizontal:15,
    minHeight:43,alignItems:'center',justifyContent:'center',borderRadius:9},
  confirmText58:{fontWeight:'800',color:'#fff',fontSize:13},
  prompt58:{fontSize:11,color:'#6c8092',paddingVertical:3},
  expired58:{fontSize:11,fontWeight:'800',color:'#ad5238'},
  footnote58:{fontSize:10,color:'#718497',lineHeight:16},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  container58:{...baseStyles335.container58,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  heading58:{...baseStyles335.heading58,color:NIGHT334.text},
  subtitle58:{...baseStyles335.subtitle58,color:NIGHT334.muted},
  chevron58:{...baseStyles335.chevron58,color:NIGHT334.accent},
  legendFree58:{...baseStyles335.legendFree58,color:NIGHT334.greenText},
  legendBusy58:{...baseStyles335.legendBusy58,color:NIGHT334.dangerText},
  legendTentative58:{...baseStyles335.legendTentative58,color:NIGHT334.noticeText},
  durationLabel59:{...baseStyles335.durationLabel59,color:NIGHT334.text},
  durationChip59:{...baseStyles335.durationChip59,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  durationActive59:{...baseStyles335.durationActive59,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  durationChipText59:{...baseStyles335.durationChipText59,color:NIGHT334.muted},
  durationActiveText59:{...baseStyles335.durationActiveText59,color:NIGHT334.onAccent},
  waiting58:{...baseStyles335.waiting58,color:NIGHT334.muted},
  hourLabel58:{...baseStyles335.hourLabel58,color:NIGHT334.muted},
  cell58:{...baseStyles335.cell58,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  available58:{...baseStyles335.available58,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  busy58:{...baseStyles335.busy58,backgroundColor:NIGHT334.dangerSurface,borderColor:NIGHT334.dangerText},
  inBlock58:{...baseStyles335.inBlock58,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.accent},
  start58:{...baseStyles335.start58,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  cellTime58:{...baseStyles335.cellTime58,color:NIGHT334.text},
  cellStatus58:{...baseStyles335.cellStatus58,color:NIGHT334.greenText},
  busyText58:{...baseStyles335.busyText58,color:NIGHT334.dangerText},
  blockText58:{...baseStyles335.blockText58,color:NIGHT334.accent},
  selectedText58:{...baseStyles335.selectedText58,color:NIGHT334.onAccent},
  confirmPanel58:{...baseStyles335.confirmPanel58,backgroundColor:NIGHT334.control},
  confirmTitle58:{...baseStyles335.confirmTitle58,color:NIGHT334.text},
  confirmDetail58:{...baseStyles335.confirmDetail58,color:NIGHT334.muted},
  confirmButton58:{...baseStyles335.confirmButton58,backgroundColor:NIGHT334.accent},
  confirmText58:{...baseStyles335.confirmText58,color:NIGHT334.onAccent},
  prompt58:{...baseStyles335.prompt58,color:NIGHT334.muted},
  expired58:{...baseStyles335.expired58,color:NIGHT334.dangerText},
  footnote58:{...baseStyles335.footnote58,color:NIGHT334.muted},
})};
