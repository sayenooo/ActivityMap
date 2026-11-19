/**
 * Privacy mode masks the unified inbox, not messages inside a chat,
 * the lock screen, or notifications. No message body is stored here.
 */
import type {PinStorage,UnifiedChat} from './unifiedChats';

export type ChatPreviewPreference105='show'|'hide';
export const HIDDEN_PREVIEW105='Message preview hidden';
const uuid105=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeChatPreview105(value:unknown):ChatPreviewPreference105 {
 return value==='hide'?'hide':'show';
}

/** Hidden previews should never remain searchable by message body keywords. */
export function filterHiddenPreviewSearch105(
 rows:UnifiedChat[],search:string,hidden:boolean,
):UnifiedChat[]{
 if(!hidden||!search.trim())return rows;
 const needle=search.trim().toLocaleLowerCase();
 return rows.filter(row=>row.title.toLocaleLowerCase().includes(needle));
}

/** Account-scoped only; saves the string 'hide' or 'show'. */
export class ChatPreviewStore105 {
 private readonly storage:PinStorage;
 constructor(storage:PinStorage){this.storage=storage;}
 private key(accountId:string):string {
   if(!uuid105.test(accountId))throw new Error('Invalid account');
   return 'activitymap_chat_preview_v1_'+accountId.replace(/-/g,'').toLowerCase();
 }
 async load(accountId:string):Promise<ChatPreviewPreference105>{
   return normalizeChatPreview105(await this.storage.getItemAsync(this.key(accountId)));
 }
 async save(accountId:string,value:ChatPreviewPreference105):Promise<void>{
   await this.storage.setItemAsync(this.key(accountId),normalizeChatPreview105(value));
 }
}
