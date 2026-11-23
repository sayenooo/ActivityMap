/** v263: a non-destructive overflow action for Direct inbox cards.
 * A pinned cue is informational, never a quick-unpin button.
 * Labels contain only authorized display names, never private previews.
 */
import {compactInboxPreview262} from './chatInboxPreview262.ts';

export function pinnedChatCue263(pinned:unknown,archived:unknown):boolean{
  return pinned===true&&archived!==true;
}

export function inboxActionLabel263(
  name:unknown,pinned:unknown,archived:unknown,
):string{
  const safeName=Array.from(compactInboxPreview262(name)).slice(0,70).join('')||'conversation';
  return 'Chat actions: '+safeName+(pinnedChatCue263(pinned,archived)?' · Pinned':'');
}
