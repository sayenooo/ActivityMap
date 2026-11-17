/** Pure client media validation; no Expo or React Native imports in Node tests. */
export type GroupMedia = {kind:'photo'|'video';status:'visible'|'pending'|'removed'};
export type GroupSettings = {
 can_manage:boolean;allow_photos:boolean;allow_videos:boolean;
 review_media:boolean;pinned_message_id:string|null;
};
export function isValidGroupMedia(value:unknown):value is GroupMedia {
 if(!value||typeof value!=='object')return false;
 const row=value as Record<string,unknown>;
 return (row.kind==='photo'||row.kind==='video') &&
   (row.status==='visible'||row.status==='pending'||row.status==='removed');
}
export function sizeWithinLimit(size:number|undefined,kind:'photo'|'video'):boolean {
 return size===undefined||(Number.isFinite(size)&&size>=128&&
   size<=(kind==='photo'?3000000:15000000));
}
