import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NIGHT334} from '../activityMapTheme108.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('v335 calendar presentation uses shared night tokens across its subviews',()=>{for(const n of ["MyEventsPanel","CalendarScreen63","MyCalendarPanel46","UpcomingQuickCards65","MonthCalendarGrid46","DayTimelinePanel51","WeekPlannerPanel60","CalendarHourGrid58"]){const s=read('../'+n+'.tsx');assert.ok(s.includes('NIGHT334'));assert.ok(s.includes('const styles={...baseStyles335,...StyleSheet.create({'));assert.ok(s.includes('NIGHT334.accent'));}});
test('v335 calendar keeps date navigation and protected schedule handoffs',()=>{const s=read('../CalendarScreen63.tsx');assert.ok(s.includes('onPress={onBack}'));assert.ok(s.includes('schedulesReady={schedulesReady}'));assert.ok(s.includes('onCreateWithDuration59={onCreateWithDuration59}'));assert.ok(read('../MyCalendarPanel46.tsx').includes('calendarFreeSlots56(entries,selectedKey,now)'));assert.ok(read('../CalendarHourGrid58.tsx').includes('if(!latest.choices.some(choice=>choice.startMinutes===chosen.startMinutes))'));});
function lum(h){const [r,g,b]=h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
test('v335 semantic and selection contrast',()=>{for(const [a,b] of [[NIGHT334.accent,NIGHT334.selection],[NIGHT334.text,NIGHT334.selection],[NIGHT334.dangerText,NIGHT334.dangerSurface]]){const v=[lum(a),lum(b)].sort((a,b)=>b-a);assert.ok((v[0]+.05)/(v[1]+.05)>=4.5)}});
