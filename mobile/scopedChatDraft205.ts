/** v205: keep the composer's local text tied to the actual conversation.
 * No private text is ever copied to a different chat while a secure draft loads.
 * Persisted drafts remain encrypted by the existing ChatDraftVault.
 */
export type ScopedDraft205={scope:string;value:string;revision?:number};
export type DraftLoadStatus205={scope:string;ready:boolean;error:boolean;revision?:number};

export function visibleScopedDraft205(
  scope:string,stored:ScopedDraft205,revision?:number,
):string{
  return stored.scope===scope&&(revision===undefined||stored.revision===revision)
    ?stored.value:'';
}

export function scopedDraftStatus205(
  scope:string,status:DraftLoadStatus205,revision?:number,
):{ready:boolean;error:boolean}{
  return status.scope===scope&&(revision===undefined||status.revision===revision)
    ?{ready:status.ready,error:status.error}
    :{ready:false,error:false};
}

export function applyLoadedDraft205(
  active:boolean,requestScope:string,currentScope:string,touched:boolean,
):boolean{
  return active&&requestScope===currentScope&&!touched;
}
