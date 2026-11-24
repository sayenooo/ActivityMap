import {OFFLINE_CHAT_NOTICE225,RECHECK_CHAT_NOTICE227}
  from './groupRefreshRecovery225.ts';

/**
 * v242: temporary network trouble and access revalidation are NOT evidence
 * that a real group conversation has closed. Only known local pause notices
 * are retryable; ordinary READ_ONLY status stays closed and never sends.
 */
export type GroupReadOnlyComposer242={text:string;retryable:boolean};
export function groupReadOnlyComposer242(
  status:unknown,notice:unknown,
  closedText='Messaging is closed. You can still read the conversation.',
):GroupReadOnlyComposer242{
  if(status!=='READ_ONLY')return {text:'',retryable:false};
  if(notice===OFFLINE_CHAT_NOTICE225)
    return {text:'Connection interrupted. Sending is paused until chat access is verified.',retryable:true};
  if(notice===RECHECK_CHAT_NOTICE227)
    return {text:'Checking chat access. Sending will resume once access is verified.',retryable:true};
  return {text:closedText,retryable:false};
}
