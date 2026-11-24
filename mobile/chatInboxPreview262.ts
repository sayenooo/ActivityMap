/** v262: safe one-line presentation for an already authorized inbox preview.
 * This does not persist, index, transmit, or infer delivery/read state.
 */
export const MAX_INBOX_PREVIEW262=112;
/** Prevent multiline controls and directional overrides from dominating cards.
 * Retain regular text and Unicode emoji; do not change the API message body.
 */
export function compactInboxPreview262(value:unknown):string{
  if(typeof value!=='string')return '';
  const oneLine=value
    .replace(/[\u0000-\u001f\u007f-\u009f]/g,' ')
    .replace(/[\u202a-\u202e\u2066-\u2069]/g,'')
    .replace(/\s+/gu,' ').trim();
  const points=Array.from(oneLine);
  if(points.length<=MAX_INBOX_PREVIEW262)return oneLine;
  return points.slice(0,MAX_INBOX_PREVIEW262-1).join('').trimEnd()+'…';
}
/** Presentation emphasis, never a fabricated delivery/online/read receipt. */
export type InboxPreviewTone262='hidden'|'draft'|'invitation'|'unread'|'normal';
export function inboxPreviewTone262(
  hidden:boolean,hasDraft:boolean,isInvitation:boolean,unread:boolean,
):InboxPreviewTone262{
  if(hidden)return 'hidden';
  if(hasDraft)return 'draft';
  if(isInvitation)return 'invitation';
  return unread?'unread':'normal';
}
