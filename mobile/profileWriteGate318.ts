/** Serialize profile writes per account generation. Old completions cannot
 * release another account's operation. Never store credentials in tickets. */
export class ProfileWriteGate318 {
 private active:{generation:number;ticket:object}|null=null;
 acquire(generation:number):object|null{
  if(this.active?.generation===generation)return null;
  const ticket={};this.active={generation,ticket};return ticket;
 }
 owns(ticket:object):boolean{return this.active?.ticket===ticket;}
 release(ticket:object):boolean{
  if(!this.owns(ticket))return false;
  this.active=null;return true;
 }
 invalidate():void{this.active=null;}
}
