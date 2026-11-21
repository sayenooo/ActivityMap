/**
 * v98: compact human-readable group chat header. Count describes only
 * the current server-authorized directory page, not total event capacity.
 * Does not fetch, store or grant access to member information.
 */
export type GroupChatHeader98={
  subtitle:string;
  titleHint:string;
};
export function groupChatHeader98(
  status:'ACTIVE'|'READ_ONLY',
  membersOpen:boolean,
  membersLoading:boolean,
  membersError:string,
  memberCount:number,
  profileOpen:boolean,
):GroupChatHeader98{
  if(membersOpen){
    if(profileOpen)return {
      subtitle:'Member profile',
      titleHint:'Return to the conversation',
    };
    if(membersLoading)return {
      subtitle:'Loading people…',
      titleHint:'Return to messages',
    };
    if(membersError)return {
      subtitle:'People unavailable',
      titleHint:'Return to messages',
    };
    if(Number.isInteger(memberCount)&&memberCount>=0&&memberCount<=100){
      return {
        subtitle:memberCount===100?'100 people shown':
          `${memberCount} ${memberCount===1?'person':'people'} shown`,
        titleHint:'Return to messages',
      };
    }
    return {subtitle:'People in this activity',titleHint:'Return to messages'};
  }
  return {
    subtitle:status==='READ_ONLY'?'Group chat · Read only':
      status==='ACTIVE'?'Group chat · Messages open':'Group chat · Status unavailable',
    titleHint:'View the server-verified participants in this activity',
  };
}
