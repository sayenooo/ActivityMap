/**
 * v188: presentation-only grouping for adjacent, authorized group-photo rows.
 * This does NOT create or merge messages, alter chat read state, or fetch media.
 * The caller supplies IDs from visibleGroupPhotos124(serverMessages).
 */
export type PhotoAlbumRow188={
  id:string;
  sender_id:string;
  sent_at:string;
  media?:{kind?:string;status?:string}|null;
  deleted_at?:string|null;
  edited_at?:string|null;
  reply_to_id?:string|null;
  reactions?:readonly unknown[]|null;
  delivery?:unknown;
};
export type PhotoAlbumPosition188={
  placement:'single'|'first'|'middle'|'last';
  count:number;
  order:number;
};
const MAX_ROWS188=500;
const MAX_ALBUM188=4;
const MAX_GAP_MS188=2*60*1000;
const SINGLE188:PhotoAlbumPosition188={placement:'single',count:1,order:1};

function eligible188(row:PhotoAlbumRow188,ids:ReadonlySet<string>):boolean{
  return !!row&&typeof row.id==='string'&&ids.has(row.id)&&
    typeof row.sender_id==='string'&&row.sender_id.length>0&&
    row.media?.kind==='photo'&&row.media.status==='visible'&&
    !row.deleted_at&&!row.edited_at&&!row.reply_to_id&&
    !row.reactions?.length&&row.delivery===undefined&&
    typeof row.sent_at==='string';
}
function adjacent188(first:PhotoAlbumRow188,last:PhotoAlbumRow188,
  current:PhotoAlbumRow188,ids:ReadonlySet<string>):boolean{
  if(!eligible188(first,ids)||!eligible188(last,ids)||!eligible188(current,ids)||
    first.sender_id!==current.sender_id||last.sender_id!==current.sender_id)return false;
  const firstTime=Date.parse(first.sent_at);
  const lastTime=Date.parse(last.sent_at);
  const now=Date.parse(current.sent_at);
  if(!Number.isFinite(firstTime)||!Number.isFinite(lastTime)||!Number.isFinite(now)||
    now<lastTime||now-lastTime>MAX_GAP_MS188||now-firstTime>MAX_GAP_MS188)return false;
  return new Date(firstTime).toDateString()===new Date(now).toDateString();
}
/**
 * Returns one visual position PER original row, preserving FlatList index,
 * message selection, Reply/edit/delete, sender, timestamp and reactions.
 * At most four photos share a visual run; any exception breaks the run.
 */
export function photoAlbumPositions188(
  rows:readonly PhotoAlbumRow188[]|null|undefined,
  visiblePhotoIds:readonly string[]|null|undefined,
):PhotoAlbumPosition188[]{
  if(!Array.isArray(rows)||rows.length>MAX_ROWS188)return [];
  const positions=rows.map(()=>({...SINGLE188}));
  if(!Array.isArray(visiblePhotoIds)||visiblePhotoIds.length===0||
     visiblePhotoIds.length>100)return positions;
  const authorized=new Set(visiblePhotoIds);
  if(authorized.size!==visiblePhotoIds.length)return positions;

  function assign(start:number,end:number){
    const count=end-start;
    if(count<2)return;
    for(let i=start;i<end;i++){
      positions[i]={
        placement:i===start?'first':i===end-1?'last':'middle',
        count,order:i-start+1,
      };
    }
  }
  for(let index=0;index<rows.length;){
    if(!eligible188(rows[index],authorized)){index++;continue;}
    const start=index;
    let end=index+1;
    while(end<rows.length&&end-start<MAX_ALBUM188&&
      adjacent188(rows[start],rows[end-1],rows[end],authorized))end++;
    assign(start,end);
    index=end;
  }
  return positions;
}
