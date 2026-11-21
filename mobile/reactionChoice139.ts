import {REACTION_EMOJIS} from './chatMedia.ts';

/**
 * v139: a truthful, accessible reaction-picker option.
 * These are display hints based only on reactions already returned by the
 * verified group/DM API. Mutations still go through the existing endpoints.
 */
export type ReactionChoice139={
  selected:boolean;
  count:number;
  label:string;
};

export function reactionChoice139(
  reactions:unknown,
  emoji:unknown,
  conversation:'group'|'private',
):ReactionChoice139{
  const kind=conversation==='private'?'private':'group';
  if(typeof emoji!=='string'||!REACTION_EMOJIS.some(item=>item===emoji))
    return {selected:false,count:0,label:'Unavailable reaction'};
  const list=Array.isArray(reactions)&&reactions.length<=REACTION_EMOJIS.length
    ?reactions:null;
  const match=list?.find(row=>row&&typeof row==='object'&&row.emoji===emoji);
  const count=typeof match?.count==='number'&&Number.isSafeInteger(match.count)&&
    match.count>0&&match.count<=1000000?match.count:0;
  const selected=count>0&&match?.mine===true;
  const action=selected?'Remove your':'Add';
  const suffix=count>0?` · ${count} total`:'';
  return {selected,count,label:`${action} ${emoji} reaction ${selected?'from':'to'} ${kind} message${suffix}`};
}
