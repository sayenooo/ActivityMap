/** v260: a focused Instagram Direct-inspired folder rail.
 * Only presentation changes: all entries still use the server-authorized
 * unified inbox. Advanced folders remain reachable and selected ones stay
 * visible after collapsing, including programmatic invitation shortcuts.
 */
import type {ChatFolder} from './unifiedChats';
export type InboxFolder260={value:ChatFolder;label:string};
const primary260:readonly ChatFolder[]=['all','unread','private','groups'];
const secondary260:readonly ChatFolder[]=['pinned','drafts','invitations','archived'];

export function primaryInboxFolders260<T extends InboxFolder260>(
  folders:readonly T[],selected:ChatFolder,expanded:boolean,
):T[]{
  const byValue=new Map(folders.map(item=>[item.value,item]));
  const primary=primary260.flatMap(value=>{
    const item=byValue.get(value);return item?[item]:[];
  });
  // On narrow phones a selected advanced chip must appear BEFORE the primary
  // rail; appending it would leave the selected context off-screen in the
  // horizontal scroll even though it existed in the React tree.
  if(!expanded&&!primary260.includes(selected)){
    const active=byValue.get(selected);
    if(active)return [active,...primary];
  }
  return primary;
}
export function secondaryInboxFolders260<T extends InboxFolder260>(
  folders:readonly T[],
):T[]{
  const byValue=new Map(folders.map(item=>[item.value,item]));
  return secondary260.flatMap(value=>{
    const item=byValue.get(value);return item?[item]:[];
  });
}
export function advancedFolderSelected260(selected:ChatFolder):boolean{
  return secondary260.includes(selected);
}
