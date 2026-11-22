import type {ChatFolder} from './unifiedChats';

/**
 * v168: A discoverable shortcut to Unread above the horizontally scrolling
 * inbox folders. Counts are produced only from currently authorized,
 * nonarchived chat rows. Never mark messages read or expose hidden previews.
 */
export function unreadQuickTarget168(
  folder:ChatFolder, activeUnread:unknown,
):'all'|'unread'|null{
  if(folder==='unread')return 'all';
  if(!Number.isSafeInteger(activeUnread)||
     typeof activeUnread!=='number'||activeUnread<=0)return null;
  return 'unread';
}
