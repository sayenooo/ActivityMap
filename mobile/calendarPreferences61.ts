import {isCalendarDuration59} from './calendarDuration59.ts';

export type CalendarPreferences61={
  viewMode:'month'|'week';
  dayMode:'timeline'|'cards';
  duration:30|60|90|120|180|240;
};
export const DEFAULT_CALENDAR_PREFERENCES61:CalendarPreferences61={
  viewMode:'month',dayMode:'timeline',duration:120,
};

type SecureStorage61={
  getItemAsync(key:string):Promise<string|null>;
  setItemAsync(key:string,value:string):Promise<void>;
};

const UUID61=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PREFIX61='activitymap.calendar.preferences.v61.';

/** Never trust persisted JSON as executable UI preferences. */
export function normalizeCalendarPreferences61(raw:unknown):CalendarPreferences61{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))
    return {...DEFAULT_CALENDAR_PREFERENCES61};
  const value=raw as Record<string,unknown>;
  return {
    viewMode:value.viewMode==='week'?'week':'month',
    dayMode:value.dayMode==='cards'?'cards':'timeline',
    duration:typeof value.duration==='number'&&isCalendarDuration59(value.duration)?
      value.duration:120,
  };
}

/** Only three non-sensitive UI settings, isolated by authenticated account UUID. */
export class CalendarPreferencesStore61{
  private readonly pending=new Map<string,Promise<unknown>>();
  private readonly storage:SecureStorage61;
  constructor(storage:SecureStorage61){this.storage=storage;}
  private key(accountId:string):string{
    if(!UUID61.test(accountId))throw new Error('Invalid calendar account');
    return PREFIX61+accountId.toLowerCase().replace(/-/g,'');
  }
  private queue<T>(key:string,job:()=>Promise<T>):Promise<T>{
    const prior=this.pending.get(key)??Promise.resolve();
    const operation=prior.catch(()=>{}).then(job);
    const tail=operation.then(()=>{},()=>{});
    this.pending.set(key,tail);
    void tail.then(()=>{
      if(this.pending.get(key)===tail)this.pending.delete(key);
    });
    return operation;
  }
  load(accountId:string):Promise<CalendarPreferences61>{
    const key=this.key(accountId);
    return this.queue(key,async()=>{
      const raw=await this.storage.getItemAsync(key);
      if(!raw||raw.length>512)return {...DEFAULT_CALENDAR_PREFERENCES61};
      try{return normalizeCalendarPreferences61(JSON.parse(raw) as unknown);}
      catch{return {...DEFAULT_CALENDAR_PREFERENCES61};}
    });
  }
  save(accountId:string,value:CalendarPreferences61):Promise<void>{
    const key=this.key(accountId);
    const clean=normalizeCalendarPreferences61(value);
    return this.queue(key,()=>
      this.storage.setItemAsync(key,JSON.stringify(clean)));
  }
}
