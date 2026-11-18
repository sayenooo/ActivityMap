import React from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {buildDayTimeline51,timelineDuration51} from './calendarDayTimeline51';
import type {CalendarEntry} from './activityMapCalendar46';
import type {MyEventActivity} from './myEvents';

type Props={
  entries:readonly CalendarEntry<MyEventActivity>[];
  dayKey:string;
  overlapIds:readonly string[];
  onOpen:(id:string)=>void;
};

/** v51: compact time-based agenda for the authenticated My Calendar. */
export default function DayTimelinePanel51({entries,dayKey,overlapIds,onOpen}:Props){
  const timeline=buildDayTimeline51(entries,dayKey);
  return <View style={styles.section}>
    <View style={styles.summary}>
      <Text style={styles.summaryTitle}>Day timeline · {timeline.planningWindowLabel}</Text>
      <Text style={styles.summaryBody}>
        {timelineDuration51(timeline.unbookedMinutes)} with no confirmed ActivityMap event
      </Text>
      <Text style={styles.disclaimer}>
        Only joined/organized activities count as booked. Saved plans don't block time.
        Your other calendars and commitments aren't checked.
      </Text>
    </View>
    {timeline.rows.length===0 ? <Text style={styles.empty}>No valid day selected.</Text> :
      timeline.rows.map((row,index)=>row.type==='gap' ?
        <View key={`gap-${row.startMs}-${index}`} style={styles.timelineRow}>
          <View style={styles.timeColumn}>
            <Text style={styles.timeLabel}>{new Date(row.startMs).toLocaleTimeString('en-GB',
              {hour:'2-digit',minute:'2-digit',hour12:false})}</Text>
            <View style={styles.line}/>
          </View>
          <View style={styles.freeCard}>
            <Text style={styles.freeTitle}>Free on ActivityMap · {timelineDuration51(row.minutes)}</Text>
            <Text style={styles.freeDetail}>{row.timeLabel} · No confirmed activity</Text>
          </View>
        </View> :
        <View key={`event-${row.entry.activity.id}`} style={styles.timelineRow}>
          <View style={styles.timeColumn}>
            <Text style={styles.timeLabel}>{row.timeLabel.slice(0,5)}</Text>
            <View style={[styles.dot,row.entry.kind==='saved'&&styles.dotTentative]}/>
            <View style={styles.line}/>
          </View>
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
        </View>
      )}
  </View>;
}

const styles=StyleSheet.create({
  section:{gap:9},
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
