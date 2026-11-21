import {pinnedMessagePreview121} from './chatChrome121.ts';
import type {PinnedPreview121} from './chatChrome121.ts';

/**
 * Presentation hint ONLY for a server-confirmed pinned UUID. The latest
 * loaded messages may not contain it; do not claim it can be opened.
 */
export function pinnedStrip122(
 pinnedId: string | null | undefined,
 pinnedMessage: PinnedPreview121 | null | undefined,
): {visible:boolean;canJump:boolean;preview:string} {
 const visible=typeof pinnedId==='string'&&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(pinnedId);
 if(!visible)return {visible:false,canJump:false,preview:''};
 if(!pinnedMessage)return {visible:true,canJump:false,
  preview:'Older pinned message · Not in recent history'};
 return {visible:true,canJump:true,preview:pinnedMessagePreview121(pinnedMessage)};
}

/** Native uploads remain disabled until iOS testing proves their stability. */
export function attachmentOptions122(
 hasTextMedia: boolean, hasUpload: boolean, uploadsPaused: boolean,
): {stickers:boolean;gif:boolean;gallery:boolean;available:boolean} {
 const stickers=hasTextMedia===true;
 const gif=stickers;
 const gallery=hasUpload===true&&uploadsPaused!==true;
 return {stickers,gif,gallery,available:stickers||gallery};
}
