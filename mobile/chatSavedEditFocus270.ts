/** v270: A delayed Save Edit ACK may only hand focus back to the
 * ordinary composer if the SAME edit intent still owns the screen.
 * No keyboard actions, storage, network calls or message contents here.
 */
export type SavedEditTicket270={
  scope:string;sessionRevision:number;editIntent:number;
  messageId:string;focusedAtSubmit:boolean;
};
export function allowSavedEditReturn270(
  ticket:SavedEditTicket270|null|undefined,
  scope:unknown,sessionRevision:unknown,editIntent:unknown,
  currentMessageId:unknown,foreground:unknown,writable:unknown,
  editorStillFocused:unknown,
):boolean{
  return !!ticket&&typeof scope==='string'&&scope.length>0&&
    ticket.scope===scope&&
    Number.isSafeInteger(sessionRevision)&&typeof sessionRevision==='number'&&sessionRevision>=0&&
    ticket.sessionRevision===sessionRevision&&
    Number.isSafeInteger(editIntent)&&typeof editIntent==='number'&&editIntent>=0&&
    ticket.editIntent===editIntent&&
    typeof ticket.messageId==='string'&&ticket.messageId.length>0&&
    !ticket.messageId.startsWith('local-')&&
    currentMessageId===ticket.messageId&&ticket.focusedAtSubmit===true&&
    editorStillFocused===true&&foreground===true&&writable===true;
}
