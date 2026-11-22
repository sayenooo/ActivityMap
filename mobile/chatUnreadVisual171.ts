/**
 * v171: message and unread status remain server-authoritative.
 * This pure presentation helper neither derives read receipts from previews
 * nor shares hidden message bodies with screen readers.
 */
export function isUnreadChat171(value:unknown):boolean{
  return typeof value==='number'&&Number.isSafeInteger(value)&&value>0;
}

/** Accessible label suffix for a verified, nonzero unread count. */
export function unreadChatLabel171(value:unknown):string{
  if(!isUnreadChat171(value))return '';
  const count=value as number;
  return ` · ${count>99?'99+':count} unread message${count===1?'':'s'}`;
}
