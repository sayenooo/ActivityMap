/**
 * Telegram-style unified inbox. The server remains authoritative for membership,
 * chat closing, message previews, unread counts and private friend access.
 * Search and pin sorting are entirely on-device; no message bodies are stored.
 */
import { directUnreadInvitations76,validDirectInbox } from './directMessages.ts';
import {isInvitationPreview75} from './invitationInbox75.ts';
import type { DirectInboxRow, DirectPeer } from './directMessages.ts';
import type { InboxRow } from './chatInbox';

export type ChatFolder = 'all' | 'pinned' | 'unread' | 'invitations' | 'groups' | 'private' | 'archived' | 'drafts';
export type ChatSort103 = 'recent' | 'unread-first';
export type ChatDensity104 = 'comfortable' | 'compact';
export function normalizeChatDensity104(value:unknown):ChatDensity104 {
 return value==='compact'?'compact':'comfortable';
}
export type UnifiedChat =
  | {key:string;kind:'group';title:string;preview:string;timestamp:string|null;unread:number;unreadInvitations:number;pinned:boolean;group:InboxRow}
  | {key:string;kind:'private';title:string;preview:string;timestamp:string|null;unread:number;unreadInvitations:number;pinned:boolean;peer:DirectPeer};

export const MAX_PINNED_CHATS = 20;
// SecureStore values should stay well under the iOS keychain size guidance.
export const MAX_ARCHIVED_CHATS = 32;
const pinPattern = /^(?:group|private):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const accountPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reject corrupted and cross-account keys; a maximum also bounds SecureStore writes. */
export function normalizePins(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((key): key is string =>
    typeof key === 'string' && pinPattern.test(key)))].slice(0, MAX_PINNED_CHATS);
}

export function togglePinned(pins: string[], key: string): string[] {
  const current = normalizePins(pins);
  if (!pinPattern.test(key)) return current;
  if (current.includes(key)) return current.filter(item => item !== key);
  if (current.length >= MAX_PINNED_CHATS) return current;
  return [key, ...current];
}

/**
 * v102: move a pin relative to other visible, authorized, nonarchived pins.
 * Stale stored keys cannot make the top visible chat appear movable upwards;
 * no chat is pinned, unpinned or granted access by reordering.
 */
export function movePinnedChat102(
  pins: string[], key: string, direction: 'up' | 'down', accessibleKeys: string[],
): string[] {
  const current=normalizePins(pins);
  if(!pinPattern.test(key)||(direction!=='up'&&direction!=='down'))return current;
  const accessible=new Set(accessibleKeys.filter(item=>pinPattern.test(item)));
  if(!accessible.has(key)||!current.includes(key))return current;
  const ordered=current.filter(item=>accessible.has(item));
  const index=ordered.indexOf(key);
  const neighbor=ordered[index+(direction==='up'?-1:1)];
  if(!neighbor)return current;
  const next=[...current];
  const a=next.indexOf(key), b=next.indexOf(neighbor);
  [next[a],next[b]]=[next[b],next[a]];
  return next;
}

/** Archived chat keys contain no message text and never confer chat access. */
export function normalizeArchives(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter((key):key is string=>
   typeof key==='string'&&pinPattern.test(key)))].slice(0,MAX_ARCHIVED_CHATS);
}
export function toggleArchived(archived:string[],key:string):string[]{
 const current=normalizeArchives(archived);
 if(!pinPattern.test(key))return current;
 if(current.includes(key))return current.filter(value=>value!==key);
 if(current.length>=MAX_ARCHIVED_CHATS)return current;
 return [key,...current];
}

function safeTime(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function buildUnifiedChats(
  groups: InboxRow[], directs: DirectInboxRow[], pinnedKeys: string[],
): UnifiedChat[] {
  const pins = normalizePins(pinnedKeys);
  const rows = new Map<string, UnifiedChat>();
  for (const row of groups) {
    if (!row?.activity?.id || typeof row.activity.title !== 'string') continue;
    const key = 'group:' + row.activity.id;
    rows.set(key, {
      key, kind:'group', title:row.activity.title, group:row, pinned:pins.includes(key),
      unread:Number.isFinite(row.unread) ? Math.max(0,row.unread) : 0,
      unreadInvitations:0,
      timestamp: row.lastIncomingAt && safeTime(row.lastIncomingAt) ? row.lastIncomingAt : null,
      preview:row.lastIncomingAt ? 'Recent activity in group' : `${row.role} · Event group`,
    });
  }
  for (const row of directs) {
    if (!validDirectInbox(row)) continue;
    const key = 'private:' + row.user_id;
    rows.set(key, {
      key, kind:'private', title:row.display_name, pinned:pins.includes(key),
      unread:row.unread_count, unreadInvitations:directUnreadInvitations76(row),
      timestamp:safeTime(row.last_sent_at) ? row.last_sent_at : null,
      preview:row.last_message, peer:{user_id:row.user_id,display_name:row.display_name},
    });
  }
  return [...rows.values()].sort((a,b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.pinned && b.pinned) return pins.indexOf(a.key) - pins.indexOf(b.key);
    const diff = safeTime(b.timestamp) - safeTime(a.timestamp);
    if (diff) return diff;
    if ((a.unread>0)!==(b.unread>0)) return a.unread>0?-1:1;
    return a.key.localeCompare(b.key);
  });
}

