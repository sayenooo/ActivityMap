/** v278: The Direct chat should prioritize messages over activity utilities.
 * Count ONLY already-loaded invitation cards; an existing supported shortcut
 * or unread invitation can expose the accordion even with one or zero cards.
 * No network/presence/participation assumptions are made here.
 */
export function directSharedEventsDeck278(
  invitationCount:unknown,
  hasEventShortcut:unknown,
  canJumpUnread:unknown,
  expanded:unknown,
  searching:unknown,
):{available:boolean;expanded:boolean;count:number}{
  const loaded=typeof invitationCount==='number'&&
    Number.isSafeInteger(invitationCount)&&invitationCount>=0
    ?invitationCount:0;
  const shortcut=hasEventShortcut===true;
  const jump=canJumpUnread===true;
  const available=loaded>1||shortcut||jump;
  return {
    available,
    expanded:available&&expanded===true&&searching!==true,
    count:available?Math.max(loaded,1):0,
  };
}
