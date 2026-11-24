/** v265: navigation ticket from a group Reply composer to its original.
 * Only a still-visible, server-confirmed selected Reply in the same
 * foreground group can offer Back to writing. No content, text or JWT is
 * stored in this state, and it never grants access.
 */
export type GroupComposerReturn265={
  scope:string;revision:number;originalId:string;
};
export function canReturnToGroupComposer265(
  ticket:GroupComposerReturn265|null|undefined,
  scope:string,
  revision:number,
  originalId:string|null|undefined,
  foreground:boolean,
  writable:boolean,
):boolean{
  return !!ticket&&typeof scope==='string'&&scope.length>0&&
    Number.isSafeInteger(revision)&&revision>=0&&
    ticket.scope===scope&&ticket.revision===revision&&
    typeof originalId==='string'&&originalId.length>0&&
    ticket.originalId===originalId&&foreground===true&&writable===true;
}
