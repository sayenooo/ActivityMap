/**
 * v167: exactly one in-flight direct-message POST owns the Send button and
 * provisional draft/outbox UI. Responses from another peer, account or token
 * must never update the current chat, even when their local ID overlaps.
 */
export type DirectSendOwner167={scope:string;localId:string};

export function isActiveDirectSend167(
  owner:DirectSendOwner167|null|undefined,
  scope:string,localId:string,
):boolean{
  return !!owner&&typeof scope==='string'&&scope.length>0&&
    typeof localId==='string'&&localId.startsWith('local-direct-')&&
    owner.scope===scope&&owner.localId===localId;
}
