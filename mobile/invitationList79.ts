import type {ChatInvitation78} from './invitationBrowse78.ts';

export const INVITATIONS_PER_PAGE79=4;

export type InvitationPage79={
  rows:ChatInvitation78[];
  page:number;
  pages:number;
  total:number;
};

/**
 * An in-memory overview of already validated event cards. Newest first.
 * Small pages keep the drawer usable on an iPhone mini even if the last 100
 * authenticated messages all contain invitations. No booking, network call,
 * notification, or persistent message cache is involved.
 */
export function invitationPage79(items:readonly ChatInvitation78[],requestedPage:number):InvitationPage79{
  if(!Array.isArray(items)||!Number.isSafeInteger(requestedPage))return {
    rows:[],page:0,pages:0,total:0,
  };
  const total=items.length;
  const pages=Math.ceil(total/INVITATIONS_PER_PAGE79);
  const page=pages?Math.min(Math.max(0,requestedPage),pages-1):0;
  const start=page*INVITATIONS_PER_PAGE79;
  // listChatInvitations78 orders oldest to newest.
  // Read without changing the source array, so v78 navigation keeps its order.
  const rows=items.slice().reverse().slice(start,start+INVITATIONS_PER_PAGE79);
  return {rows,page,pages,total};
}
