/** v243 — preserve encrypted group drafts until a confirmed Send.
 * The parent keeps the submitted text in the existing per-thread SecureStore
 * vault. This pure helper only masks the composer (without saving/fetching).
 */
export function groupVisibleDraft243(draft:unknown,hidden:unknown):string{
  if(typeof draft!=='string')return '';
  return typeof hidden==='string'&&hidden.length>0&&hidden===draft?'':draft;
}

/** A failed outbox item must not overwrite a different pending submission.
 * When that submission is hidden, treat its preserved draft as occupied.
 * The caller still verifies Reply targets and requires explicit user action.
 */
export function groupRecoverableDraft243(
  draft:unknown,hidden:unknown,failedContent:unknown,
  sameAttempt=true,
):string{
  if(typeof draft!=='string')return '';
  // Two outstanding sends may have exactly the same text. A failed older
  // attempt must not replace a newer hidden submission's draft.
  if(typeof hidden==='string'&&hidden.length>0&&hidden===draft&&
     (!sameAttempt||hidden.trim()!==failedContent))return draft;
  return groupVisibleDraft243(draft,hidden);
}
