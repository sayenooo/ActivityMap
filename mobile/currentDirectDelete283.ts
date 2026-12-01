import {currentDirectReaction282} from './currentDirectReaction282.ts';
import type {DirectReactionTarget282} from './currentDirectReaction282.ts';

/** v283: a native destructive Alert can outlive its Direct conversation.
 * Confirmation must be authorized AGAIN at tap time, not only when opened.
 * The generation distinguishes A -> B -> A even with the same account/token.
 */
export type DirectDeleteTicket283<T extends DirectReactionTarget282>={
  scope:string;generation:number;message:T;
};
export function currentDirectDelete283<T extends DirectReactionTarget282>(
  ticket:DirectDeleteTicket283<T>|null|undefined,
  committed:{scope:string;rows:readonly T[]}|null|undefined,
  renderedScope:unknown,
  currentGeneration:unknown,
  foreground:unknown,
  currentUser:unknown,
  busy:unknown,
):T|null{
  if(!ticket||typeof ticket.scope!=='string'||!ticket.scope||
     ticket.scope!==renderedScope||
     !Number.isSafeInteger(ticket.generation)||ticket.generation<1||
     ticket.generation!==currentGeneration||
     !committed||committed.scope!==ticket.scope||
     foreground!==true||busy!==false||
     typeof currentUser!=='string'||!currentUser||
     ticket.message?.sender_id!==currentUser)return null;
  const current=currentDirectReaction282(
    ticket.message,committed.rows,ticket.scope,committed.scope,foreground);
  return current?.sender_id===currentUser?current:null;
}
