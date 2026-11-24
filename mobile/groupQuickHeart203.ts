import {quickHeartAllowed128} from './messageGestures128.ts';

export type QuickHeartMessage203={
  id?:unknown;
  deleted_at?:unknown;
  media?:unknown;
  reactions?:readonly {emoji?:unknown;mine?:unknown}[]|null;
};

/**
 * Quick heart gestures mean "add ❤️", not "toggle ❤️".
 * Existing selected reaction chips and long-press choices remain the
 * deliberate way to remove or replace a reaction.
 *
 * The caller separately checks group write permissions, foreground state,
 * the current request lock and whether content is a GIF.
 */
export function groupQuickHeartAllowed203(
  message:QuickHeartMessage203|null|undefined,
  isGif:boolean,
):boolean{
  if(!message||!quickHeartAllowed128(message)||isGif||!!message.media)return false;
  if(message.reactions!=null&&!Array.isArray(message.reactions))return false;
  return !message.reactions?.some(reaction=>
    reaction?.emoji==='❤️'&&reaction.mine===true);
}
