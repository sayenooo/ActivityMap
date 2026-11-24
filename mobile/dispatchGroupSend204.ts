/**
 * v204: Dispatch the user's Send action in the same event turn.
 * An optimistic bubble or cleared draft must never be left behind because
 * the user navigated away before a deferred microtask began the POST.
 *
 * The request is never retried here. Callers still check session ownership
 * before applying success/failure UI responses.
 */
export function dispatchGroupSend204<T>(send:()=>Promise<T>):Promise<T>{
  try{
    return Promise.resolve(send());
  }catch(error){
    return Promise.reject(error);
  }
}
