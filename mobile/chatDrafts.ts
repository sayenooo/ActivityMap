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
// Confirmed-send tickets must target only a canonical, account-scoped vault key.
const validDraftKey256=/^activitymap_draft_v1_[0-9a-f]{32}_(?:private|group)_[0-9a-f]{32}$/;
export const MAX_DRAFT_LENGTH=2000;
/** Immutable local-only send attempt. Never transmit raw draft text to server. */
export type DraftSendTicket252={
  readonly key:string;readonly raw:string;readonly version:number;
};
export function cleanDraft(value:unknown):string {
  return typeof value==='string' ? value.slice(0,MAX_DRAFT_LENGTH) : '';
}

export class ChatDraftStore {
  private pending=new Map<string,Promise<void>>();
  private versions252=new Map<string,number>();
  private listeners252=new Map<string,Set<()=>void>>();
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
    // A new save or acknowledged Send may begin while SecureStore.getItemAsync
    // is suspended. Compare mutation generations on BOTH sides of the await
    // so a stale read can never become the freshly opened editor's draft.
    for(let attempt=0;attempt<4;attempt++){
      const before=this.versions252.get(key)??0;
      // Do not swallow a failed in-flight save and treat the older stored text
      // as successfully hydrated. The hook will offer a safe explicit Retry.
      await this.pending.get(key);
      const value=cleanDraft(await this.storage.getItemAsync(key));
      if((this.versions252.get(key)??0)===before)return value;
    }
    // Continuous writes from another mounted composer: fail closed rather than
    // showing an outdated value as current or blocking the UI indefinitely.
    throw new Error('Chat draft changed while loading. Retry.');
  }
  save(accountId:string,kind:ChatDraftKind,threadId:string,value:string):Promise<void> {
    const key=this.key(accountId,kind,threadId);
    // Count even identical edits. A later, identically worded user draft is
    // not owned by an earlier successful network request.
    this.versions252.set(key,(this.versions252.get(key)??0)+1);
    const next=cleanDraft(value);
    const previous=this.pending.get(key)??Promise.resolve();
    const operation=previous.catch(()=>{}).then(()=>
      next ? this.storage.setItemAsync(key,next):this.storage.deleteItemAsync(key));
    this.pending.set(key,operation);
    return operation.finally(()=>{
      if(this.pending.get(key)===operation)this.pending.delete(key);
    });
  }

  /** Snapshot the user-intent generation BEFORE a Send POST starts. */
  captureSend252(
    accountId:string,kind:ChatDraftKind,threadId:string,raw:string,
  ):DraftSendTicket252{
    const key=this.key(accountId,kind,threadId);
    return {key,raw:cleanDraft(raw),version:this.versions252.get(key)??0};
  }

  /** Current mounted composers can follow a confirmed clear of old text.
   * The callback carries no plaintext and never fires for newer user edits.
   */
  subscribeConfirmedClear252(
    accountId:string,kind:ChatDraftKind,threadId:string,listener:()=>void,
  ):()=>void{
    const key=this.key(accountId,kind,threadId);
    const subscribers=this.listeners252.get(key)??new Set<()=>void>();
    subscribers.add(listener);
    this.listeners252.set(key,subscribers);
    return ()=>{
      subscribers.delete(listener);
      if(subscribers.size===0&&this.listeners252.get(key)===subscribers)
        this.listeners252.delete(key);
    };
  }

  /** A verified server ACK may clear an encrypted draft even if the sending
   * screen unmounted. Both the write revision AND persisted raw text must
   * match the original attempt; every later edit (including identical text)
   * wins. This operation is serialized with all normal SecureStore writes.
   */
  async confirmSent252(ticket:DraftSendTicket252):Promise<boolean>{
    if(!ticket||typeof ticket.key!=='string'||!validDraftKey256.test(ticket.key)||
       typeof ticket.raw!=='string'||ticket.raw.length===0||
       typeof ticket.version!=='number'||!Number.isSafeInteger(ticket.version)||
       ticket.version<0)return false;
    const key=ticket.key;
    if((this.versions252.get(key)??0)!==ticket.version)return false;
    const previous=this.pending.get(key)??Promise.resolve();
    let cleared=false;
    const operation=previous.catch(()=>{}).then(async()=>{
      if((this.versions252.get(key)??0)!==ticket.version)return;
      const saved=cleanDraft(await this.storage.getItemAsync(key));
      if(saved!==ticket.raw||(this.versions252.get(key)??0)!==ticket.version)return;
      await this.storage.deleteItemAsync(key);
      // A newer save may have queued during the delete. It will execute
      // after this operation; never clear the newer editor's visible text.
      if((this.versions252.get(key)??0)!==ticket.version)return;
      this.versions252.set(key,ticket.version+1);
      cleared=true;
      for(const listener of this.listeners252.get(key)??[]){
        try{listener();}catch{/* A UI listener must not break SecureStore writes. */}
      }
    });
    this.pending.set(key,operation);
    try{
      await operation;
      return cleared;
    }finally{
      if(this.pending.get(key)===operation)this.pending.delete(key);
    }
  }

}
