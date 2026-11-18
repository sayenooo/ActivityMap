import {useEffect,useRef,useState} from 'react';
import * as SecureStore from 'expo-secure-store';
import {ChatDraftStore} from './chatDrafts';
import type {ChatDraftKind} from './chatDrafts';

const drafts=new ChatDraftStore(SecureStore);

/** Persistent, per-account composer shared by group and private chat screens. */
export function useChatDraft(accountId:string,kind:ChatDraftKind,threadId:string) {
  const [draft,setLocalDraft]=useState('');
  const [draftReady70,setDraftReady70]=useState(false);
  const [draftLoadError70,setDraftLoadError70]=useState(false);
  const touched=useRef(false);
  useEffect(()=>{
    let active=true;
    touched.current=false;
    setLocalDraft('');
    setDraftReady70(false);
    setDraftLoadError70(false);
    // Root navigation is mounted even before sign-in or activity selection.
    if(!accountId||!threadId){
      setDraftReady70(true);
      return ()=>{active=false;};
    }
    void drafts.load(accountId,kind,threadId).then(value=>{
      // A late read may never replace characters typed during the fetch.
      if(active&&!touched.current)setLocalDraft(value);
      // Only a successful secure read can authorize a prefilled invitation.
      if(active)setDraftReady70(true);
    }).catch(()=>{
      // Secure storage may contain an unreadable existing draft.
      // Fail closed rather than permitting an invitation to overwrite it.
      if(active)setDraftLoadError70(true);
    });
    return ()=>{active=false;};
  },[accountId,kind,threadId]);
  function setDraft(value:string){
    touched.current=true;
    setLocalDraft(value);
    // Every change is queued: leaving the screen cannot lose the last write.
    // A successful send saves an empty value and deletes the stored draft.
    void drafts.save(accountId,kind,threadId,value).catch(()=>{});
  }
  return [draft,setDraft,draftReady70,draftLoadError70] as const;
}
