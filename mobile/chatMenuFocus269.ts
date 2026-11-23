/** v269: Only an explicit and in-scope message-menu action can restore
 * keyboard focus after its native modal closes. Never focus merely because
 * an unrelated Edit/Reply composer is visible.
 */
export type ChatMenuFocusTicket269={
  kind:'edit'|'reply';scope:string;revision:number;messageId:string;
};
export type ChatMenuFocusTarget269='edit'|'reply'|null;
export function chatMenuFocusTarget269(
 ticket:ChatMenuFocusTicket269|null|undefined,
 currentScope:unknown,currentRevision:unknown,foreground:unknown,
 editId:unknown,replyId:unknown,writable:unknown,
):ChatMenuFocusTarget269{
 if(!ticket||typeof currentScope!=='string'||!currentScope||
    ticket.scope!==currentScope||
    !Number.isSafeInteger(currentRevision)||typeof currentRevision!=='number'||
    currentRevision<0||ticket.revision!==currentRevision||
    foreground!==true||writable!==true||
    typeof ticket.messageId!=='string'||!ticket.messageId||
    ticket.messageId.startsWith('local-'))return null;
 if(ticket.kind==='edit'&&editId===ticket.messageId)return 'edit';
 if(ticket.kind==='reply'&&replyId===ticket.messageId)return 'reply';
 return null;
}
