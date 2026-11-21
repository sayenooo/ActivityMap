/** ActivityMap Calendar v46.0: device-local dates, Monday-first month grid. */
export type CalendarDay = { key: string; day: number; inMonth: boolean };
const two = (n: number) => String(n).padStart(2, '0');

export function localDayKey(instant: Date | number): string {
  const d = new Date(instant);
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`;
}
export function dayKeyFromParts(value: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const d = Number(match[1]), m = Number(match[2]), y = Number(match[3]);
  if (y < 1970 || y > 9999 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y,m-1,d);
  return date.getFullYear()===y && date.getMonth()===m-1 && date.getDate()===d
    ? localDayKey(date):null;
}
export function localDayFromKey(key: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [year,month,day] = key.split('-').map(Number);
  const result = new Date(year,month-1,day);
  return localDayKey(result)===key?result:null;
}
export function dateInputFromKey(key: string): string | null {
  const d=localDayFromKey(key);
  return d?`${two(d.getDate())}.${two(d.getMonth()+1)}.${d.getFullYear()}`:null;
}
export function shiftCalendarMonth(anchor: Date, offset: number): Date {
  return new Date(anchor.getFullYear(),anchor.getMonth()+offset,1);
}
export function monthCalendarDays(anchor: Date): CalendarDay[] {
  const first=new Date(anchor.getFullYear(),anchor.getMonth(),1);
  const offset=(first.getDay()+6)%7;
  const daysInMonth=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const result: CalendarDay[]=[];
  for(let cell=0;cell<Math.ceil((offset+daysInMonth)/7)*7;cell++){
    const day=cell-offset+1;
    const inMonth=day>=1&&day<=daysInMonth;
    result.push({key:inMonth?localDayKey(new Date(first.getFullYear(),first.getMonth(),day)):'',
      day:inMonth?day:0,inMonth});
  }
  return result;
}
export type CalendarEntry<T> = { activity:T & {id:string;start_at:string;end_at:string;status:string}; kind:'joined'|'organized'|'saved' };
/** Priority for duplicate cards: joined > organized > tentative saved. */
export function calendarEntries<T extends {id:string;start_at:string;end_at:string;status:string}>(
  joined:readonly T[], organized:readonly T[], saved:readonly T[],
): CalendarEntry<T>[] {
  const seen=new Set<string>(); const result:CalendarEntry<T>[]=[];
  for(const [kind,rows] of [
    ['joined',joined],['organized',organized],['saved',saved],
  ] as const){
    for(const activity of rows){
      if(!activity || !activity.id || seen.has(activity.id) || activity.status==='CANCELLED')continue;
      if(!Number.isFinite(Date.parse(activity.start_at)) ||
         !Number.isFinite(Date.parse(activity.end_at)) ||
         Date.parse(activity.end_at)<=Date.parse(activity.start_at))continue;
      seen.add(activity.id);result.push({activity,kind});
    }
  }
  return result.sort((a,b)=>Date.parse(a.activity.start_at)-Date.parse(b.activity.start_at)
    || a.activity.id.localeCompare(b.activity.id));
}
/** A multi-day activity is visible on every local day where it occurs. */
export function eventsOnCalendarDay<T extends {id:string;start_at:string;end_at:string;status:string}>(
  entries:readonly CalendarEntry<T>[], dayKey:string,
): CalendarEntry<T>[] {
  const start=localDayFromKey(dayKey);
  if(!start)return [];
  const next=new Date(start);next.setDate(next.getDate()+1);
  return entries.filter(({activity})=>{
    const begins=Date.parse(activity.start_at),ends=Date.parse(activity.end_at);
    return Number.isFinite(begins)&&Number.isFinite(ends)&&
      begins<next.getTime()&&ends>start.getTime();
  });
}
