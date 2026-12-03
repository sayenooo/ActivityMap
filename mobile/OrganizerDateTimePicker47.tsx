import {NIGHT334} from './activityMapTheme108';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

/** Organizer Booking Picker v47.0: touch-first days and five-minute time slots. */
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
    <Text style={styles.groupLabel}>Hour · 24-hour format</Text>
    <View style={styles.hours}>
      {BOOKING_HOURS.map(hour=><Pressable key={hour} accessibilityRole="button"
        accessibilityLabel={`Choose hour ${hour}`}
        accessibilityState={{selected:time.hour===hour}}
        style={[styles.hourButton,time.hour===hour&&styles.selectedButton]}
        onPress={()=>{
          const next=formatBookingTime(hour,time.minute);
          if(next)onChange('time',next);
        }}>
        <Text style={[styles.hourText,time.hour===hour&&styles.selectedText]}>
          {String(hour).padStart(2,'0')}
        </Text>
      </Pressable>)}
    </View>
    <Text style={styles.groupLabel}>Minute · 5-minute steps</Text>
    <View style={styles.minutes}>
      {BOOKING_MINUTES.map(minute=><Pressable key={minute} accessibilityRole="button"
        accessibilityLabel={`Choose minute ${minute}`}
        accessibilityState={{selected:time.minute===minute}}
        style={[styles.minuteButton,time.minute===minute&&styles.selectedButton]}
        onPress={()=>{
          const next=formatBookingTime(time.hour,minute);
          if(next){onChange('time',next);onDone();}
        }}>
        <Text style={[styles.minuteText,time.minute===minute&&styles.selectedText]}>
          {String(minute).padStart(2,'0')}
        </Text>
      </Pressable>)}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Done choosing time"
      onPress={onDone} style={styles.doneButton}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  </View>;
}
const baseStyles336=StyleSheet.create({
  panel:{gap:12,padding:12,borderRadius:16,backgroundColor:'#f5f9ff',
    borderWidth:1,borderColor:'#d6e6f8'},
  heading:{fontWeight:'800',fontSize:14,color:'#233d5a'},
  selectedTime:{fontSize:20,fontWeight:'800',color:'#1769c2',textAlign:'center'},
  groupLabel:{fontWeight:'700',fontSize:12,color:'#5b7694'},
  hours:{flexDirection:'row',flexWrap:'wrap',gap:7},
  hourButton:{width:'15%',minHeight:43,alignItems:'center',justifyContent:'center',
    borderWidth:1,borderColor:'#d2e0f1',borderRadius:10,backgroundColor:'#fff'},
  hourText:{fontSize:13,fontWeight:'700',color:'#345673'},
  minutes:{flexDirection:'row',flexWrap:'wrap',gap:7},
  minuteButton:{width:'22%',minHeight:43,alignItems:'center',justifyContent:'center',
    borderWidth:1,borderColor:'#d2e0f1',borderRadius:10,backgroundColor:'#fff'},
  minuteText:{fontSize:13,fontWeight:'700',color:'#345673'},
  selectedButton:{backgroundColor:'#1769c2',borderColor:'#1769c2'},
  selectedText:{color:'#fff'},
  doneButton:{minHeight:45,justifyContent:'center',alignItems:'center',
    borderRadius:11,backgroundColor:'#1769c2'},
  doneText:{color:'#fff',fontWeight:'800',fontSize:13},
  help:{fontSize:11,color:'#637c98',lineHeight:17},
});

// v336: presentation-only night palette, existing organizer actions unchanged.
const styles={...baseStyles336,...StyleSheet.create({
  panel:{...baseStyles336.panel,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  heading:{...baseStyles336.heading,color:NIGHT334.text},
  selectedTime:{...baseStyles336.selectedTime,color:NIGHT334.accent},
  groupLabel:{...baseStyles336.groupLabel,color:NIGHT334.muted},
  hourButton:{...baseStyles336.hourButton,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control,minHeight:44},
  hourText:{...baseStyles336.hourText,color:NIGHT334.text},
  minuteButton:{...baseStyles336.minuteButton,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control,minHeight:44},
  minuteText:{...baseStyles336.minuteText,color:NIGHT334.text},
  selectedButton:{...baseStyles336.selectedButton,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  selectedText:{...baseStyles336.selectedText,color:NIGHT334.onAccent},
  doneButton:{...baseStyles336.doneButton,backgroundColor:NIGHT334.accent},
  doneText:{...baseStyles336.doneText,color:NIGHT334.onAccent},
  help:{...baseStyles336.help,color:NIGHT334.muted},
})};
