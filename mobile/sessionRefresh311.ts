/** Single-flight refresh for one generation and credential. Never persist
 * these identifiers. A completion may only release its own pending slot. */
export class RefreshFlight311 {
  private pending: {generation:number;credential:string;promise:Promise<void>} | null = null;
  run(generation:number,credential:string,work:()=>Promise<void>):Promise<void>{
    const active=this.pending;
    if(active&&active.generation===generation&&active.credential===credential)return active.promise;
    const promise=Promise.resolve().then(work);
    const entry={generation,credential,promise};
    this.pending=entry;
    const clear=()=>{if(this.pending===entry)this.pending=null;};
    void promise.then(clear,clear);
    return promise;
  }
}

/** Reject malformed successful auth responses before changing live identity. */
export function validAuthSession311(value:unknown):boolean{
 if(!value||typeof value!=='object')return false;
 const session=value as Record<string,unknown>;
 return typeof session.access_token==='string'&&session.access_token.trim().length>=20&&
  typeof session.refresh_token==='string'&&session.refresh_token.length>=20&&session.refresh_token.length<=2048&&
  typeof session.expires_in==='number'&&Number.isFinite(session.expires_in)&&session.expires_in>0&&
  typeof session.token_type==='string'&&session.token_type.toLowerCase()==='bearer';
}
