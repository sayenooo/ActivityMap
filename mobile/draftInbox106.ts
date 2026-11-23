/**
 * v106: scan ONLY server-authorized inbox rows for saved draft existence.
 * Return keys, never draft text. The same ChatDraftStore instance as composers
 * lets a just-edited draft finish writing before it is inspected.
 */
import type {UnifiedChat} from './unifiedChats';
import type {ChatDraftStore} from './chatDrafts';
const uuid106=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type DraftCandidate106=Pick<UnifiedChat,'key'|'kind'>;

/** Concurrency limit prevents one SecureStore lookup per chat at once. */
export async function scanDraftIndicators106(
 accountId:string,rows:DraftCandidate106[],
 vault:Pick<ChatDraftStore,'load'> & Partial<Pick<ChatDraftStore,'failedDraft257'>>,
):Promise<string[]>{
 if(!uuid106.test(accountId))throw new Error('Invalid account');
 const unique=new Set<string>();
 const candidate:DraftCandidate106[]=[];
 for(const row of rows){
   const parts=row.key.split(':');
   if(parts.length!==2||parts[0]!==row.kind||!uuid106.test(parts[1]))continue;
   if(unique.has(row.key))continue;
   unique.add(row.key);candidate.push(row);
 }
 let cursor=0;
 const hasDraft=new Set<string>();
 async function worker(){
   while(cursor<candidate.length){
     const row=candidate[cursor++];
     const threadId=row.key.slice(row.kind.length+1);
     let saved:string;
     try{
       saved=await vault.load(accountId,row.kind,threadId);
     }catch(error){
       // v258: a *known* failed SecureStore write is still a recoverable
       // unsent draft. Surface only the authorized row's key, never plaintext.
       // Unknown read failures must still propagate: never fake an empty folder.
       const recoverable=vault.failedDraft257?.(accountId,row.kind,threadId);
       if(recoverable===undefined||recoverable===null)throw error;
       saved=recoverable;
     }
     if(saved.trim())hasDraft.add(row.key);
   }
 }
 const workerCount=Math.min(8,candidate.length);
 await Promise.all(Array.from({length:workerCount},()=>worker()));
 return candidate.filter(row=>hasDraft.has(row.key)).map(row=>row.key);
}
