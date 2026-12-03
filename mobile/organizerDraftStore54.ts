import type {Draft} from './organizerValidation.ts';
import type {LocalTimeParts} from './timeUI.ts';

export type OrganizerDraftSnapshot54={
  version:1;
  savedAt:number;
  editingId:string|null;
  step:0|1|2;
  draft:Draft;
  timeInputs:Record<'startAt'|'endAt'|'checkInOpensAt'|'checkInClosesAt',LocalTimeParts>;
};
export type OrganizerDraftStorage54={
  getItemAsync(key:string):Promise<string|null>;
  setItemAsync(key:string,value:string):Promise<void>;
  deleteItemAsync(key:string):Promise<void>;
};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PREFIX='activitymap.organizer.draft.v54.';
const CHUNK_BYTES=1200;
const MAX_CHUNKS=12;
const fields:Record<keyof Draft,number>={
  title:120,description:3000,category:60,latitude:90,longitude:90,
  locationName:200,startAt:100,endAt:100,capacity:40,
  registrationOpen:0,attendanceEnabled:0,checkInMode:8,
  checkInOpensAt:100,checkInClosesAt:100,
};
const timeKeys=['startAt','endAt','checkInOpensAt','checkInClosesAt'] as const;

function validateSnapshot(value:unknown):OrganizerDraftSnapshot54|null{
  if(!value||typeof value!=='object')return null;
  const record=value as Record<string,unknown>;
  if(record.version!==1||typeof record.savedAt!=='number'||
    !Number.isFinite(record.savedAt)||record.savedAt<0||
    (record.step!==0&&record.step!==1&&record.step!==2)||
    (record.editingId!==null&&
      (typeof record.editingId!=='string'||!UUID.test(record.editingId))))return null;
  if(!record.draft||typeof record.draft!=='object'||
    !record.timeInputs||typeof record.timeInputs!=='object')return null;
  const stored=record.draft as Record<string,unknown>;
  // Drafts saved before the check-in mode existed are real check-ins.
  const draft:Record<string,unknown>=stored.checkInMode===undefined?
    {...stored,checkInMode:'STANDARD'}:stored;
  const inputs=record.timeInputs as Record<string,unknown>;
  for(const [key,max] of Object.entries(fields)){
    const value=draft[key];
    if(max===0){if(typeof value!=='boolean')return null;}
    else if(typeof value!=='string'||value.length>max)return null;
  }
  if(draft.checkInMode!=='STANDARD'&&draft.checkInMode!=='TEST')return null;
  for(const key of timeKeys){
    const pair=inputs[key];
    if(!pair||typeof pair!=='object')return null;
    const {date,time}=pair as Record<string,unknown>;
    if(typeof date!=='string'||date.length>10||
      typeof time!=='string'||time.length>5)return null;
  }
  return {...record,draft} as unknown as OrganizerDraftSnapshot54;
}
function utf8Size(c:string):number{
  const cp=c.codePointAt(0)??0;
  return cp<=0x7f?1:cp<=0x7ff?2:cp<=0xffff?3:4;
}
/** Split on codepoints; SecureStore chunks stay below its conservative byte limit. */
export function organizerDraftChunks54(raw:string):string[]{
  const chunks:string[]=[];
  let part='',bytes=0;
  for(const c of raw){
    const size=utf8Size(c);
    if(bytes+size>CHUNK_BYTES&&part){
      chunks.push(part);
      if(chunks.length>=MAX_CHUNKS)throw new Error('Draft too long for on-device storage');
      part='';bytes=0;
    }
    part+=c;bytes+=size;
  }
  if(part)chunks.push(part);
  if(chunks.length>MAX_CHUNKS)throw new Error('Draft too long for on-device storage');
  return chunks;
}
export class OrganizerDraftStore54{
  private readonly storage:OrganizerDraftStorage54;
  private readonly pending=new Map<string,Promise<unknown>>();
  constructor(storage:OrganizerDraftStorage54){this.storage=storage;}
  private key(accountId:string):string{
    if(!UUID.test(accountId))throw new Error('Invalid organizer draft account');
    return PREFIX+accountId.toLowerCase().replace(/-/g,'');
  }
  private queued<T>(scope:string,job:()=>Promise<T>):Promise<T>{
    const prior=this.pending.get(scope)??Promise.resolve();
    const op=prior.catch(()=>{}).then(job);
    const tail=op.then(()=>{},()=>{});
    this.pending.set(scope,tail);
    void tail.then(()=>{if(this.pending.get(scope)===tail)this.pending.delete(scope);});
    return op;
  }
  save(accountId:string,snapshot:OrganizerDraftSnapshot54):Promise<void>{
    const scope=this.key(accountId),validated=validateSnapshot(snapshot);
    if(!validated)return Promise.reject(new Error('Invalid organizer draft'));
    const chunks=organizerDraftChunks54(JSON.stringify(validated));
    return this.queued(scope,async()=>{
      // Publish metadata LAST: partial writes never look like a completed save.
      for(let i=0;i<chunks.length;i++)
        await this.storage.setItemAsync(scope+'.'+i,chunks[i]);
      await this.storage.setItemAsync(scope+'.meta',JSON.stringify({version:1,count:chunks.length}));
    });
  }
  load(accountId:string):Promise<OrganizerDraftSnapshot54|null>{
    const scope=this.key(accountId);
    return this.queued(scope,async()=>{
      const header=await this.storage.getItemAsync(scope+'.meta');
      if(!header)return null;
      try{
        const metadata:unknown=JSON.parse(header);
        if(!metadata||typeof metadata!=='object')return null;
        const {version,count}=metadata as Record<string,unknown>;
        if(version!==1||typeof count!=='number'||!Number.isInteger(count)||
          count<1||count>MAX_CHUNKS)return null;
        const parts:string[]=[];
        for(let i=0;i<count;i++){
          const part=await this.storage.getItemAsync(scope+'.'+i);
          if(typeof part!=='string')return null;
          parts.push(part);
        }
        return validateSnapshot(JSON.parse(parts.join('')));
      }catch{return null;}
    });
  }
  clear(accountId:string):Promise<void>{
    const scope=this.key(accountId);
    return this.queued(scope,async()=>{
      // Hide metadata first. A partial cleanup cannot resurrect a deleted draft.
      await this.storage.deleteItemAsync(scope+'.meta');
      for(let i=0;i<MAX_CHUNKS;i++)
        await this.storage.deleteItemAsync(scope+'.'+i);
    });
  }
}
