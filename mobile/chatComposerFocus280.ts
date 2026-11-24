/** v280: Native focus events may arrive after a chat/account/foreground
 * transition. Only a currently committed and foreground conversation may
 * cancel queued Reply/Search scrolls when the user begins editing text.
 *
 * Pure guard: it neither changes the draft nor moves the message viewport.
 */
export function composerFocusOwnsJump280(
  renderedScope:unknown,
  committedScope:unknown,
  renderedForeground:unknown,
  committedForeground:unknown,
):boolean{
  return typeof renderedScope==='string'&&renderedScope.length>0&&
    renderedScope===committedScope&&
    renderedForeground===true&&committedForeground===true;
}
