import React,{useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {buildCalendarHourGrid58} from './calendarHourGrid58';
import type {CalendarEntry} from './activityMapCalendar46';
import type {MyEventActivity} from './myEvents';

type Props={
  entries:readonly CalendarEntry<MyEventActivity>[];
  dayKey:string;
  now:number;
  schedulesReady:boolean;
  onCreateAt?:(minutes:number)=>void;
};

/** V58 compact 08–22 half-hour grid; tap a start, then explicitly confirm. */
export default function CalendarHourGrid58({
  entries,dayKey,now,schedulesReady,onCreateAt,
}:Props){
  const [expanded,setExpanded]=useState(true);
  const [selectedStart,setSelectedStart]=useState<number|null>(null);
  const [expired,setExpired]=useState(false);
  // Never label unverified organizer time as available.
  const model=schedulesReady?buildCalendarHourGrid58(entries,dayKey,now):
    {rows:[],choices:[]};
  const chosen=model.choices.find(choice=>choice.startMinutes===selectedStart)??null;
  const interactive=schedulesReady&&!!onCreateAt;

  function confirm(){
    if(!interactive||!chosen)return;
    // Date.now() instead of rendered now: validation can expire while the
    // user is reading the page. The existing organizer handoff checks again.
    const latest=buildCalendarHourGrid58(entries,dayKey,Date.now());
    if(!latest.choices.some(choice=>choice.startMinutes===chosen.startMinutes)){
      setSelectedStart(null);
      setExpired(true);
      return;
    }
    setExpired(false);
    onCreateAt?.(chosen.startMinutes);
  }
  return <View style={styles.container58}>
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle hourly calendar grid"
      accessibilityState={{expanded}}
      onPress={()=>setExpanded(value=>!value)} style={styles.header58}>
      <View style={styles.headerCopy58}>
        <Text style={styles.heading58}>Time grid · 08:00–22:00</Text>
        <Text style={styles.subtitle58}>
          Tap a free start · 2-hour activity · 30-minute steps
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
                const canTap=interactive&&!!cell.choice;
                const selected=!!chosen&&cell.minutes===chosen.startMinutes;
                const inBlock=!!chosen&&cell.minutes>=chosen.startMinutes&&
                  cell.minutes<chosen.startMinutes+120;
                const statusLabel=selected?'Start ✓':
                  inBlock?'2h block':
                  cell.status==='busy'?'Booked':
                  cell.status==='available'?cell.saved?'Free · ★':'Free start':
                  cell.status==='end-only'?'End only':
                  cell.status==='past'?'Past':'No 2h slot';
                return <Pressable key={cell.minutes} accessibilityRole="button"
                  accessibilityLabel={`${cell.label}: ${statusLabel}`}
                  accessibilityHint={canTap?
                    `Select a two-hour activity starting at ${cell.label}`:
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
              Highlights four 30-minute blocks. Review before creating.
            </Text>
          </View>
          <Pressable accessibilityRole="button"
            accessibilityLabel={`Create activity ${chosen.timeLabel}`}
            accessibilityHint="Opens the unpublished organizer draft"
            onPress={confirm} style={styles.confirmButton58}>
            <Text style={styles.confirmText58}>Create ›</Text>
          </Pressable>
        </View> : <Text style={styles.prompt58}>
          {onCreateAt?'Select a green start above to preview a 2-hour event.':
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

const styles=StyleSheet.create({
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
