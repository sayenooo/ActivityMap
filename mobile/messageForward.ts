/** Safe, explicit text-only message sharing. Never forwards attachments or deleted content. */
export type ForwardTarget={kind:'group'|'private';id:string;title:string};
export const FORWARD_PREFIX='↪ Forwarded\n';
export const MAX_CHAT_TEXT=2000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type TextMessage={id:string;content:string;deleted_at?:string|null;media?:unknown};
export function copyableMessage(message:TextMessage|null|undefined):boolean{
 return !!message&&uuid.test(message.id)&&!message.deleted_at&&!message.media&&
  typeof message.content==='string'&&message.content.trim().length>0;
}
export function forwardableMessage(message:TextMessage|null|undefined):boolean{
 return copyableMessage(message)&&
  FORWARD_PREFIX.length+message!.content.trim().length<=MAX_CHAT_TEXT;
}

export function forwardContent(text:string):string{
 const content=text.trim();
 if(content.length===0||FORWARD_PREFIX.length+content.length>MAX_CHAT_TEXT)
   throw new Error('This message is too long to forward.');
 return FORWARD_PREFIX+content;
}

export function validForwardTarget(value:unknown):value is ForwardTarget{
 if(!value||typeof value!=='object')return false;
 const v=value as Record<string,unknown>;
 return (v.kind==='group'||v.kind==='private')&&typeof v.id==='string'&&
   uuid.test(v.id)&&typeof v.title==='string'&&v.title.trim().length>0;
}

export function filterForwardTargets(
 targets:ForwardTarget[],query:string,
):ForwardTarget[]{
 const term=query.trim().toLocaleLowerCase();
 const unique=new Set<string>();
 return targets.filter(row=>{
   if(!validForwardTarget(row))return false;
   const key=row.kind+':'+row.id.toLowerCase();
   if(unique.has(key))return false;
   unique.add(key);
   return !term||row.title.toLocaleLowerCase().includes(term);
 }).slice(0,80);
}
