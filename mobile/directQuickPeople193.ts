import type {UnifiedChat} from './unifiedChats.ts';

export type DirectQuickPerson193=Extract<UnifiedChat,{kind:'private'}>;
/**
 * A small Instagram-Direct-inspired people row, NOT Instagram stories/notes.
 * Only use server-authorized private conversations from the current account.
 * Archived conversations and duplicate peers are excluded; no online status
 * or read receipts are guessed, and no message preview is accessed.
 */
export function directQuickPeople193(
  rows:readonly UnifiedChat[]|null|undefined,
  archivedKeys:ReadonlySet<string>,
  limit=8,
):DirectQuickPerson193[]{
  if(!Array.isArray(rows)||rows.length===0)return [];
  // A disabled shortcut row must never silently fall back to eight people.
  // Invalid limits remain a safe, empty selection instead of expanding UI.
  if(!Number.isInteger(limit)||limit<=0)return [];
  const max=Math.min(limit,8);
  const seen=new Set<string>();
  const result:DirectQuickPerson193[]=[];
  const sorted=[...rows].filter((row):row is DirectQuickPerson193=>
    !!row&&row.kind==='private'&&
    !!row.peer?.user_id&&!!row.title.trim()&&
    !archivedKeys.has(row.key)&&row.key===`private:${row.peer.user_id}`
  ).sort((left,right)=>{
    const a=Date.parse(left.timestamp??'')||0;
    const b=Date.parse(right.timestamp??'')||0;
    return b-a||left.key.localeCompare(right.key);
  });
  for(const row of sorted){
    if(seen.has(row.peer.user_id))continue;
    seen.add(row.peer.user_id);
    result.push(row);
    if(result.length>=max)break;
  }
  return result;
}
