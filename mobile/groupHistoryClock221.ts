/** v221: prevent out-of-order GET responses from replacing newer, confirmed chat history. */
export type GroupHistoryClock221={
 scope:string;revision:number;lastStarted:number;lastApplied:number;writeBarrier:number;
};
export type GroupHistoryTicket221={revision:number;sequence:number};
export function nextGroupHistoryScope221(c:GroupHistoryClock221,scope:string):GroupHistoryClock221{
 return c.scope===scope?c:{scope,revision:c.revision+1,lastStarted:0,lastApplied:0,writeBarrier:0};
}
export function beginGroupHistoryRead221(c:GroupHistoryClock221):{
 clock:GroupHistoryClock221;ticket:GroupHistoryTicket221;
}{
 const sequence=c.lastStarted+1;
 return {clock:{...c,lastStarted:sequence},ticket:{revision:c.revision,sequence}};
}
export function canAcceptGroupHistory221(c:GroupHistoryClock221,t:GroupHistoryTicket221):boolean{
 return Number.isSafeInteger(t.revision)&&t.revision>=0&&
  Number.isSafeInteger(t.sequence)&&t.sequence>0&&
  t.revision===c.revision&&t.sequence<=c.lastStarted&&
  t.sequence>c.lastApplied&&t.sequence>c.writeBarrier;
}
export function acceptGroupHistory221(c:GroupHistoryClock221,t:GroupHistoryTicket221):GroupHistoryClock221{
 return canAcceptGroupHistory221(c,t)?{...c,lastApplied:t.sequence}:c;
}
export function barrierGroupHistoryWrite221(c:GroupHistoryClock221):GroupHistoryClock221{
 return {...c,writeBarrier:Math.max(c.writeBarrier,c.lastStarted)};
}

/** v223: a verified 401/403 or explicit chat leave cancels every pending GET
 * and message-write UI callback in this same group, without changing IDs.
 * Later fresh revalidation can start a new history revision.
 */
export function revokeGroupHistory223(c:GroupHistoryClock221):GroupHistoryClock221{
 return {...c,revision:c.revision+1,lastStarted:0,lastApplied:0,writeBarrier:0};
}
