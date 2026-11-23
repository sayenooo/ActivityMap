/**
 * v248 — A positively acknowledged quick ❤️ can display 'syncing' only until
 * the next accepted, post-write server-history snapshot. Never equate an
 * unrelated optimistic send/edit or React re-render with a verified GET.
 */
export type HeartReadMark248={
  revision:number;
  marks:readonly {messageId:string;acceptedSequenceAtTap:number}[];
};
const MAX_MARKS248=100;
const valid248=(revision:unknown,messageId:unknown,sequence:unknown):messageId is string=>
  typeof revision==='number'&&Number.isSafeInteger(revision)&&revision>=0&&
  typeof messageId==='string'&&messageId.length>0&&messageId.length<=128&&
  !messageId.startsWith('local-')&&typeof sequence==='number'&&
  Number.isSafeInteger(sequence)&&sequence>=0;

/** Save the history watermark observed when the gesture STARTED, not when
 * the callback returned — the awaited POST may already have refreshed GET.
 */
export function rememberHeartReadMark248(
  record:HeartReadMark248,revision:number,messageId:unknown,sequence:number,
):HeartReadMark248{
  if(!valid248(revision,messageId,sequence))return record;
  const old=record.revision===revision?record.marks:[];
  return {revision,marks:[...old.filter(mark=>mark.messageId!==messageId),
    {messageId,acceptedSequenceAtTap:sequence}].slice(-MAX_MARKS248)};
}
export function clearHeartReadMark248(
  record:HeartReadMark248,revision:number,messageId:unknown,
):HeartReadMark248{
  if(!valid248(revision,messageId,0)||record.revision!==revision||
     !record.marks.some(mark=>mark.messageId===messageId))return record;
  return {revision,marks:record.marks.filter(mark=>mark.messageId!==messageId)};
}
/** Once a newer accepted GET exists, show server truth (even if the heart
 * was removed on a different device) instead of endless 'syncing'.
 */
export function heartAwaitingFreshHistory248(
  record:HeartReadMark248,revision:number,messageId:unknown,currentSequence:number,
):boolean{
  if(!valid248(revision,messageId,currentSequence)||record.revision!==revision)return false;
  const mark=record.marks.find(value=>value.messageId===messageId);
  return !!mark&&currentSequence<=mark.acceptedSequenceAtTap;
}