/**
 * v103: change only presentation order. buildUnifiedChats already enforces
 * pin priority and recency; pinned rows always retain their manual order.
 * Unread-first does not change server-owned unread counts or read receipts.
 * The original list is never mutated.
 */
export function sortUnifiedChats103(rows:UnifiedChat[],mode:ChatSort103):UnifiedChat[]{
 const indexed=rows.map((row,index)=>({row,index}));
 if(mode!=='unread-first')return indexed.map(item=>item.row);
 return indexed.sort((a,b)=>{
   if(a.row.pinned!==b.row.pinned)return a.row.pinned?-1:1;
   if(a.row.pinned)return a.index-b.index;
   const aUnread=a.row.unread>0,bUnread=b.row.unread>0;
   if(aUnread!==bUnread)return aUnread?-1:1;
   return a.index-b.index;
 }).map(item=>item.row);
}

export function filterUnifiedChats(
 rows:UnifiedChat[],search:string,folder:ChatFolder,archivedKeys:string[]=[],draftKeys:string[]=[],
):UnifiedChat[]{
 const needle=search.trim().toLocaleLowerCase();
 const archive=new Set(normalizeArchives(archivedKeys));
 const drafts=new Set(draftKeys);
 return rows.filter(row=>
   (folder==='archived'?archive.has(row.key):!archive.has(row.key))
   && (folder!=='drafts'||drafts.has(row.key))
   && (folder !== 'pinned' || row.pinned)
   && (folder !== 'unread' || row.unread > 0)
   && (folder !== 'invitations' ||
     (row.kind === 'private' &&
       (row.unreadInvitations>0||isInvitationPreview75(row.preview))))
   && (folder !== 'groups' || row.kind === 'group')
   && (folder !== 'private' || row.kind === 'private')
    && (!needle || row.title.toLocaleLowerCase().includes(needle)
      || (row.kind === 'private' && row.preview.toLocaleLowerCase().includes(needle))));
}

export type PinStorage = {
  getItemAsync: (key:string)=>Promise<string|null>;
  setItemAsync: (key:string,value:string)=>Promise<void>;
};

/** Local archive preferences are private, small and isolated by account.
 * A stored UUID never creates an accessible chat; the server-supplied inbox
 * remains the sole source of visible conversations.
 */
export class ArchivedChatStore{
 private readonly storage:PinStorage;
 constructor(storage:PinStorage){this.storage=storage;}
 private key(accountId:string):string{
   if(!accountPattern.test(accountId))throw new Error('Invalid account');
   return 'activitymap_archive_v1_'+accountId.replace(/-/g,'').toLowerCase();
 }
 async load(accountId:string):Promise<string[]>{
   const raw=await this.storage.getItemAsync(this.key(accountId));
   if(!raw)return [];
   try{return normalizeArchives(JSON.parse(raw) as unknown);}catch{return [];}
 }
 async save(accountId:string,items:string[]):Promise<void>{
   await this.storage.setItemAsync(this.key(accountId),JSON.stringify(normalizeArchives(items)));
 }
}

/** Local pin preferences, isolated by authenticated account and never synced to backend. */
export class PinnedChatStore {
  private readonly storage: PinStorage;
  constructor(storage: PinStorage) { this.storage = storage; }
  private key(accountId:string):string {
    if (!accountPattern.test(accountId)) throw new Error('Invalid account');
    return 'activitymap_pins_v1_' + accountId.replace(/-/g,'').toLowerCase();
  }
  async load(accountId:string):Promise<string[]> {
    const raw = await this.storage.getItemAsync(this.key(accountId));
    if (!raw) return [];
    try { return normalizePins(JSON.parse(raw) as unknown); } catch { return []; }
  }
  async save(accountId:string,pins:string[]):Promise<void> {
    await this.storage.setItemAsync(this.key(accountId),JSON.stringify(normalizePins(pins)));
  }
}

/** Persist one validated, non-sensitive account-specific layout preference. */
export class ChatDensityStore104 {
 private readonly storage:PinStorage;
 constructor(storage:PinStorage){this.storage=storage;}
 private key(accountId:string):string {
   if(!accountPattern.test(accountId))throw new Error('Invalid account');
   return 'activitymap_chat_density_v1_'+accountId.replace(/-/g,'').toLowerCase();
 }
 async load(accountId:string):Promise<ChatDensity104> {
   return normalizeChatDensity104(await this.storage.getItemAsync(this.key(accountId)));
 }
 async save(accountId:string,value:ChatDensity104):Promise<void> {
   await this.storage.setItemAsync(this.key(accountId),normalizeChatDensity104(value));
 }
}
