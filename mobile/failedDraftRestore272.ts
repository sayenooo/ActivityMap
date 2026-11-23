/** v272: Failed/ambiguous sends may be restored into a composer for
 * explicit user review, never resent automatically. An active Edit, a newer
 * draft, a missing Reply original, stale conversation or read-only state
 * must keep the failed text available via Copy without mutating the editor.
 * v273: A preselected Reply is also a live composer intent: do not overwrite
 * it or attach an unrelated failed plain message to that Reply.
 */
export type FailedDraftRestore272={
  draft:unknown;draftReady:unknown;draftError:unknown;
  editing:unknown;sending:unknown;foreground:unknown;
  writable:unknown;scopeCurrent:unknown;sourceAvailable:unknown;
  replyComposerFree:unknown;
};
export function canRestoreFailedDraft272(state:FailedDraftRestore272|null|undefined):boolean{
  return !!state&&typeof state.draft==='string'&&
    state.draft.trim().length===0&&state.draftReady===true&&
    state.draftError===false&&state.editing===false&&
    state.sending===false&&state.foreground===true&&
    state.writable===true&&state.scopeCurrent===true&&
    state.sourceAvailable===true&&state.replyComposerFree===true;
}
