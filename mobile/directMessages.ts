export type DirectMessage = {
  id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  read_at?: string | null;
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
    && v.id !== '' && v.sender_id !== '' && v.content !== '';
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
    if(validDirectMessage(message)) merged.set(message.id,message);
  });
  return [...merged.values()].sort((a,b)=>
    Date.parse(a.sent_at)-Date.parse(b.sent_at) || a.id.localeCompare(b.id)).slice(-100);
}
