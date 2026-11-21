/**
 * v75: In-app invitation *preview* detection for the latest DM message.
 * The server's last_message can be abbreviated; do not trust this marker
 * for navigation, event access, read receipts, or notification counts.
 * The chat screen independently validates the complete invitation.
 */
const MARKER='✨ ActivityMap invitation';

export function isInvitationPreview75(value:unknown):boolean{
  if(typeof value!=='string'||value.length>2000)return false;
  const lines=value.replace(/\r\n/g,'\n').split('\n');
  if(lines[0]!==MARKER||lines[1]!=='')return false;
  const title=lines[2];
  if(typeof title!=='string'||!title.trim()||title.length>120||
    title.trim()!==title||/[\u0000-\u001f\u007f-\u009f]/.test(title))return false;
  // Only the very latest message preview is classified. A clipped server
  // preview may end before the time line; the UI must never imply a booking.
  if(lines.length===3)return value.length>=96;
  return lines[3].startsWith('📅 ');
}

export const INVITATION_PREVIEW_LABEL75='✨ Activity invitation · Open chat to review';
