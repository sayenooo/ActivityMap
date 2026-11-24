/**
 * v232: the Forward picker must not keep a selected destination after it
 * disappears from the currently eligible, filtered target list.
 * Resolve by kind+ID to the latest object so updated titles are also shown.
 * The server continues to perform the authoritative permission check.
 */
export type ForwardSelection232={kind:'group'|'private';id:string;title:string};
export function currentForwardSelection232<T extends ForwardSelection232>(
 chosen:T|null,available:readonly T[],
):T|null{
 if(!chosen||typeof chosen.id!=='string'||!chosen.id)return null;
 return available.find(row=>row.kind===chosen.kind&&row.id===chosen.id)??null;
}
