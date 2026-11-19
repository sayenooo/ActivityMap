/** v130 shared chat composer rules. Server text contract is 1–2000 characters. */
export const CHAT_TEXT_LIMIT130 = 2000;
export const CHAT_LIMIT_WARNING_AT130 = 1800;

/** Keep normal conversations quiet; show a readable counter near the limit. */
export function composerLimitHint130(value:unknown):string{
  if(typeof value!=='string')return '';
  const length=value.length;
  if(length<CHAT_LIMIT_WARNING_AT130)return '';
  if(length>CHAT_TEXT_LIMIT130)
    return `${length} / ${CHAT_TEXT_LIMIT130} · Shorten message`;
  if(length===CHAT_TEXT_LIMIT130)
    return `${length} / ${CHAT_TEXT_LIMIT130} · Limit reached`;
  return `${length} / ${CHAT_TEXT_LIMIT130}`;
}

/** Only discard a confirmed private send if no newer typing has replaced it. */
export function shouldClearConfirmedDraft130(
  submitted:unknown,current:unknown,
):boolean{
  return typeof submitted==='string'&&submitted.length>0&&
    typeof current==='string'&&current===submitted;
}
