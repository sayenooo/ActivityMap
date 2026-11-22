/**
 * v169: bound how many authorized Chats rows are mounted inside App's parent
 * ScrollView. This is presentation-only paging: no server cursor, extra fetch,
 * membership inference, preview copy, or hidden content persistence.
 */
export const CHAT_INBOX_BATCH169=24;

export function visibleChatPage169<T>(
  rows:readonly T[],limit:unknown,
):{items:T[];remaining:number}{
  if(!Array.isArray(rows)||typeof limit!=='number'||
     !Number.isSafeInteger(limit)||limit<CHAT_INBOX_BATCH169)
    return {items:[],remaining:0};
  const count=Math.min(rows.length,limit);
  return {items:rows.slice(0,count),remaining:rows.length-count};
}

export function nextChatInboxLimit169(current:unknown,total:unknown):number{
  if(typeof current!=='number'||!Number.isSafeInteger(current)||
     current<CHAT_INBOX_BATCH169||typeof total!=='number'||
     !Number.isSafeInteger(total)||total<0)return CHAT_INBOX_BATCH169;
  const needed=Math.min(total,current+CHAT_INBOX_BATCH169);
  return Math.max(CHAT_INBOX_BATCH169,needed);
}

/** v170: offer a return-to-top collapse only after more than one batch is mounted. */
export function canCollapseChatPage170(rendered:unknown):boolean{
  return typeof rendered==='number'&&Number.isSafeInteger(rendered)&&
    rendered>CHAT_INBOX_BATCH169;
}
