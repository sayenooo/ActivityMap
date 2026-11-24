import {useEffect,useRef,useState} from 'react';
import {chatDraftVault106} from './chatDraftVault106';
import type {ChatDraftKind} from './chatDrafts';
import {applyLoadedDraft205,scopedDraftStatus205,visibleScopedDraft205} from './scopedChatDraft205';
import type {DraftLoadStatus205,ScopedDraft205} from './scopedChatDraft205';
import {nextDraftEditorEpoch249,currentDraftEditor249} from './draftEditorEpoch249';
import type {DraftEditorEpoch249} from './draftEditorEpoch249';

const drafts=chatDraftVault106;

/** Persistent, per-account composer shared by group and private chat screens. */
export function useChatDraft(accountId:string,kind:ChatDraftKind,threadId:string) {
  const scope=[accountId,kind,threadId].join('|');
  // No cross-chat flash even for the first render before useEffect runs.
  const [draftValue205,setLocalDraft]=useState<ScopedDraft205>({scope,value:''});
  const [loadStatus205,setLoadStatus205]=useState<DraftLoadStatus205>(
    {scope,ready:false,error:false});
  const [retryCount250,setRetryCount250]=useState(0);
  const scopeOwner205=useRef(scope);
  scopeOwner205.current=scope;
  // A -> B -> A reuses the same account/thread key. A scoped closure from
  // the first A must never save text into a newly mounted/revisited A editor.
  const editorOwner249=useRef<DraftEditorEpoch249>({scope,revision:0});
  editorOwner249.current=nextDraftEditorEpoch249(editorOwner249.current,scope);
  const editorRevision249=editorOwner249.current.revision;
  const mounted249=useRef(true);
  useEffect(()=>{
    mounted249.current=true;
    return ()=>{mounted249.current=false;};
  },[scope]);
  const editorCurrent249=()=>currentDraftEditor249(
    editorOwner249.current,scope,editorRevision249,mounted249.current);
  const touched=useRef<{scope:string;dirty:boolean}>({scope,dirty:false});
  if(touched.current.scope!==scope)touched.current={scope,dirty:false};
  // The visible editor stays intact if an encrypted write fails. A failed
  // write is never silently considered saved, and Retry re-saves the latest
  // exact text rather than loading an older SecureStore value over it.
  const writeState255=useRef<{
    scope:string;revision:number;serial:number;failedValue:string|null;
  }>({scope,revision:editorRevision249,serial:0,failedValue:null});
  if(writeState255.current.scope!==scope||
     writeState255.current.revision!==editorRevision249)
    writeState255.current={scope,revision:editorRevision249,serial:0,failedValue:null};
  const draft=visibleScopedDraft205(scope,draftValue205,editorRevision249);
  const {ready:draftReady70,error:draftLoadError70}=
    scopedDraftStatus205(scope,loadStatus205,editorRevision249);

  // A late ACK for a Send from a now-unmounted chat may safely clear the
  // exact still-current vault version. Keep the newly mounted editor in sync.
  useEffect(()=>{
    if(!accountId||!threadId)return;
    return drafts.subscribeConfirmedClear252(accountId,kind,threadId,()=>{
      if(!editorCurrent249())return;
      touched.current={scope,dirty:true}; // reject any overlapping stale load
      writeState255.current.serial+=1; // invalidate any old save callback
      writeState255.current.failedValue=null;
      setLocalDraft({scope,revision:editorRevision249,value:''});
      setLoadStatus205({scope,revision:editorRevision249,ready:true,error:false});
    });
  },[accountId,kind,threadId,scope,editorRevision249]);

  useEffect(()=>{
    let active=true;
    setLocalDraft(previous=>
      previous.scope===scope&&previous.revision===editorRevision249
        ?previous:{scope,revision:editorRevision249,value:''});
    setLoadStatus205({scope,revision:editorRevision249,ready:false,error:false});
    // Root navigation is mounted even before sign-in or activity selection.
    if(!accountId||!threadId){
      setLoadStatus205({scope,revision:editorRevision249,ready:true,error:false});
      return ()=>{active=false;};
    }
    void drafts.load(accountId,kind,threadId).then(value=>{
      // A late read never replaces newer typing and is always scope-bound.
      if(editorCurrent249()&&applyLoadedDraft205(active,scope,scopeOwner205.current,
        touched.current.scope===scope&&touched.current.dirty))
        setLocalDraft({scope,revision:editorRevision249,value});
      if(active&&editorCurrent249()&&scopeOwner205.current===scope)
        setLoadStatus205({scope,revision:editorRevision249,ready:true,error:false});
    }).catch(()=>{
      // Secure storage may contain an unreadable existing draft.
      // Fail closed rather than permitting an invitation to overwrite it.
      if(active&&editorCurrent249()&&scopeOwner205.current===scope){
        // A prior editor may have unmounted after its encrypted save failed.
        // Show only this account/thread's recoverable text; keep Send locked
        // until Retry successfully persists it to SecureStore.
        const recover257=accountId&&threadId
          ?drafts.failedDraft257(accountId,kind,threadId):null;
        if(recover257!==null&&
           !(touched.current.scope===scope&&touched.current.dirty)){
          writeState255.current.failedValue=recover257;
          setLocalDraft({scope,revision:editorRevision249,value:recover257});
        }
        setLoadStatus205({scope,revision:editorRevision249,ready:false,error:true});
      }
    });
    return ()=>{active=false;};
  },[accountId,kind,threadId,scope,editorRevision249,retryCount250]);

  function setDraft(value:string){
    // A late callback from the previous chat must never edit the new chat.
    // Do not overwrite a still-loading or unreadable encrypted draft.
    if(scopeOwner205.current!==scope||!editorCurrent249()||
       !draftReady70||draftLoadError70)return;
    touched.current={scope,dirty:true};
    setLocalDraft({scope,revision:editorRevision249,value});
    if(!accountId||!threadId)return;
    // Every change is queued. A failed device write blocks further sends and
    // offers Retry while the unsaved text remains visible in this editor.
    // A successful send saves an empty value and deletes the stored draft.
    const serial=++writeState255.current.serial;
    writeState255.current.failedValue=null;
    void drafts.save(accountId,kind,threadId,value).catch(()=>{
      if(!editorCurrent249()||scopeOwner205.current!==scope||
         writeState255.current.serial!==serial)return;
      writeState255.current.failedValue=value;
      setLoadStatus205({scope,revision:editorRevision249,ready:false,error:true});
    });
  }
  function retryDraft250(){
    if(scopeOwner205.current!==scope||!editorCurrent249()||
       !draftLoadError70||draftReady70)return;
    setLoadStatus205({scope,revision:editorRevision249,ready:false,error:false});
    const failed=writeState255.current.failedValue;
    if(failed!==null&&accountId&&threadId){
      const serial=++writeState255.current.serial;
      writeState255.current.failedValue=null;
      void drafts.save(accountId,kind,threadId,failed).then(()=>{
        if(!editorCurrent249()||scopeOwner205.current!==scope||
           writeState255.current.serial!==serial)return;
        setLoadStatus205({scope,revision:editorRevision249,ready:true,error:false});
      }).catch(()=>{
        if(!editorCurrent249()||scopeOwner205.current!==scope||
           writeState255.current.serial!==serial)return;
        writeState255.current.failedValue=failed;
        setLoadStatus205({scope,revision:editorRevision249,ready:false,error:true});
      });
      return;
    }
    setRetryCount250(value=>value+1);
  }
  return [draft,setDraft,draftReady70,draftLoadError70,retryDraft250] as const;
}
