import type {FriendAction,FriendEntry} from './friends.ts';

/** One synchronous mutation owner; releasing an obsolete ticket cannot
 * unlock a later operation after a session or refresh invalidation. */
export class FriendActionGate317 {
 private active:object|null=null;
 acquire():object|null{
  if(this.active)return null;
  return this.active={};
 }
 owns(ticket:object):boolean{return this.active===ticket;}
 release(ticket:object):boolean{
  if(!this.owns(ticket))return false;
  this.active=null;return true;
 }
 invalidate():void{this.active=null;}
 busy():boolean{return this.active!==null;}
}

/** Local list eligibility, not an authorization substitute. */
export function friendActionAllowed317(
 action:FriendAction|'block'|'unblock',status:FriendEntry['status']|null,
 blocked:boolean,friendsReady:boolean,blocksReady:boolean,
):boolean{
 if(action==='unblock')return blocksReady&&blocked;
 if(!friendsReady||blocked)return false;
 if(action==='block')return status!==null;
 if(action==='accept'||action==='decline')return status==='incoming';
 if(action==='cancel')return status==='outgoing';
 if(action==='remove')return status==='friends';
 return false; // New requests originate from a shared member profile.
}
