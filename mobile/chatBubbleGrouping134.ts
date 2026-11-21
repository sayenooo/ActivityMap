/**
 * ActivityMap v134: presentation-only Telegram-style bubble continuity.
 * The input is already authorized and displayed by its caller. Do not perform
 * lookups, infer sender roles, read state, friend status or message permissions.
 */
export type ChatGroupingMessage134={
  id?:string;
  sender_id:string;
  sent_at:string;
  deleted_at?:string|null;
  edited_at?:string|null;
  reply_to_id?:string|null;
  reactions?:readonly unknown[]|null;
  media?:unknown;
  delivery?:unknown;
};

export type ChatBubblePosition134={
  joinedBefore:boolean;
  joinedAfter:boolean;
};

const MAX_GAP_MS134=5*60*1000;
const MAX_ROWS134=500;

function canJoin134(message:ChatGroupingMessage134):boolean{
  return !!message&&typeof message.sender_id==='string'&&
    message.sender_id.length>0&&typeof message.sent_at==='string'&&
    !message.deleted_at&&!message.edited_at&&!message.reply_to_id&&
    !message.media&&!message.reactions?.length&&
    message.delivery===undefined&&
    !(typeof message.id==='string'&&message.id.startsWith('local-'));
}

function neighboring134(
  previous:ChatGroupingMessage134,
  current:ChatGroupingMessage134,
):boolean{
  if(!canJoin134(previous)||!canJoin134(current)||
     previous.sender_id!==current.sender_id)return false;
  const before=Date.parse(previous.sent_at);
  const after=Date.parse(current.sent_at);
  if(!Number.isFinite(before)||!Number.isFinite(after))return false;
  const gap=after-before;
  if(gap<0||gap>MAX_GAP_MS134)return false;
  // Match the device-local calendar boundaries used by chat day separators.
  return new Date(before).toDateString()===new Date(after).toDateString();
}

/**
 * Adjacent messages may *look* continuous, but remain separate accessible,
 * tappable and independently selectable objects with all existing actions.
 * Never join across a date, sender, long pause, local/outgoing status,
 * reply, edit, deletion, media, or reaction.
 */
export function chatBubbleGrouping134(
  messages:readonly ChatGroupingMessage134[],
):ChatBubblePosition134[]{
  if(!Array.isArray(messages)||messages.length>MAX_ROWS134)return [];
  const positions=messages.map(()=>({joinedBefore:false,joinedAfter:false}));
  for(let index=1;index<messages.length;index++){
    if(!neighboring134(messages[index-1],messages[index]))continue;
    positions[index-1].joinedAfter=true;
    positions[index].joinedBefore=true;
  }
  return positions;
}
