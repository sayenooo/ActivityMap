import type {DirectMessage} from './directMessages';

/** Local-only UI state. A local id is never accepted as a server message id. */
export type DirectOutboxMessage131=DirectMessage&{
  delivery:'sending'|'sent'|'failed';
  savedId?:string;
  deliveryError?:string;
};
const MAX_LOCAL131=20;

/**
 * Optimistic bubbles are displayed in the thread but are NOT used in
 * member permissions, search, invitations, reactions, or server requests.
 * Never reconcile by text: two identical messages can be intentional.
 */
export function visibleDirectMessages131(
  confirmed:readonly DirectMessage[],pending:readonly DirectOutboxMessage131[],
): (DirectMessage|DirectOutboxMessage131)[]{
  const server=Array.isArray(confirmed)?confirmed:[];
  const outbox=Array.isArray(pending)?pending:[];
  const confirmedIds=new Set(server.map(row=>row.id));
  const local=outbox.filter(row=>
    typeof row?.id==='string'&&row.id.startsWith('local-direct-')&&
    (!row.savedId||!confirmedIds.has(row.savedId))
  ).slice(-MAX_LOCAL131);
  return [...server,...local];
}

/** A confirmed response can hide a provisional bubble only by exact server id. */
export function pruneDirectOutbox131(
  pending:readonly DirectOutboxMessage131[],confirmed:readonly DirectMessage[],
):DirectOutboxMessage131[]{
  const confirmedIds=new Set(confirmed.map(row=>row.id));
  return pending.filter(row=>!row.savedId||!confirmedIds.has(row.savedId));
}

/** Retain a failed bubble without guessing that a server timed out before commit. */
export function markDirectOutbox131(
  pending:readonly DirectOutboxMessage131[],localId:string,
  delivery:'sent'|'failed',savedId?:string,
):DirectOutboxMessage131[]{
  return pending.map(row=>row.id===localId
    ?{...row,delivery,savedId:delivery==='sent'?savedId:undefined,
      deliveryError:delivery==='failed'?'Not confirmed. Check the chat before resending.':undefined}
    :row);
}
