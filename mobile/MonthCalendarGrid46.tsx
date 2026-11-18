import React, { useState } from 'react';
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

const styles=StyleSheet.create({
  panel:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dfe9f4',borderRadius:16,padding:11,gap:8},
  heading:{fontSize:14,fontWeight:'800',color:'#203a58'},
  monthHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  nav:{width:42,height:42,alignItems:'center',justifyContent:'center',borderRadius:11,backgroundColor:'#eaf2fc'},
  navText:{fontSize:27,fontWeight:'600',color:'#1769c2'},
  disabled:{opacity:.32},
  monthTitle:{fontSize:16,fontWeight:'800',color:'#203a58'},
  daysRow:{flexDirection:'row',flexWrap:'wrap'},
  cell:{width:'14.2857%',height:45,alignItems:'center',justifyContent:'center'},
  weekday:{fontSize:11,fontWeight:'700',color:'#6c8098'},
  dayButton:{width:37,height:40,borderRadius:11,alignItems:'center',justifyContent:'center'},
  today:{borderWidth:1,borderColor:'#1769c2'},
  selected:{backgroundColor:'#1769c2'},
  dayText:{fontSize:13,fontWeight:'700',color:'#2a405a'},
  selectedText:{color:'#fff'},
  dot:{width:5,height:5,borderRadius:3,backgroundColor:'#27a77a',marginTop:1},
  selectedDot:{backgroundColor:'#fff'},
  countDot:{minWidth:17,height:14,paddingHorizontal:2,borderRadius:7,
    backgroundColor:'#e3f3eb',alignItems:'center',justifyContent:'center'},
  conflictDot:{backgroundColor:'#f9ddab'},
  selectedCountDot:{backgroundColor:'#fff'},
  countText:{fontSize:9,fontWeight:'800',color:'#28734e',lineHeight:11},
  selectedCountText:{color:'#1769c2'},
  caption:{textAlign:'center',fontSize:10,color:'#8998a9'},
});
