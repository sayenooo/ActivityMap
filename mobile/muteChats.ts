/** Per-account local suppression of foreground inbox banners.
 * Muting never affects read markers, unread badges, API traffic or device push.
 */
export const MAX_MUTED_CHATS=32;
const keyPattern=/^(?:group|private):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const accountPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Storage={getItemAsync:(key:string)=>Promise<string|null>;
 setItemAsync:(key:string,value:string)=>Promise<void>;};

export function normalizeMuted(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter((key):key is string=>
   typeof key==='string'&&keyPattern.test(key)))].slice(0,MAX_MUTED_CHATS);
}
export function toggleMuted(muted:string[],key:string):string[]{
 const old=normalizeMuted(muted);
 if(!keyPattern.test(key))return old;
 return old.includes(key)?old.filter(value=>value!==key):
  old.length>=MAX_MUTED_CHATS?old:[key,...old];
}
export function isMuted(muted:string[],kind:'group'|'private',id:string):boolean{
 return normalizeMuted(muted).includes(kind+':'+id);
}
export function unmutedGroupCount(counts:Record<string,number>,muted:string[]):number{
 return Object.entries(counts).reduce((sum,[id,count])=>
   sum+(!isMuted(muted,'group',id)&&Number.isSafeInteger(count)&&count>0?count:0),0);
}
export function firstUnmutedGroup(counts:Record<string,number>,muted:string[]):string|undefined{
 return Object.keys(counts).find(id=>!isMuted(muted,'group',id)&&counts[id]>0);
}
export function unmutedPrivateCount(rows:{user_id:string;unread_count:number}[],muted:string[]):number{
 return rows.reduce((sum,row)=>sum+(!isMuted(muted,'private',row.user_id)&&
   Number.isSafeInteger(row.unread_count)&&row.unread_count>0?
   Math.min(999,row.unread_count):0),0);
}
export function firstUnmutedPrivate<T extends {user_id:string;unread_count:number}>(
 rows:T[],muted:string[],
):T|undefined{
 return rows.find(row=>!isMuted(muted,'private',row.user_id)&&
   Number.isSafeInteger(row.unread_count)&&row.unread_count>0);
}

/** Only opaque IDs stored, never message text or contact addresses. */
export class MutedChatStore{
 private readonly storage:Storage;
 constructor(storage:Storage){this.storage=storage;}
 private key(accountId:string):string{
  if(!accountPattern.test(accountId))throw new Error('Invalid account');
  return 'activitymap_mutes_v1_'+accountId.replace(/-/g,'').toLowerCase();
 }
 async load(accountId:string):Promise<string[]>{
  const raw=await this.storage.getItemAsync(this.key(accountId));
  if(!raw)return [];
  try{return normalizeMuted(JSON.parse(raw) as unknown);}catch{return [];}
 }
 async save(accountId:string,muted:string[]):Promise<void>{
  await this.storage.setItemAsync(this.key(accountId),JSON.stringify(normalizeMuted(muted)));
 }
}
