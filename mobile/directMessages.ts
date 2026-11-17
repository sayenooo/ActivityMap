export type DirectMessage = {
  id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  read_at?: string | null;
  edited_at?: string | null;
  deleted_at?: string | null;
  reply_to_id?: string | null;
};
export type DirectInboxRow = {
  user_id: string;
  display_name: string;
  last_message: string;
  last_sent_at: string;
  unread_count: number;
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
      merged.set(message.id,previous?.reply_to_id&&message.reply_to_id===undefined
        ?{...message,reply_to_id:previous.reply_to_id}:message);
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
