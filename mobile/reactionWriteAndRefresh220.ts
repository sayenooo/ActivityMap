/**
 * v220: a reaction POST toggles state. Once the write succeeds, failure of
 * the follow-up GET cannot mean "reaction failed": retrying POST would undo it.
 *
 * Dispatch exactly one write, then optionally refresh confirmed history.
 * Only the original authorized chat may receive a refreshed snapshot.
 * Callers own POST-error feedback; normal polling owns deferred refresh.
 */
export async function reactionWriteAndRefresh220<T>(
  write:()=>Promise<unknown>,
  refresh:()=>Promise<T>,
  apply:(rows:T)=>void,
  isCurrent:()=>boolean,
):Promise<boolean>{
  // Invoke the write synchronously. Never retry a non-idempotent toggle.
  await write();
  if(!isCurrent())return false;
  try{
    const rows=await refresh();
    if(isCurrent())apply(rows);
  }catch{
    // Acknowledged reaction is saved; polling will refresh its UI later.
  }
  return isCurrent();
}
