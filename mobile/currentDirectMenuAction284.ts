import {currentDirectReaction282} from './currentDirectReaction282.ts';
import type {DirectReactionTarget282} from './currentDirectReaction282.ts';

/** v284: a native Copy/Forward/Save press can outlive the menu that rendered
 * it. Recheck the exact committed menu opening AND current server history.
 * No text is copied, forwarded or saved by this pure authorization guard.
 */
export type DirectMenuTicket284={
  scope:string;
  generation:number;
  messageId:string;
};
export function currentDirectMenuAction284<T extends DirectReactionTarget282>(
  message:T|null|undefined,
  committedHistory:{scope:string;rows:readonly T[]}|null|undefined,
  renderedScope:unknown,
  renderedTicket:DirectMenuTicket284|null|undefined,
  committedTicket:DirectMenuTicket284|null|undefined,
  currentGeneration:unknown,
  foreground:unknown,
):T|null{
  if(!renderedTicket||renderedTicket!==committedTicket||
     typeof renderedScope!=='string'||!renderedScope||
     renderedTicket.scope!==renderedScope||
     !Number.isSafeInteger(renderedTicket.generation)||
     renderedTicket.generation<1||
     renderedTicket.generation!==currentGeneration||
     !message||renderedTicket.messageId!==message.id||
     !committedHistory||committedHistory.scope!==renderedScope)return null;
  return currentDirectReaction282(
    message,committedHistory.rows,renderedScope,
    committedHistory.scope,foreground);
}
