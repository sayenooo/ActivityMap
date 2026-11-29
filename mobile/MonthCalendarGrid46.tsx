import React, { useState } from 'react';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { localDayKey, monthCalendarDays, shiftCalendarMonth } from './activityMapCalendar46';

type Props = {
  selectedKey: string;
  onSelect: (key: string) => void;
  minKey?: string;
  maxKey?: string;
  markedKeys?: readonly string[];
  /** Smart Calendar v48.0: counts of user's known plans by local day. */
  dayCounts?: Readonly<Record<string, number>>;
  conflictKeys?: readonly string[];
  title?: string;
  onMonthChange?: (monthKey: string) => void;
};

/** Shared ActivityMap Calendar v46.0: tap a date in a native-looking month grid. */
export default function MonthCalendarGrid46({
  selectedKey, onSelect, minKey, maxKey, markedKeys = [], dayCounts, conflictKeys = [],
  title, onMonthChange,
}: Props) {
  const selected = selectedKey ? new Date(selectedKey + 'T12:00:00') : new Date();
  const [month,setMonth] = useState(() => new Date(
    Number.isFinite(selected.getTime()) ? selected.getFullYear() : new Date().getFullYear(),
    Number.isFinite(selected.getTime()) ? selected.getMonth() : new Date().getMonth(),1));
  const nowKey = localDayKey(Date.now());
  const monthKey = localDayKey(month).slice(0,7);
  const prevMonth=shiftCalendarMonth(month,-1), nextMonth=shiftCalendarMonth(month,1);
  const canPrev=!minKey || localDayKey(new Date(prevMonth.getFullYear(),prevMonth.getMonth()+1,0))>=minKey;
  const canNext=!maxKey || localDayKey(nextMonth)<=maxKey;
  const marked=new Set(markedKeys);
  const conflicts=new Set(conflictKeys);
  const days=monthCalendarDays(month);
  return <View style={styles.panel}>
    {!!title && <Text style={styles.heading}>{title}</Text>}
    <View style={styles.monthKicker112}>
      <Text style={styles.monthKickerText112}>YOUR MONTH</Text>
      <View style={styles.monthKickerLine112}/>
    </View>
    <View style={styles.monthHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous month"
        disabled={!canPrev} style={[styles.nav,!canPrev&&styles.disabled]}
        onPress={()=>{setMonth(prevMonth);onMonthChange?.(localDayKey(prevMonth).slice(0,7));}}>
        <Text style={styles.navText}>‹</Text>
      </Pressable>
      <Text style={styles.monthTitle}>
        {month.toLocaleString('en-US',{month:'long',year:'numeric'})}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next month"
        disabled={!canNext} style={[styles.nav,!canNext&&styles.disabled]}
        onPress={()=>{setMonth(nextMonth);onMonthChange?.(localDayKey(nextMonth).slice(0,7));}}>
        <Text style={styles.navText}>›</Text>
      </Pressable>
    </View>
    <View style={styles.daysRow}>
      {['M','T','W','T','F','S','S'].map((day,i)=><View key={i} style={styles.cell}>
        <Text style={styles.weekday}>{day}</Text>
      </View>)}
    </View>
    <View style={styles.daysRow}>
      {days.map((day,i)=>{
        const disabled=!day.inMonth || (!!minKey&&day.key<minKey) || (!!maxKey&&day.key>maxKey);
        const isSelected=day.key!=='' && selectedKey===day.key;
        const isToday=day.key===nowKey;
        const isMarked=marked.has(day.key);
        const count=Math.max(0,dayCounts?.[day.key] ?? 0);
        const hasConflict=conflicts.has(day.key);
        return <View key={i} style={styles.cell}>
          {day.inMonth && <Pressable accessibilityRole="button"
            accessibilityLabel={`Select ${day.key}`}
            accessibilityHint={hasConflict ? 'Overlapping scheduled events' :
              count > 0 ? `${count} activities planned` : undefined}
            accessibilityState={{selected:isSelected,disabled}}
            disabled={disabled} onPress={()=>onSelect(day.key)}
            style={[styles.dayButton,isSelected&&styles.selected,isToday&&!isSelected&&styles.today,
              disabled&&styles.disabled]}>
            <Text style={[styles.dayText,isSelected&&styles.selectedText]}>{day.day}</Text>
            {count > 0 ? <View style={[styles.countDot,
              hasConflict&&styles.conflictDot,isSelected&&styles.selectedCountDot]}>
              <Text style={[styles.countText,isSelected&&styles.selectedCountText]}>
                {hasConflict ? '!' : count > 9 ? '9+' : String(count)}
              </Text>
            </View> : isMarked && <View style={[styles.dot,isSelected&&styles.selectedDot]}/>}
          </Pressable>}
        </View>;
      })}
    </View>
    <Text style={styles.caption}>
      {monthKey} · Dates use your phone's local timezone
    </Text>
  </View>;
}

const baseStyles335=StyleSheet.create({
  panel:{backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border,
    borderRadius:23,padding:11,gap:11},
  heading:{fontSize:15,fontWeight:'900',color:AM108.ink},
  monthKicker112:{flexDirection:'row',alignItems:'center',gap:9},
  monthKickerText112:{fontSize:9,fontWeight:'900',color:AM108.primary,
    letterSpacing:1.3},
  monthKickerLine112:{flex:1,height:1,backgroundColor:AM108.border},
  monthHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',
    gap:8,paddingBottom:5},
  nav:{width:44,height:44,alignItems:'center',justifyContent:'center',
    borderRadius:14,backgroundColor:AM108.primarySoft},
  navText:{fontSize:27,fontWeight:'800',color:AM108.primaryDark},
  disabled:{opacity:.32},
  monthTitle:{fontSize:18,fontWeight:'900',color:AM108.ink,
    letterSpacing:-.35,textAlign:'center',flex:1},
  daysRow:{flexDirection:'row',flexWrap:'wrap'},
  cell:{width:'14.2857%',height:49,alignItems:'center',justifyContent:'center'},
  weekday:{fontSize:11,fontWeight:'900',color:AM108.muted},
  dayButton:{width:'100%',maxWidth:43,minHeight:45,borderRadius:13,
    alignItems:'center',justifyContent:'center',gap:1},
  today:{borderWidth:1.5,borderColor:AM108.primary},
  selected:{backgroundColor:AM108.ink},
  dayText:{fontSize:13,fontWeight:'900',color:AM108.ink},
  selectedText:{color:'#FFFFFF'},
  dot:{width:6,height:6,borderRadius:3,backgroundColor:AM108.teal,marginTop:1},
  selectedDot:{backgroundColor:AM108.lime},
  countDot:{minWidth:18,minHeight:15,paddingHorizontal:3,borderRadius:8,
    backgroundColor:AM108.mint,alignItems:'center',justifyContent:'center'},
  conflictDot:{backgroundColor:'#FFE4BA'},
  selectedCountDot:{backgroundColor:AM108.lime},
  countText:{fontSize:9,fontWeight:'900',color:'#176B4B',lineHeight:12},
  selectedCountText:{color:AM108.ink},
  caption:{textAlign:'center',fontSize:10,color:AM108.muted,
    lineHeight:16},
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  panel:{...baseStyles335.panel,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  heading:{...baseStyles335.heading,color:NIGHT334.text},
  monthKickerText112:{...baseStyles335.monthKickerText112,color:NIGHT334.accent},
  monthKickerLine112:{...baseStyles335.monthKickerLine112,backgroundColor:NIGHT334.border},
  nav:{...baseStyles335.nav,backgroundColor:NIGHT334.control},
  navText:{...baseStyles335.navText,color:NIGHT334.accent},
  monthTitle:{...baseStyles335.monthTitle,color:NIGHT334.text},
  weekday:{...baseStyles335.weekday,color:NIGHT334.muted},
  today:{...baseStyles335.today,borderColor:NIGHT334.accent},
  selected:{...baseStyles335.selected,backgroundColor:NIGHT334.accent},
  dayText:{...baseStyles335.dayText,color:NIGHT334.text},
  selectedText:{...baseStyles335.selectedText,color:NIGHT334.onAccent},
  dot:{...baseStyles335.dot,backgroundColor:NIGHT334.greenText},
  selectedDot:{...baseStyles335.selectedDot,backgroundColor:NIGHT334.onAccent},
  countDot:{...baseStyles335.countDot,backgroundColor:NIGHT334.greenSurface},
  conflictDot:{...baseStyles335.conflictDot,backgroundColor:NIGHT334.notice},
  selectedCountDot:{...baseStyles335.selectedCountDot,backgroundColor:NIGHT334.surface},
  countText:{...baseStyles335.countText,color:NIGHT334.greenText},
  selectedCountText:{...baseStyles335.selectedCountText,color:NIGHT334.accent},
  caption:{...baseStyles335.caption,color:NIGHT334.muted},
})};
