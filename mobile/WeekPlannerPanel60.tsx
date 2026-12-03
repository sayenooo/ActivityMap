import {NIGHT334} from './activityMapTheme108';
import React,{useEffect,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {calendarWeekAvailability60} from './weekAvailability60';
import {CALENDAR_DURATIONS59} from './calendarDuration59';
import type {CalendarDuration59} from './calendarDuration59';
import type {CalendarEntry} from './activityMapCalendar46';
import type {MyEventActivity} from './myEvents';

type Props={
  entries:readonly CalendarEntry<MyEventActivity>[];
  selectedDayKey:string;
  now:number;
  schedulesReady:boolean;
  onSelectDay:(dayKey:string)=>void;
  onCreateTwoHours?:(dayKey:string,startMinutes:number)=>void;
  onCreateDuration?:(dayKey:string,startMinutes:number,durationMinutes:number)=>void;
  initialDuration61?:CalendarDuration59;
  onDurationChange61?:(duration:CalendarDuration59)=>void;
};

type Pending60={dayKey:string;startMinutes:number};
const periodTitle=(weekday:string,day:number)=>weekday+' '+day;

/** Weekly Planner v60: show real in-app free starts for all seven days. */
export default function WeekPlannerPanel60({
  entries,selectedDayKey,now,schedulesReady,
  onSelectDay,onCreateTwoHours,onCreateDuration,
  initialDuration61=120,onDurationChange61,
}:Props){
  const [duration,setDuration]=useState<CalendarDuration59>(initialDuration61);
  const [pending,setPending]=useState<Pending60|null>(null);
  const [expired,setExpired]=useState(false);
  const [expanded,setExpanded]=useState(true);
  const [expandedDay62,setExpandedDay62]=useState<string|null>(selectedDayKey);
  useEffect(()=>{
    setExpandedDay62(selectedDayKey);
    setPending(null);
    setExpired(false);
  },[selectedDayKey]);
  useEffect(()=>{
    setDuration(initialDuration61);
    setPending(null);
    setExpired(false);
  },[initialDuration61]);
  const model=schedulesReady?
    calendarWeekAvailability60(entries,selectedDayKey,now,duration):null;
  const selectedDay=model?.days.find(day=>day.dayKey===pending?.dayKey);
  const chosen=selectedDay?.periods.map(period=>period.first)
    .find(choice=>choice?.startMinutes===pending?.startMinutes)??null;
  const canCreate=duration===120?!!onCreateTwoHours:!!onCreateDuration;

  function confirm(){
    if(!schedulesReady||!canCreate||!pending||!chosen)return;
    // A weekly preview can become obsolete while the user is reading it.
    // Require the same choice to be valid at the actual tap time.
    const fresh=calendarWeekAvailability60(
      entries,selectedDayKey,Date.now(),duration);
    const stillValid=fresh.days.some(day=>day.dayKey===pending.dayKey&&
      day.periods.some(period=>
        period.first?.startMinutes===pending.startMinutes));
    if(!stillValid){
      setPending(null);
      setExpired(true);
      return;
    }
    setExpired(false);
    onSelectDay(pending.dayKey);
    if(duration===120)onCreateTwoHours?.(pending.dayKey,pending.startMinutes);
    else onCreateDuration?.(pending.dayKey,pending.startMinutes,duration);
  }

  return <View style={styles.panel60}>
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle weekly availability"
      accessibilityState={{expanded}}
      onPress={()=>setExpanded(current=>!current)} style={styles.header60}>
      <View style={styles.headerCopy60}>
        <Text style={styles.title60}>Weekly free time</Text>
        <Text style={styles.subtitle60}>Compare all 7 days · ActivityMap only</Text>
      </View>
      <Text style={styles.toggle60}>{expanded?'Hide ▴':'Show ▾'}</Text>
    </Pressable>
    {expanded&&<>
      <Text style={styles.durationTitle60}>Event duration</Text>
      <View style={styles.durationRow60}>
        {CALENDAR_DURATIONS59.map(option=>
          <Pressable key={option.minutes} accessibilityRole="button"
            accessibilityLabel={`Week duration ${option.label}`}
            accessibilityState={{selected:duration===option.minutes}}
            onPress={()=>{
              setDuration(option.minutes);
              onDurationChange61?.(option.minutes);
              setPending(null);
              setExpired(false);
            }}
            style={[styles.durationChip60,
              duration===option.minutes&&styles.durationActive60]}>
            <Text style={[styles.durationText60,
              duration===option.minutes&&styles.durationTextActive60]}>
              {option.label}
            </Text>
          </Pressable>)}
      </View>
      {!schedulesReady?<Text style={styles.info60}>
        Checking your organized events before showing free starts…
      </Text>:!model||model.days.length!==7?<Text style={styles.info60}>
        Choose a valid calendar week.
      </Text>:<>
        <Text style={styles.overview60}>
          {model.daysWithStarts} of 7 days with eligible starts
          {' · '}{model.totalStarts} possible start times
        </Text>
        <View style={styles.periodLegend60}>
          <Text style={styles.legend60}>Morning 08–12</Text>
          <Text style={styles.legend60}>Afternoon 12–17</Text>
          <Text style={styles.legend60}>Evening 17–22</Text>
        </View>
        {model.days.map(day=>{
          const selected=day.dayKey===selectedDayKey;
          const dayExpanded62=expandedDay62===day.dayKey;
          return <View key={day.dayKey}
            style={[styles.dayCard60,selected&&styles.activeDayCard60]}>
            <View style={styles.dayHeader60}>
              <View style={styles.dayDescription60}>
                <Text style={styles.dayTitle60}>
                  {periodTitle(day.weekday,day.day)}
                  {selected?' · Selected':''}
                </Text>
                <Text style={styles.daySub60}>
                  {day.past?'Past day':day.total>0?
                    `${day.total} possible starts`:'No eligible start'}
                  {' · '}{day.bookedCount} booked
                  {day.savedCount>0?` · ${day.savedCount} saved ★`:''}
                </Text>
              </View>
              <Pressable accessibilityRole="button"
                accessibilityLabel={`Expand time periods for ${day.dayKey}`}
                accessibilityState={{expanded:dayExpanded62}}
                onPress={()=>{
                  setExpandedDay62(value=>value===day.dayKey?null:day.dayKey);
                  setPending(null);setExpired(false);
                }} style={styles.expandDay62}>
                <Text style={styles.expandDayText62}>
                  {dayExpanded62?'Less ▴':'Times ▾'}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button"
                accessibilityLabel={`Open day ${day.dayKey}`}
                onPress={()=>{setPending(null);setExpired(false);
                  onSelectDay(day.dayKey);}}
                style={styles.openDay60}>
                <Text style={styles.openDayText60}>View ›</Text>
              </Pressable>
            </View>
            {dayExpanded62&&<View style={styles.periodRow60}>
              {day.periods.map(period=>{
                const active=!!pending&&pending.dayKey===day.dayKey&&
                  pending.startMinutes===period.first?.startMinutes;
                const enabled=canCreate&&!!period.first;
                const firstTime=period.first?.timeLabel.split('–')[0]??'—';
                return <Pressable key={period.key} accessibilityRole="button"
                  accessibilityLabel={`${day.weekday} ${day.day} ${period.label}: ${period.count} starts`}
                  accessibilityHint={enabled?
                    `Preview ${period.first?.timeLabel} event`:
                    'No eligible start in this period'}
                  accessibilityState={{disabled:!enabled,selected:active}}
                  disabled={!enabled}
                  onPress={()=>{
                    if(!period.first)return;
                    setPending({dayKey:day.dayKey,
                      startMinutes:period.first.startMinutes});
                    setExpired(false);
                  }}
                  style={[styles.periodButton60,
                    period.first&&styles.periodFree60,
                    !enabled&&styles.periodDisabled60,
                    active&&styles.periodChosen60]}>
                  <Text style={[styles.periodName60,
                    active&&styles.chosenText60]}>{period.label}</Text>
                  <Text style={[styles.periodCount60,
                    active&&styles.chosenText60]}>
                    {period.count} {period.count===1?'start':'starts'}
                  </Text>
                  <Text style={[styles.periodTime60,
                    active&&styles.chosenText60]}>{firstTime}</Text>
                </Pressable>;
              })}
            </View>}
          </View>;
        })}
        {chosen&&selectedDay?<View style={styles.confirm60}>
          <View style={styles.confirmCopy60}>
            <Text style={styles.confirmTitle60}>
              {periodTitle(selectedDay.weekday,selectedDay.day)}
              {' · '}{chosen.timeLabel}
            </Text>
            <Text style={styles.confirmHint60}>
              Opens an unpublished draft. Review the date and time first.
            </Text>
          </View>
          <Pressable accessibilityRole="button"
            accessibilityLabel={`Create activity ${selectedDay.dayKey} ${chosen.timeLabel}`}
            onPress={confirm} style={styles.confirmButton60}>
            <Text style={styles.confirmButtonText60}>Create ›</Text>
          </Pressable>
        </View>:<Text style={styles.info60}>
          Choose a green period to preview its first eligible start.
          Use View to inspect all times on a day.
        </Text>}
        {expired&&<Text style={styles.expired60}>
          This start is no longer available. Select another green period.
        </Text>}
        <Text style={styles.footnote60}>
          Counts mean eligible starting times, not hours or reservations.
          Only active joined and organized ActivityMap events block time.
          Saved ★ plans and external calendars are not checked for conflicts.
        </Text>
      </>}
    </>}
  </View>;
}

const baseStyles335=StyleSheet.create({
  panel60:{borderRadius:14,borderWidth:1,borderColor:'#d7e2ee',
    backgroundColor:'#fff',padding:11,gap:10},
  header60:{flexDirection:'row',alignItems:'center',minHeight:44,gap:8},
  headerCopy60:{flex:1,gap:3},
  title60:{fontSize:16,fontWeight:'800',color:'#203c5b'},
  subtitle60:{fontSize:11,color:'#667d95'},
  toggle60:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  durationTitle60:{fontSize:12,fontWeight:'800',color:'#375474'},
  durationRow60:{flexDirection:'row',flexWrap:'wrap',gap:6},
  durationChip60:{borderRadius:9,borderWidth:1,borderColor:'#cbdbe9',
    backgroundColor:'#f5f8fc',paddingHorizontal:10,
    minHeight:40,justifyContent:'center'},
  durationActive60:{backgroundColor:'#1769c2',borderColor:'#1769c2'},
  durationText60:{fontSize:11,fontWeight:'800',color:'#41617f'},
  durationTextActive60:{color:'#fff'},
  overview60:{fontSize:12,fontWeight:'800',color:'#1c6f4f'},
  periodLegend60:{flexDirection:'row',gap:5,justifyContent:'space-between'},
  legend60:{fontSize:10,color:'#638099'},
  dayCard60:{borderRadius:11,borderWidth:1,borderColor:'#e3eaf2',
    padding:9,gap:8,backgroundColor:'#fafcff'},
  activeDayCard60:{borderColor:'#aec9e9',backgroundColor:'#f3f8ff'},
  dayHeader60:{flexDirection:'row',gap:7,alignItems:'center'},
  dayDescription60:{flex:1,gap:2},
  dayTitle60:{fontSize:13,fontWeight:'800',color:'#264363'},
  daySub60:{fontSize:10,color:'#68839d'},
  expandDay62:{minHeight:39,minWidth:52,borderRadius:8,
    backgroundColor:'#e8f6ed',justifyContent:'center',alignItems:'center'},
  expandDayText62:{fontSize:11,fontWeight:'800',color:'#227654'},
  openDay60:{minHeight:39,minWidth:54,borderRadius:8,
    backgroundColor:'#e8f0fa',justifyContent:'center',alignItems:'center'},
  openDayText60:{fontSize:11,fontWeight:'800',color:'#2265a7'},
  periodRow60:{flexDirection:'row',gap:6},
  periodButton60:{flex:1,minWidth:0,borderRadius:9,borderWidth:1,
    borderColor:'#e4eaf1',backgroundColor:'#f3f6f9',
    paddingHorizontal:3,paddingVertical:7,minHeight:63,alignItems:'center',
    justifyContent:'center',gap:2},
  periodFree60:{backgroundColor:'#e7f6ed',borderColor:'#b8dfc9'},
  periodDisabled60:{opacity:0.72},
  periodChosen60:{backgroundColor:'#1769c2',borderColor:'#1769c2'},
  periodName60:{fontSize:10,fontWeight:'800',color:'#3f6d60'},
  periodCount60:{fontSize:10,fontWeight:'700',color:'#36775a'},
  periodTime60:{fontSize:12,fontWeight:'800',color:'#1b6a49'},
  chosenText60:{color:'#fff'},
  confirm60:{flexDirection:'row',alignItems:'center',gap:8,
    backgroundColor:'#eaf3ff',padding:10,borderRadius:10},
  confirmCopy60:{flex:1,gap:3},
  confirmTitle60:{fontSize:12,fontWeight:'800',color:'#1c538a'},
  confirmHint60:{fontSize:10,color:'#536e8c'},
  confirmButton60:{minHeight:43,borderRadius:9,
    paddingHorizontal:13,backgroundColor:'#1769c2',
    justifyContent:'center',alignItems:'center'},
  confirmButtonText60:{fontSize:12,color:'#fff',fontWeight:'800'},
  info60:{fontSize:11,color:'#698098',lineHeight:17},
  expired60:{fontSize:11,fontWeight:'800',color:'#aa4e3a'},
  footnote60:{fontSize:10,color:'#73879c',lineHeight:16},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  panel60:{...baseStyles335.panel60,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:18},
  title60:{...baseStyles335.title60,color:NIGHT334.text},
  subtitle60:{...baseStyles335.subtitle60,color:NIGHT334.muted},
  toggle60:{...baseStyles335.toggle60,color:NIGHT334.accent},
  durationTitle60:{...baseStyles335.durationTitle60,color:NIGHT334.text},
  durationChip60:{...baseStyles335.durationChip60,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  durationActive60:{...baseStyles335.durationActive60,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  durationText60:{...baseStyles335.durationText60,color:NIGHT334.muted},
  durationTextActive60:{...baseStyles335.durationTextActive60,color:NIGHT334.onAccent},
  overview60:{...baseStyles335.overview60,color:NIGHT334.greenText},
  legend60:{...baseStyles335.legend60,color:NIGHT334.muted},
  dayCard60:{...baseStyles335.dayCard60,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  activeDayCard60:{...baseStyles335.activeDayCard60,borderColor:NIGHT334.accent,backgroundColor:NIGHT334.selection},
  dayTitle60:{...baseStyles335.dayTitle60,color:NIGHT334.text},
  daySub60:{...baseStyles335.daySub60,color:NIGHT334.muted},
  expandDay62:{...baseStyles335.expandDay62,backgroundColor:NIGHT334.greenSurface},
  expandDayText62:{...baseStyles335.expandDayText62,color:NIGHT334.greenText},
  openDay60:{...baseStyles335.openDay60,backgroundColor:NIGHT334.control},
  openDayText60:{...baseStyles335.openDayText60,color:NIGHT334.accent},
  periodButton60:{...baseStyles335.periodButton60,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  periodFree60:{...baseStyles335.periodFree60,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  periodChosen60:{...baseStyles335.periodChosen60,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  periodName60:{...baseStyles335.periodName60,color:NIGHT334.greenText},
  periodCount60:{...baseStyles335.periodCount60,color:NIGHT334.greenText},
  periodTime60:{...baseStyles335.periodTime60,color:NIGHT334.greenText},
  chosenText60:{...baseStyles335.chosenText60,color:NIGHT334.onAccent},
  confirm60:{...baseStyles335.confirm60,backgroundColor:NIGHT334.control},
  confirmTitle60:{...baseStyles335.confirmTitle60,color:NIGHT334.accent},
  confirmHint60:{...baseStyles335.confirmHint60,color:NIGHT334.muted},
  confirmButton60:{...baseStyles335.confirmButton60,backgroundColor:NIGHT334.accent},
  confirmButtonText60:{...baseStyles335.confirmButtonText60,color:NIGHT334.onAccent},
  info60:{...baseStyles335.info60,color:NIGHT334.muted},
  expired60:{...baseStyles335.expired60,color:NIGHT334.dangerText},
  footnote60:{...baseStyles335.footnote60,color:NIGHT334.muted},
})};
