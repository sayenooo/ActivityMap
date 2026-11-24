import {isValidGroupMedia} from './groupMediaValidation.ts';

/** A group message's media must be visible and undeleted before the client
 * requests private file bytes. Moderation actions remain separately protected
 * by the server. Never render a pending/removed attachment as an image.
 */
export type GroupMediaPresentation186=
 |{display:'none'}
 |{display:'status';label:string}
 |{display:'photo';label:'Photo'}
 |{display:'video';label:'Video'};

export function groupMediaPresentation186(
  media:unknown,deletedAt:string|null|undefined,
):GroupMediaPresentation186{
  if(!isValidGroupMedia(media))return {display:'none'};
  if(deletedAt)return {display:'status',label:'Message deleted'};
  if(media.status==='removed')return {display:'status',label:'Attachment removed'};
  if(media.status==='pending')return {
    display:'status',
    label:media.kind==='video'?'Video awaiting organizer review':'Photo awaiting organizer review',
  };
  return media.kind==='photo'
    ?{display:'photo',label:'Photo'}
    :{display:'video',label:'Video'};
}
