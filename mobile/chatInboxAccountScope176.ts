/**
 * v176: Chats search and selected folder are temporary UI state belonging
 * only to the active signed-in account. Never persist queries or use a
 * previous account's search/filter while a new account mounts.
 */
import type {ChatFolder} from './unifiedChats';

export type ChatInboxView176={
  accountId:string;
  search:string;
  folder:ChatFolder;
};

const folders176:readonly ChatFolder[]=[
  'all','pinned','drafts','archived','unread','invitations','groups','private',
];

export function chatInboxViewFor176(
  previous:ChatInboxView176|null|undefined,accountId:string,
):ChatInboxView176{
  if(typeof accountId!=='string'||!accountId.trim())
    return {accountId:'',search:'',folder:'all'};
  if(!previous||previous.accountId!==accountId)
    return {accountId,search:'',folder:'all'};
  return {
    accountId,
    search:typeof previous.search==='string'?previous.search:'',
    folder:folders176.includes(previous.folder)?previous.folder:'all',
  };
}

export function updateChatSearch176(
  previous:ChatInboxView176|null|undefined,accountId:string,next:string,
):ChatInboxView176{
  const current=chatInboxViewFor176(previous,accountId);
  return {...current,search:typeof next==='string'?next:''};
}

export function updateChatFolder176(
  previous:ChatInboxView176|null|undefined,accountId:string,next:ChatFolder,
):ChatInboxView176{
  const current=chatInboxViewFor176(previous,accountId);
  return {...current,folder:folders176.includes(next)?next:'all'};
}
