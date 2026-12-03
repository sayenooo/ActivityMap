import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import MonthCalendarGrid46 from './MonthCalendarGrid46';
import { dateInputFromKey, dayKeyFromParts, localDayKey } from './activityMapCalendar46';
import { BOOKING_HOURS, BOOKING_MINUTES, bookingTimeParts, formatBookingTime } from './organizerBookingPicker47';
import type {LocalTimeParts} from './timeUI';

type Props={
  mode:'date'|'time';
  value:LocalTimeParts;
  label:string;
  isNewStart?:boolean;
  onChange:(kind:'date'|'time',value:string)=>void;
  onDone:()=>void;
};

/** Organizer Booking Picker v47.0: touch-first days and wheel time selection (any minute). */
export default function OrganizerDateTimePicker47({
  mode,value,label,isNewStart=false,onChange,onDone,
}:Props){
  const dayKey=dayKeyFromParts(value.date) || localDayKey(Date.now());
  const time=bookingTimeParts(value.time);
  const todayKey=localDayKey(Date.now());
  const limitKey=localDayKey(Date.now()+14*24*3600*1000);
  if(mode==='date')return <View style={styles.panel}>
    <MonthCalendarGrid46 title={label+' · choose a date'} selectedKey={dayKey}
      minKey={isNewStart?todayKey:undefined}
      maxKey={isNewStart?limitKey:undefined}
      onSelect={key=>{
        const selected=dateInputFromKey(key);
        if(selected){onChange('date',selected);onDone();}
      }}/>
    <Text style={styles.help}>Tap a date to select. Start dates must be within 14 days.</Text>
  </View>;
  return <View style={styles.panel}>
    <Text style={styles.heading}>{label} · select time</Text>
    <Text style={styles.selectedTime}>◷ {value.time || '12:00'}</Text>
    <View style={styles.wheels}>
      <View style={styles.wheelColumn}>
        <Text style={styles.groupLabel}>Hour · 24-hour</Text>
        <TimeWheel count={BOOKING_HOURS.length} selected={time.hour}
          onSelect={hour=>{
            const next=formatBookingTime(hour,time.minute);
            if(next)onChange('time',next);
          }}>
          {BOOKING_HOURS.map(hour=><WheelRow key={hour} text={String(hour).padStart(2,'0')}
            label={`Choose hour ${hour}`} selected={time.hour===hour}/>)}
        </TimeWheel>
      </View>
      <Text style={styles.colon}>:</Text>
      <View style={styles.wheelColumn}>
        <Text style={styles.groupLabel}>Minute</Text>
        <TimeWheel count={BOOKING_MINUTES.length} selected={time.minute}
          onSelect={minute=>{
            const next=formatBookingTime(time.hour,minute);
            if(next)onChange('time',next);
          }}>
          {BOOKING_MINUTES.map(minute=><WheelRow key={minute} text={String(minute).padStart(2,'0')}
            label={`Choose minute ${minute}`} selected={time.minute===minute}/>)}
        </TimeWheel>
      </View>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Done choosing time"
      onPress={onDone} style={styles.doneButton}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  </View>;
}

const ITEM_H=40;
const VISIBLE_ROWS=5;
const WHEEL_PAD=ITEM_H*Math.floor(VISIBLE_ROWS/2);

type WheelRowProps={text:string;label:string;selected:boolean;onPress?:()=>void};
function WheelRow({text,label,selected,onPress}:WheelRowProps){
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{selected}} onPress={onPress} style={styles.wheelRow}>
    <Text style={[styles.wheelText,selected&&styles.wheelTextSelected]}>{text}</Text>
  </Pressable>;
}

type WheelProps={
  count:number;
  selected:number;
  onSelect:(index:number)=>void;
  children:React.ReactElement<WheelRowProps>[];
};
/** Snap-scrolling wheel: row index equals the value (0..count-1). */
function TimeWheel({count,selected,onSelect,children}:WheelProps){
  const ref=React.useRef<ScrollViewInstance>(null);
  const shown=React.useRef(selected);
  React.useEffect(()=>{
    if(shown.current!==selected){
      shown.current=selected;
      ref.current?.scrollTo({y:selected*ITEM_H,animated:true});
    }
  },[selected]);
  const settle=(y:number)=>{
    const index=Math.min(count-1,Math.max(0,Math.round(y/ITEM_H)));
    shown.current=index;
    if(index!==selected)onSelect(index);
  };
  const pick=(index:number)=>{
    shown.current=index;
    ref.current?.scrollTo({y:index*ITEM_H,animated:true});
    onSelect(index);
  };
  return <View style={styles.wheel}>
    <View pointerEvents="none" style={styles.wheelBand}/>
    <ScrollView ref={ref} showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H} decelerationRate="fast" scrollEventThrottle={16}
      contentOffset={{x:0,y:selected*ITEM_H}}
      contentContainerStyle={{paddingVertical:WHEEL_PAD}}
      onLayout={()=>ref.current?.scrollTo({y:selected*ITEM_H,animated:false})}
      onMomentumScrollEnd={e=>settle(e.nativeEvent.contentOffset.y)}
      onScrollEndDrag={e=>settle(e.nativeEvent.contentOffset.y)}>
      {React.Children.map(children,(child,index)=>
        React.cloneElement(child,{onPress:()=>pick(index)}))}
    </ScrollView>
  </View>;
}

const styles=StyleSheet.create({
  panel:{gap:12,padding:12,borderRadius:16,backgroundColor:'#f5f9ff',
    borderWidth:1,borderColor:'#d6e6f8'},
  heading:{fontWeight:'800',fontSize:14,color:'#233d5a'},
  selectedTime:{fontSize:20,fontWeight:'800',color:'#1769c2',textAlign:'center'},
  groupLabel:{fontWeight:'700',fontSize:12,color:'#5b7694'},
  wheels:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
  wheelColumn:{flex:1,gap:6,alignItems:'stretch'},
  colon:{fontSize:22,fontWeight:'800',color:'#1769c2',marginTop:22},
  wheel:{height:ITEM_H*VISIBLE_ROWS,borderRadius:12,backgroundColor:'#fff',
    borderWidth:1,borderColor:'#d2e0f1',overflow:'hidden'},
  wheelBand:{position:'absolute',left:0,right:0,top:WHEEL_PAD,height:ITEM_H,
    backgroundColor:'#e3effc',borderTopWidth:1,borderBottomWidth:1,borderColor:'#9cc3ee'},
  wheelRow:{height:ITEM_H,alignItems:'center',justifyContent:'center'},
  wheelText:{fontSize:18,fontWeight:'600',color:'#7d93ab'},
  wheelTextSelected:{fontSize:20,fontWeight:'800',color:'#1769c2'},
  doneButton:{minHeight:45,justifyContent:'center',alignItems:'center',
    borderRadius:11,backgroundColor:'#1769c2'},
  doneText:{color:'#fff',fontWeight:'800',fontSize:13},
  help:{fontSize:11,color:'#637c98',lineHeight:17},
});
