/** Ephemeral route only; never a grant to read a private conversation. */
export type ProfileChatOrigin329={accountId:string;peerId:string};

export function profileChatBack329(origin:ProfileChatOrigin329|null,accountId:string|undefined,peerId:string|undefined):'profile'|'chats'{
 return origin&&!!accountId&&!!peerId&&origin.accountId===accountId&&origin.peerId===peerId&&accountId!==peerId
  ?'profile':'chats';
}
