/** v282: A memoized Direct reaction chip/swipe can outlive its message.
 * Only an explicitly foreground, committed peer/account/token and the
 * canonical loaded server message may authorize the action. No fetching.
 */
export type DirectReactionTarget282={
  id:string;sender_id:string;sent_at:string;deleted_at?:string|null;
};
export function currentDirectReaction282<T extends DirectReactionTarget282>(
  requested:T|null|undefined,
  committedRows:readonly T[]|null|undefined,
  renderedScope:unknown,
  committedScope:unknown,
  foreground:unknown,
):T|null{
  if(foreground!==true||typeof renderedScope!=='string'||
     !renderedScope||renderedScope!==committedScope||
     !requested||typeof requested.id!=='string'||
     !requested.id||requested.id.startsWith('local-')||
     typeof requested.sender_id!=='string'||!requested.sender_id||
     typeof requested.sent_at!=='string'||!requested.sent_at||
     !Array.isArray(committedRows)||committedRows.length>100)return null;
  // A duplicate ID is not an unambiguous target. Do not guess which row
  // should own a reaction after a malformed or changing server snapshot.
  let current:T|null=null;
  for(const row of committedRows){
    if(row?.id!==requested.id)continue;
    if(current)return null;
    current=row;
  }
  if(!current||current.sender_id!==requested.sender_id||
     current.sent_at!==requested.sent_at||!!current.deleted_at)return null;
  return current;
}
