/** Pure reconciliation of local messages against the server-authoritative IDs. */
export type ReconciledChatMessage = { id: string; savedId?: string };

export function visibleChatMessages<T extends ReconciledChatMessage>(
  server: T[], pending: T[],
): T[] {
  const confirmed = new Set(server.map(message => message.id));
  return [...server, ...pending.filter(message => !message.savedId || !confirmed.has(message.savedId))];
}

export function pruneConfirmedOutbox<T extends ReconciledChatMessage>(
  outbox: T[], server: ReconciledChatMessage[],
): T[] {
  const confirmed = new Set(server.map(message => message.id));
  return outbox.some(message => message.savedId && confirmed.has(message.savedId))
    ? outbox.filter(message => !message.savedId || !confirmed.has(message.savedId))
    : outbox;
}
