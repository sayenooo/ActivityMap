/** v249: a SecureStore draft editor has a lifetime, not just a thread ID.
 * A -> B -> A may reuse the exact account/group key. Do not let an older
 * callback write into the newly opened A composer after that navigation.
 */
export type DraftEditorEpoch249={scope:string;revision:number};
export function nextDraftEditorEpoch249(
  current:DraftEditorEpoch249,scope:string,
):DraftEditorEpoch249{
  if(current.scope===scope)return current;
  return {scope,revision:current.revision+1};
}
/** A stale, unmounted or mismatched writer must not touch SecureStore. */
export function currentDraftEditor249(
  current:DraftEditorEpoch249,requestScope:string,
  requestRevision:number,mounted:boolean,
):boolean{
  return mounted===true&&typeof requestScope==='string'&&
    Number.isSafeInteger(current.revision)&&current.revision>=0&&
    Number.isSafeInteger(requestRevision)&&requestRevision>=0&&
    current.scope===requestScope&&current.revision===requestRevision;
}
