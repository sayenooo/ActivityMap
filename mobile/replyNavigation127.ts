/**
 * v127 Reply Navigation. Navigate ONLY between genuine, already-loaded
 * messages in the current authorized conversation, never by trusting a
 * reply_to_id alone or attempting an unrestricted server lookup.
 */
export type ReplyRow127={
  id:string;
  reply_to_id?:string|null;
  deleted_at?:string|null;
};

export type ReplyJump127={sourceId:string;targetId:string;targetIndex:number};

function isLoadedId127(id:unknown):id is string{
  return typeof id==='string'&&id.length>0&&id.length<=128&&!id.startsWith('local-');
}

function safeRows127(rows:readonly ReplyRow127[]):boolean{
  return Array.isArray(rows)&&rows.length>0&&rows.length<=200;
}

export function replyJump127(
  rows:readonly ReplyRow127[],sourceId:string,
):ReplyJump127|null{
  if(!safeRows127(rows)||!isLoadedId127(sourceId))return null;
  const source=rows.find(row=>row?.id===sourceId);
  if(!source||source.deleted_at||!isLoadedId127(source.reply_to_id))return null;
  const targetId=source.reply_to_id;
  if(targetId===sourceId)return null;
  const targetIndex=rows.findIndex(row=>row?.id===targetId&&!row.deleted_at);
  if(targetIndex<0)return null;
  return {sourceId,targetId,targetIndex};
}

export function replyReturnIndex127(
  rows:readonly ReplyRow127[],link:ReplyJump127|null,
):number|null{
  if(!safeRows127(rows)||!link||!isLoadedId127(link.sourceId)||
     !isLoadedId127(link.targetId))return null;
  const sourceIndex=rows.findIndex(row=>row?.id===link.sourceId&&
    !row.deleted_at&&row.reply_to_id===link.targetId);
  const targetVisible=rows.some(row=>row?.id===link.targetId&&!row.deleted_at);
  return sourceIndex>=0&&targetVisible?sourceIndex:null;
}
