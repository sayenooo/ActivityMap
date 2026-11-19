/** v107 group moderators: UI visibility only, all privileges are enforced in SQL. */
export type GroupRole107='Organizer'|'Admin'|'Participant';
export type GroupMember107={user_id:string;display_name:string;role:GroupRole107};

export function canAssignGroupAdmin107(
 isOrganizer:boolean,actorId:string|undefined,target:GroupMember107,
):boolean{
 return !!isOrganizer&&!!actorId&&!!target?.user_id&&target.user_id!==actorId&&
  target.role!=='Organizer';
}

/** Delegated admins cannot remove organizers, themselves or fellow admins. */
export function canRemoveGroupMember107(
 canManage:boolean,isOrganizer:boolean,actorId:string|undefined,target:GroupMember107,
):boolean{
 return !!canManage&&!!actorId&&!!target?.user_id&&target.user_id!==actorId&&
  target.role!=='Organizer'&&(!!isOrganizer||target.role==='Participant');
}

export function groupRoleLabel107(role:GroupRole107):string{
 return role==='Organizer'?'Organizer · Owner':role==='Admin'?'Group admin':'Member';
}
