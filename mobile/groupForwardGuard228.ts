/**
 * v228: Forward is a separate network POST, not the group Send composer.
 * When the destination is the currently displayed activity, its locally
 * verified chat status must still be ACTIVE (e.g. not during v227 recheck,
 * a temporary outage or the activity's READ_ONLY phase).
 *
 * For another destination, the authenticated API performs the actual
 * membership/closing checks. Do not rely on this local guard as authorization.
 */
export function mayForwardToCurrentGroup228(
 destinationId:string,selectedActivityId:string|null,
 selectedChatStatus:'ACTIVE'|'READ_ONLY'|null,
):boolean{
 if(destinationId!==selectedActivityId)return true;
 return selectedChatStatus==='ACTIVE';
}
