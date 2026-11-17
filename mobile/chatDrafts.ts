/**
 * Encrypted on-device chat drafts. Never sync unfinished text to the backend.
 * Each account and private/group conversation gets a separate SecureStore key.
 */
export type ChatDraftKind = 'private'|'group';
export type DraftStorage = {
  getItemAsync:(key:string)=>Promise<string|null>;
  setItemAsync:(key:string,value:string)=>Promise<void>;
  deleteItemAsync:(key:string)=>Promise<void>;
};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_DRAFT_LENGTH=2000;
export function cleanDraft(value:unknown):string {
  return typeof value==='string' ? value.slice(0,MAX_DRAFT_LENGTH) : '';
}

export class ChatDraftStore {
  private pending=new Map<string,Promise<void>>();
  private readonly storage:DraftStorage;
  constructor(storage:DraftStorage){this.storage=storage;}
  private key(accountId:string,kind:ChatDraftKind,threadId:string):string {
    if(!uuid.test(accountId)||!uuid.test(threadId)||
      (kind!=='private'&&kind!=='group')) throw new Error('Invalid chat draft scope');
    return 'activitymap_draft_v1_'+accountId.replace(/-/g,'').toLowerCase()+
      '_'+kind+'_'+threadId.replace(/-/g,'').toLowerCase();
  }
  async load(accountId:string,kind:ChatDraftKind,threadId:string):Promise<string> {
    const key=this.key(accountId,kind,threadId);
    // A quick leave-and-return must wait for its preceding write to finish.
    await this.pending.get(key)?.catch(()=>{});
    return cleanDraft(await this.storage.getItemAsync(key));
  }
  save(accountId:string,kind:ChatDraftKind,threadId:string,value:string):Promise<void> {
    const key=this.key(accountId,kind,threadId);
    const next=cleanDraft(value);
    const previous=this.pending.get(key)??Promise.resolve();
    const operation=previous.catch(()=>{}).then(()=>
      next ? this.storage.setItemAsync(key,next):this.storage.deleteItemAsync(key));
    this.pending.set(key,operation);
    return operation.finally(()=>{
      if(this.pending.get(key)===operation)this.pending.delete(key);
    });
  }
}
