/** Strict client validation for private saved-message snapshots. */
export type SavedMessage={
 id:string;source_kind:'group'|'private';source_label:string;
 body:string;source_sent_at:string;saved_at:string;
};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validSavedMessage(item:unknown):item is SavedMessage{
 if(!item||typeof item!=='object')return false;
 const row=item as Record<string,unknown>;
 return typeof row.id==='string'&&uuid.test(row.id)
  &&(row.source_kind==='group'||row.source_kind==='private')
  &&typeof row.source_label==='string'&&row.source_label.trim().length>0
  &&row.source_label.length<=100&&typeof row.body==='string'
  &&row.body.length>0&&row.body.length<=2000
  &&typeof row.source_sent_at==='string'
  &&Number.isFinite(Date.parse(row.source_sent_at))
  &&typeof row.saved_at==='string'&&Number.isFinite(Date.parse(row.saved_at));
}
export function filterSavedMessages(items:SavedMessage[],query:string):SavedMessage[]{
 const term=query.trim().toLocaleLowerCase();
 return items.filter(row=>!term||
   row.body.toLocaleLowerCase().includes(term)||
   row.source_label.toLocaleLowerCase().includes(term));
}
