/** Preparation may await native conversion. Check ownership before preparing
 * and again in the same turn as dispatch. Never retry a POST here. */
export async function dispatchPreparedMedia327<T,R>(
 prepare:()=>Promise<T>,stillAuthorized:()=>boolean,dispatch:(media:T)=>Promise<R>,
):Promise<R>{
 if(!stillAuthorized())throw Error('Chat changed. Attachment was not sent.');
 const media=await prepare();
 if(!stillAuthorized())throw Error('Chat changed. Attachment was not sent.');
 return dispatch(media);
}
