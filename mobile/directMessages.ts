export type DirectReaction={emoji:string;count:number;mine:boolean};
const emojiChoices=new Set(['❤️','😂','👍','🔥','😮','😢']);
export function safeDirectReactions(value:unknown):DirectReaction[]{
 if(!Array.isArray(value))return [];
 const seen=new Set<string>();
 return value.filter((entry):entry is DirectReaction=>{
  if(!entry||typeof entry!=='object')return false;
  const r=entry as Record<string,unknown>;
  if(typeof r.emoji!=='string'||!emojiChoices.has(r.emoji)||seen.has(r.emoji)||
     typeof r.count!=='number'||!Number.isSafeInteger(r.count)||r.count<1||r.count>2||
     typeof r.mine!=='boolean')return false;
  seen.add(r.emoji);return true;
 }).slice(0,6).map(r=>({emoji:r.emoji,count:r.count,mine:r.mine}));
}
export type DirectMessage = {
  id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  read_at?: string | null;
  edited_at?: string | null;
  deleted_at?: string | null;
  reply_to_id?: string | null;
  reactions?: DirectReaction[];
};
export type DirectInboxRow = {
  user_id: string;
  display_name: string;
  last_message: string;
  last_sent_at: string;
  unread_count: number;
  /** Optional until v76 server SQL is deployed. Only the server knows read_at. */
  unread_invitation_count?: number;
};
export type DirectPeer = {user_id: string; display_name: string};

export function validDirectMessage(value: unknown): value is DirectMessage {
  if (!value || typeof value !== 'object') return false;
  const v=value as Record<string,unknown>;
  return ['id','sender_id','content','sent_at'].every(k=>typeof v[k]==='string')
    && v.id !== '' && v.sender_id !== '' && v.content !== ''
    && (v.reply_to_id==null||
      (typeof v.reply_to_id==='string'&&
       /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v.reply_to_id)));
}

export function validDirectInbox(value: unknown): value is DirectInboxRow {
  if (!value || typeof value !== 'object') return false;
  const v=value as Record<string,unknown>;
  return ['user_id','display_name','last_message','last_sent_at'].every(k=>typeof v[k]==='string')
    && v.user_id !== '' && typeof v.unread_count==='number'
    && Number.isSafeInteger(v.unread_count) && v.unread_count>=0;
}

export function mergeDirectMessages(old: DirectMessage[], next: DirectMessage[]): DirectMessage[] {
  const merged=new Map<string,DirectMessage>();
  [...old,...next].forEach(message=>{
    if(validDirectMessage(message)){
      // Edit/delete RPC responses from an older backend can omit the reply
      // reference; retain the known ID until the full thread refresh.
      const previous=merged.get(message.id);
      const next:DirectMessage={...message};
      if(previous?.reply_to_id&&message.reply_to_id===undefined)
        next.reply_to_id=previous.reply_to_id;
      if(message.deleted_at)next.reactions=[];
      else if(message.reactions!==undefined)
        next.reactions=safeDirectReactions(message.reactions);
      else if(previous?.reactions)next.reactions=previous.reactions;
      merged.set(message.id,next);
    }
  });
  return [...merged.values()].sort((a,b)=>
    Date.parse(a.sent_at)-Date.parse(b.sent_at) || a.id.localeCompare(b.id)).slice(-100);
}

/** Server-provided unread DM counts. Never infer unread from message previews. */
export function directUnreadTotal(rows: DirectInboxRow[]): number {
  return rows.reduce((sum, row) =>
    sum + (validDirectInbox(row) ? Math.min(999, row.unread_count) : 0), 0);
}

/** A preview cannot tell if its sender's message was read. Only the server can. */
export function directUnreadInvitations76(row:DirectInboxRow):number{
  if(!validDirectInbox(row))return 0;
  const count=row.unread_invitation_count;
  return typeof count==='number'&&Number.isSafeInteger(count)&&
    count>=0&&count<=999&&count<=row.unread_count?count:0;
}

export function totalUnreadInvitations76(rows:DirectInboxRow[]):number{
  return rows.reduce((sum,row)=>sum+directUnreadInvitations76(row),0);
}

/** Local-only search: does not send private names or text in a search request. */
export function filterDirectInbox(
  rows: DirectInboxRow[], search: string, unreadOnly: boolean,
): DirectInboxRow[] {
  const query = search.trim().toLocaleLowerCase();
  return rows.filter(row =>
    validDirectInbox(row) && (!unreadOnly || row.unread_count > 0)
    && (!query || row.display_name.toLocaleLowerCase().includes(query)
      || row.last_message.toLocaleLowerCase().includes(query)));
}
