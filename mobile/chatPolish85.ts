import type {InvitationGroupFilter83} from './invitationGroups83.ts';

/** Pure presentation labels; no server status or unread state is inferred. */
export function privateChatSubtitle85(loadedCount:number,loading:boolean):string{
  if(loading)return 'Loading private conversation…';
  if(!Number.isSafeInteger(loadedCount)||loadedCount<0||loadedCount>100)
    return 'Private conversation';
  if(loadedCount===0)return 'Private conversation';
  return loadedCount===1?'1 recent message · Private chat':
    loadedCount+' recent messages · Private chat';
}

const GROUP_LABELS85:Record<InvitationGroupFilter83,string>={
  all:'all dates',today:'Today',week:'This week',
  later:'Later',older:'Past / unclear',
};

/**
 * A selected group with zero matching loaded cards is NOT evidence that
 * there are no events; the list is limited to locally loaded invitation DMs.
 */
export function invitationEmptyHint85(
  selected:InvitationGroupFilter83,totalVisible:number,
):string{
  if(!Number.isSafeInteger(totalVisible)||totalVisible<0||totalVisible>100)return '';
  const label=GROUP_LABELS85[selected];
  if(!label)return '';
  return selected==='all'?'Only the latest 100 loaded messages are searched.':
    'No matching invitations in '+label+'. Try All dates or clear filters.';
}

/** Only enable Clear when text is actually present (including stray spaces). */
export function canClearMessageSearch85(query:unknown):boolean{
  return typeof query==='string'&&query.length>0&&query.length<=100;
}
