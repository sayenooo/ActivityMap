/** v268: Restore the ordinary composer after an explicit Cancel Edit only
 * when the editing TextInput genuinely had focus. An old group/DM/session
 * must never open another conversation's keyboard.
 * Pure presentation; it never changes drafts or saved messages.
 */
export type CancelEditFocusTicket268={
  scope:string;revision:number;wasFocused:boolean;
};
export function shouldRestoreCancelEditFocus268(
  ticket:CancelEditFocusTicket268|null|undefined,
  scope:unknown,revision:unknown,foreground:unknown,
  draftReady:unknown,draftError:unknown,stillEditing:unknown,
):boolean{
  return !!ticket&&ticket.wasFocused===true&&
    typeof scope==='string'&&scope.length>0&&ticket.scope===scope&&
    Number.isSafeInteger(revision)&&typeof revision==='number'&&revision>=0&&
    ticket.revision===revision&&foreground===true&&draftReady===true&&
    draftError===false&&stillEditing===false;
}
