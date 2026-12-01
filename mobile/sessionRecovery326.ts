import {ApiHttpError} from './api.ts';

/** Credential removal requires a real HTTP 401, never a message string. */
export function isSessionRejected326(reason:unknown):boolean{
 return reason instanceof ApiHttpError&&reason.status===401;
}

/** Rate limits get a longer minimum pause; retry delays are capped at five minutes. */
export function refreshRetryDelay326(failures:number,reason:unknown):number{
 const attempt=Number.isFinite(failures)?Math.max(1,Math.min(6,Math.floor(failures))):1;
 const base=reason instanceof ApiHttpError&&reason.status===429?60_000:10_000;
 return Math.min(300_000,base*2**(attempt-1));
}

/** Retry deadline is independent of the JWT's actual expiry. */
export function nextRefreshDelay326(now:number,expiresAt:number,retryAt?:number):number{
 if(retryAt!==undefined)return Math.max(1_000,Math.min(300_000,retryAt-now));
 return Math.max(1_000,expiresAt-now-90_000);
}
