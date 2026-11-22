import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AM108} from './activityMapTheme108';
import * as SecureStore from 'expo-secure-store';
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {displayEventTime} from './timeUI';
import {ArchivedChatStore,buildUnifiedChats,ChatDensityStore104,filterUnifiedChats,MAX_ARCHIVED_CHATS,MAX_PINNED_CHATS,movePinnedChat102,normalizeArchives,PinnedChatStore,sortUnifiedChats103,toggleArchived,togglePinned} from './unifiedChats';
import {normalizeMuted} from './muteChats';
import {unreadQuickTarget168} from './chatUnreadShortcut168';
import {isUnreadChat171,unreadChatLabel171} from './chatUnreadVisual171';
import {chatSearchPlaceholder172,chatSearchSummary172} from './chatSearchClarity172';
import {chatInboxViewFor176,updateChatFolder176,updateChatSearch176} from './chatInboxAccountScope176';
import type {ChatInboxView176} from './chatInboxAccountScope176';
import {highlightSegments} from './messageSearch';
import {CHAT_INBOX_BATCH169,canCollapseChatPage170,nextChatInboxLimit169,visibleChatPage169} from './chatInboxPage169';
import {ChatPreviewStore105,filterHiddenPreviewSearch105,HIDDEN_PREVIEW105} from './chatPreviewPrivacy105';
import {chatDraftVault106} from './chatDraftVault106';
import {scanDraftIndicators106} from './draftInbox106';
import type {ChatPreviewPreference105} from './chatPreviewPrivacy105';
import {isInvitationPreview75,INVITATION_PREVIEW_LABEL75} from './invitationInbox75';
import type {ChatDensity104,ChatFolder,ChatSort103,UnifiedChat} from './unifiedChats';
import type {InboxRow} from './chatInbox';
import type {DirectInboxRow,DirectPeer} from './directMessages';

type Props={
  accountId:string;groups:InboxRow[];directs:DirectInboxRow[];
  loading:boolean;error:string;isForeground:boolean;
  onRefresh:()=>void;onOpenGroup:(row:InboxRow)=>void;onOpenPrivate:(peer:DirectPeer)=>void;
  onOpenSaved:()=>void;
  onScrollToTop170:()=>void;
  mutedKeys:string[];mutedLoaded:boolean;muteError:string;onToggleMute:(key:string)=>void;
};
const pinStore = new PinnedChatStore(SecureStore);
const archiveStore = new ArchivedChatStore(SecureStore);
const densityStore104 = new ChatDensityStore104(SecureStore);
const previewStore105 = new ChatPreviewStore105(SecureStore);
const folders: {value:ChatFolder;label:string}[]=[
  {value:'all',label:'All'},{value:'pinned',label:'Pinned'},{value:'drafts',label:'Drafts'},
  {value:'archived',label:'Archived'},
  {value:'unread',label:'Unread'},{value:'invitations',label:'Invitations'},
  {value:'groups',label:'Groups'},
  {value:'private',label:'Private'},
];

/**
 * A single message-first list: private and group chats share one search and
 * sorting view. All actual access still goes through the existing APIs.
 */
export default function UnifiedChatsPanel({
  accountId,groups,directs,loading,error,isForeground,onRefresh,onOpenGroup,onOpenPrivate,onOpenSaved,
  onScrollToTop170,mutedKeys,mutedLoaded,muteError,onToggleMute,
}:Props){
  // Search and folder are ephemeral and account-bound. A newly signed-in
  // user never inherits the previous user's query, even before effects run.
  const [view176,setView176]=useState<ChatInboxView176>({
    accountId,search:'',folder:'all',
  });
  const {search,folder}=chatInboxViewFor176(view176,accountId);
  function setSearch(next:string){
    setView176(previous=>updateChatSearch176(previous,accountId,next));
  }
  function setFolder(next:ChatFolder){
    setView176(previous=>updateChatFolder176(previous,accountId,next));
  }
  const [visibleLimit169,setVisibleLimit169]=useState(CHAT_INBOX_BATCH169);
  // Session-only UI preference. A previous account's choice never flashes
  // while the next signed-in account's inbox is being mounted.
  const [sortPreference103,setSortPreference103]=useState<{accountId:string;mode:ChatSort103}>({
    accountId,mode:'recent',
  });
  const sortMode103=sortPreference103.accountId===accountId?sortPreference103.mode:'recent';
  const [density104,setDensity104]=useState<ChatDensity104>('comfortable');
  const [densityLoadedFor104,setDensityLoadedFor104]=useState<string|null>(null);
  const [densityError104,setDensityError104]=useState('');
  const densityQueue104=useRef<Promise<void>>(Promise.resolve());
  const densityAccount104=useRef(accountId);
  densityAccount104.current=accountId;
  const densityReady104=densityLoadedFor104===accountId;
  const densityMode104=densityReady104?density104:'comfortable';
  // Pinned retains full-height rows so arrow controls stay accessible.
  const compact104=densityMode104==='compact'&&folder!=='pinned';
  const [previewPreference105,setPreviewPreference105]=useState<{
    accountId:string;value:ChatPreviewPreference105
  }>({accountId,value:'hide'});
  const [previewLoadedFor105,setPreviewLoadedFor105]=useState<string|null>(null);
  const [previewLoadError105,setPreviewLoadError105]=useState('');
  const [previewSaveError105,setPreviewSaveError105]=useState('');
  const previewQueue105=useRef<Promise<void>>(Promise.resolve());
  const previewCurrentAccount105=useRef(accountId);
  const previewValue105=useRef<{accountId:string;value:ChatPreviewPreference105}>({
    accountId,value:'hide',
  });
  previewCurrentAccount105.current=accountId;
  const previewReady105=previewLoadedFor105===accountId&&!previewLoadError105;
  // Hide previews while preferences load or after failure, including account switches.
  const previewsHidden105=!previewReady105||previewPreference105.accountId!==accountId||
    previewPreference105.value==='hide';
  const [pins,setPins]=useState<string[]>([]);
  const [pinsLoaded,setPinsLoaded]=useState(false);
  const [pinsLoadedFor101,setPinsLoadedFor101]=useState<string|null>(null);
  const [pinError,setPinError]=useState('');
  const pinsRef=useRef<string[]>([]);
  const saveQueue=useRef<Promise<void>>(Promise.resolve());
  const [archived,setArchived]=useState<string[]>([]);
  const [archivedLoaded,setArchivedLoaded]=useState(false);
  const [archiveError,setArchiveError]=useState('');
  const archivedRef=useRef<string[]>([]);
  const archiveQueue=useRef<Promise<void>>(Promise.resolve());
  useEffect(()=>{
    let active=true;
    setPinsLoaded(false);setPinsLoadedFor101(null);
    setPinError('');pinsRef.current=[];setPins([]);
    void pinStore.load(accountId).then(saved=>{
      if(!active)return;
      pinsRef.current=saved;setPins(saved);
    }).catch(()=>{
      if(active)setPinError('Pinned chats are unavailable on this device.');
    }).finally(()=>{if(active){setPinsLoaded(true);setPinsLoadedFor101(accountId);}});
    return ()=>{active=false;};
  },[accountId]);
  useEffect(()=>{
    let active=true;
    setArchivedLoaded(false);setArchiveError('');archivedRef.current=[];setArchived([]);
    void archiveStore.load(accountId).then(saved=>{
      if(!active)return;
      archivedRef.current=saved;setArchived(saved);
    }).catch(()=>{
      if(active)setArchiveError('Archived chats could not be loaded from this device.');
    }).finally(()=>{if(active)setArchivedLoaded(true);});
    return()=>{active=false;};
  },[accountId]);
  useEffect(()=>{
    let active=true;
    setDensityLoadedFor104(null);setDensity104('comfortable');setDensityError104('');
    void densityStore104.load(accountId).then(mode=>{
      if(active)setDensity104(mode);
    }).catch(()=>{
      if(active)setDensityError104('Chat layout preference could not be loaded on this device.');
    }).finally(()=>{
      if(active)setDensityLoadedFor104(accountId);
    });
    return ()=>{active=false;};
  },[accountId]);
  useEffect(()=>{
    let active=true;
    setPreviewLoadedFor105(null);setPreviewLoadError105('');setPreviewSaveError105('');
    previewValue105.current={accountId,value:'hide'};
    setPreviewPreference105({accountId,value:'hide'});
    void previewStore105.load(accountId).then(value=>{
      if(!active)return;
      previewValue105.current={accountId,value};
      setPreviewPreference105({accountId,value});
    }).catch(()=>{
      if(active)setPreviewLoadError105('Could not load chat preview privacy. Previews remain hidden.');
    }).finally(()=>{
      if(active)setPreviewLoadedFor105(accountId);
    });
    return ()=>{active=false;};
  },[accountId]);
  function togglePreviews105(){
    if(!previewReady105||previewValue105.current.accountId!==accountId)return;
    const next:ChatPreviewPreference105=previewValue105.current.value==='hide'?'show':'hide';
    previewValue105.current={accountId,value:next};
    setPreviewPreference105({accountId,value:next});setPreviewSaveError105('');
    previewQueue105.current=previewQueue105.current.catch(()=>{}).then(()=>
      previewStore105.save(accountId,next));
    void previewQueue105.current.catch(()=>{
      if(previewCurrentAccount105.current===accountId)
        setPreviewSaveError105('Chat preview preference was not saved. Tap again to retry.');
    });
  }
  function toggleDensity104(){
    if(!densityReady104)return;
    const next:ChatDensity104=densityMode104==='compact'?'comfortable':'compact';
    setDensity104(next);setDensityError104('');
    // Serialize rapid taps so the most recent layout wins.
    densityQueue104.current=densityQueue104.current.catch(()=>{}).then(()=>
      densityStore104.save(accountId,next));
    void densityQueue104.current.catch(()=>{
      if(densityAccount104.current===accountId)
        setDensityError104('Chat layout change could not be saved on this device.');
    });
  }
  // Account-bound pin preferences must not appear while another account's
  // SecureStore read is pending, even for a single render.
  const pinsReady101=pinsLoaded&&pinsLoadedFor101===accountId;
  const rows=useMemo(()=>buildUnifiedChats(groups,directs,pinsReady101?pins:[]),
    [groups,directs,pins,pinsReady101]);
  const [draftState106,setDraftState106]=useState<{
    accountId:string;keys:string[];loaded:boolean
  }>({accountId,keys:[],loaded:false});
  const [draftError106,setDraftError106]=useState('');
  const draftScope106=rows.map(row=>row.key).sort().join('|');
  useEffect(()=>{
    let active=true;
    setDraftState106({accountId,keys:[],loaded:false});
    setDraftError106('');
    // There is no draft directory in SecureStore; inspect only chats that
    // the authenticated API has made available to this inbox.
    void scanDraftIndicators106(accountId,rows,chatDraftVault106).then(keys=>{
      if(active)setDraftState106({accountId,keys,loaded:true});
    }).catch(()=>{
      if(active){
        setDraftError106('Could not load saved drafts from this device.');
        setDraftState106({accountId,keys:[],loaded:true});
      }
    });
    return ()=>{active=false;};
  },[accountId,draftScope106]);
  const draftsReady106=draftState106.loaded&&draftState106.accountId===accountId;
  const draftKeys106=draftsReady106?draftState106.keys:[];
  const draftSet106=useMemo(()=>new Set(draftKeys106),[draftKeys106]);
  const sortedRows103=useMemo(()=>sortUnifiedChats103(rows,sortMode103),[rows,sortMode103]);
  // Filters/search operate on the same server-authorized rows, only reordered.
  const visible=useMemo(()=>archivedLoaded&&(folder!=='pinned'||pinsReady101)&&
    (folder!=='drafts'||draftsReady106)
    ?filterHiddenPreviewSearch105(
        folder==='drafts'
          ?filterUnifiedChats(sortedRows103,search,folder,archived,draftKeys106)
          :filterUnifiedChats(sortedRows103,search,folder,archived),
        search,previewsHidden105):[],
    [sortedRows103,search,folder,archived,archivedLoaded,pinsReady101,
      previewsHidden105,draftsReady106,draftKeys106]);
  // Display the count from the same authorized, privacy-filtered rows rendered
  // below. Do not imply all message history is searchable.
  const searchReady172=archivedLoaded&&(folder!=='pinned'||pinsReady101)&&
    (folder!=='drafts'||draftsReady106);
  const searchSummary172=chatSearchSummary172(search,visible.length,previewsHidden105);
  // Parent App already has the vertical ScrollView. Incrementally mount only
  // the first matching rows rather than nesting a competing virtualized list.
  const page169=useMemo(()=>visibleChatPage169(visible,visibleLimit169),
    [visible,visibleLimit169]);
  const canCollapse170=canCollapseChatPage170(page169.items.length);
  useEffect(()=>{
    setVisibleLimit169(CHAT_INBOX_BATCH169);
  },[accountId,folder,search,sortMode103]);
  const archivedSet=useMemo(()=>new Set(normalizeArchives(archived)),[archived]);
  const mutedSet=useMemo(()=>new Set(normalizeMuted(mutedKeys)),[mutedKeys]);
  const activeRows=rows.filter(row=>!archivedSet.has(row.key));
  const pinnedOrder102=activeRows.filter(row=>row.pinned).map(row=>row.key);
  // Global badge/unread totals remain server-authoritative, even for archived chats.
  const unreadChats=rows.filter(row=>row.unread>0).length;
  const pinnedCount101=activeRows.filter(row=>row.pinned).length;
  const draftCount106=activeRows.filter(row=>draftSet106.has(row.key)).length;
  const activeUnread=activeRows.filter(row=>row.unread>0).length;
  const unreadQuickTarget=unreadQuickTarget168(folder,activeUnread);
  const groupCount=activeRows.filter(row=>row.kind==='group').length;
  const privateCount=activeRows.length-groupCount;
  const archivedCount=rows.length-activeRows.length;
  const invitationCount75=activeRows.filter(row=>
    row.kind==='private'&&
    (row.unreadInvitations>0||isInvitationPreview75(row.preview))).length;
  const unreadInvitationCount76=activeRows.reduce(
    (sum,row)=>sum+row.unreadInvitations,0);

  function pin(row:UnifiedChat){
    if(!pinsReady101)return;
    const previous=pinsRef.current;
    const next=togglePinned(previous,row.key);
    if(next.length===previous.length && !previous.includes(row.key)){
      Alert.alert('Pin limit',`You can pin up to ${MAX_PINNED_CHATS} conversations.`);
      return;
    }
    savePins102(next);
  }
  function savePins102(next:string[]){
    pinsRef.current=next;setPins(next);setPinError('');
    // Preserve tap order: an older SecureStore write must not overwrite the latest.
    saveQueue.current=saveQueue.current.catch(()=>{}).then(()=>pinStore.save(accountId,next));
    void saveQueue.current.catch(()=>setPinError('Pin change could not be saved on this device.'));
  }
  function reorderPin102(row:UnifiedChat,direction:'up'|'down'){
    if(!pinsReady101||!archivedLoaded||archivedSet.has(row.key))return;
    const previous=pinsRef.current;
    const next=movePinnedChat102(previous,row.key,direction,pinnedOrder102);
    if(next.length===previous.length&&next.every((key,index)=>key===previous[index]))return;
    savePins102(next);
  }
  function archive(row:UnifiedChat){
    if(!archivedLoaded||!pinsReady101)return;
    const previous=archivedRef.current;
    const next=toggleArchived(previous,row.key);
    if(next.length===previous.length&&!previous.includes(row.key)){
      Alert.alert('Archive limit',`Up to ${MAX_ARCHIVED_CHATS} chats can be archived on this phone.`);
      return;
    }
    // Pinned conversations leave the pin list when archived; no hidden pin.
    if(!previous.includes(row.key)&&row.pinned)pin(row);
    archivedRef.current=next;setArchived(next);setArchiveError('');
    archiveQueue.current=archiveQueue.current.catch(()=>{}).then(()=>
      archiveStore.save(accountId,next));
    void archiveQueue.current.catch(()=>
      setArchiveError('Archive change could not be saved. Please retry.'));
  }
  function open(row:UnifiedChat){
    if(row.kind==='group')onOpenGroup(row.group);
    else onOpenPrivate(row.peer);
  }
  function showActions(row:UnifiedChat){
    const isArchived=archivedSet.has(row.key);
    const muted=mutedSet.has(row.key);
    Alert.alert(row.title,'Conversation actions',[
      ...(!isArchived?[{text:row.pinned?'Unpin chat':'Pin to top',
        onPress:()=>pin(row)}]:[]),
      {text:isArchived?'Unarchive chat':'Archive chat',
        onPress:()=>archive(row)},
      ...(mutedLoaded?[{text:muted?'Unmute alerts':'Mute in-app alerts',
        onPress:()=>onToggleMute(row.key)}]:[]),
      {text:'Open chat',onPress:()=>open(row)},
      {text:'Cancel',style:'cancel' as const},
    ]);
  }
  return <View style={styles.panel}>
    <View style={styles.header}>
      <View style={styles.headerTitle}>
        <Text accessibilityRole="header" style={styles.title}>Chats</Text>
        <Text style={styles.subtitle}>{rows.length} conversations · {unreadChats} unread · v15.0</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open Saved Messages"
        style={styles.savedShortcut} onPress={onOpenSaved}>
        <Text style={styles.savedShortcutText}>☆ Saved</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh all chats"
        disabled={!isForeground||loading} style={styles.refresh} onPress={onRefresh}>
        <Text style={styles.refreshText}>{loading?'Loading…':'↻ Refresh'}</Text>
      </Pressable>
    </View>
    {unreadQuickTarget!==null&&<Pressable accessibilityRole="button"
      accessibilityLabel={unreadQuickTarget==='unread'
        ?`Show ${activeUnread} unread conversation${activeUnread===1?'':'s'}`
        :'Show all conversations'}
      accessibilityHint="Filters existing chats without changing unread counts"
      onPress={()=>{
        setSearch('');setFolder(unreadQuickTarget);
      }}
      style={[styles.unreadQuick168,folder==='unread'&&styles.unreadQuickActive168]}>
      <Text style={styles.unreadQuickTitle168}>
        {folder==='unread'?'‹ All conversations':
          `● ${activeUnread} unread conversation${activeUnread===1?'':'s'}`}
      </Text>
      <Text style={styles.unreadQuickAction168}>
        {folder==='unread'?'Show all':'Review unread ›'}
      </Text>
    </Pressable>}
    <View style={styles.searchWrap}>
      <Text style={styles.searchIcon}>⌕</Text>
      <TextInput value={search} onChangeText={setSearch} style={styles.search}
        accessibilityLabel="Search all conversations"
        accessibilityHint={previewsHidden105
          ?'Searches chat names only while previews are hidden'
          :'Searches chat names and visible message previews, not full chat history'}
        placeholder={chatSearchPlaceholder172(previewsHidden105)}
        autoCapitalize="none" autoCorrect={false} returnKeyType="search"/>
      {!!search&&<Pressable accessibilityRole="button" accessibilityLabel="Clear chats search"
        accessibilityHint="Clears the search without changing your chat folder"
        onPress={()=>setSearch('')} style={styles.clearSearch172}>
        <Text style={styles.clear}>×</Text>
      </Pressable>}
      <Pressable accessibilityRole="button"
        accessibilityLabel={previewsHidden105?'Show chat message previews':'Hide chat message previews'}
        accessibilityState={{selected:previewsHidden105,disabled:!previewReady105}}
        disabled={!previewReady105} onPress={togglePreviews105}
        style={[styles.previewButton105,previewsHidden105&&styles.previewActive105]}>
        <Text style={styles.previewIcon105}>{previewsHidden105?'🙈':'👁'}</Text>
      </Pressable>
      {folder!=='pinned'&&<Pressable accessibilityRole="button"
        accessibilityLabel={compact104?'Switch to comfortable chat list':'Switch to compact chat list'}
        accessibilityState={{selected:compact104,disabled:!densityReady104}}
        disabled={!densityReady104} onPress={toggleDensity104}
        style={[styles.densityButton104,compact104&&styles.densitySelected104]}>
        <Text style={[styles.densityText104,compact104&&styles.densitySelectedText104]}>
          {compact104?'Compact':'Comfy'}
        </Text>
      </Pressable>}
    </View>
    {searchReady172&&!!searchSummary172&&<Text accessibilityLiveRegion="polite"
      style={styles.searchSummary172}>{searchSummary172}</Text>}
    {invitationCount75>0&&folder!=='invitations'&&<Pressable accessibilityRole="button"
      accessibilityLabel={`Review ${invitationCount75} activity invitation conversations`}
      onPress={()=>{setSearch('');setFolder('invitations');}}
      style={styles.invitationShortcut75}>
      <Text style={styles.invitationShortcutTitle75}>✦ Activity invitations</Text>
      <Text style={styles.invitationShortcutHint75}>
        {unreadInvitationCount76>0?`${unreadInvitationCount76} new · `:''}
        {invitationCount75} conversation{invitationCount75===1?'':'s'} · Review in Chats ›
      </Text>
    </Pressable>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.folders} keyboardShouldPersistTaps="handled">
      {folders.map(item=><Pressable key={item.value} accessibilityRole="tab"
        accessibilityState={{selected:folder===item.value}}
        accessibilityLabel={`Show ${item.label.toLowerCase()} conversations`}
        onPress={()=>setFolder(item.value)}
        style={[styles.folder,folder===item.value&&styles.activeFolder]}>
        <Text style={[styles.folderText,folder===item.value&&styles.activeFolderText]}>
          {item.label}{item.value==='pinned'?pinsReady101?` ${pinnedCount101}`:' …'
            :item.value==='drafts'?draftsReady106?` ${draftCount106}`:' …'
            :item.value==='unread'?` ${activeUnread}`
            :item.value==='invitations'?` ${invitationCount75}`
            :item.value==='groups'?` ${groupCount}`
            :item.value==='private'?` ${privateCount}`
            :item.value==='archived'?` ${archivedCount}`:''}
        </Text>
      </Pressable>)}
    </ScrollView>
    {folder!=='pinned'&&<View style={styles.sortBar103}>
      <Text style={styles.sortLabel103}>Sort</Text>
      <View style={styles.sortChoices103}>
        {([{value:'recent',label:'Recent'},{value:'unread-first',label:'Unread first'}] as
          {value:ChatSort103;label:string}[]).map(option=>
          <Pressable key={option.value} accessibilityRole="button"
            accessibilityLabel={`Sort chats: ${option.label}`}
            accessibilityState={{selected:sortMode103===option.value}}
            onPress={()=>setSortPreference103({accountId,mode:option.value})}
            style={[styles.sortChoice103,sortMode103===option.value&&styles.sortSelected103]}>
            <Text style={[styles.sortChoiceText103,
              sortMode103===option.value&&styles.sortSelectedText103]}>{option.label}</Text>
          </Pressable>)}
      </View>
    </View>}
    {!!error&&<Text style={styles.error}>{error}</Text>}
    {!!pinError&&<Text style={styles.error}>{pinError}</Text>}
    {!!archiveError&&<Text style={styles.error}>{archiveError}</Text>}
    {!!muteError&&<Text style={styles.error}>{muteError}</Text>}
    {!!densityError104&&<Text style={styles.error}>{densityError104}</Text>}
    {!!previewLoadError105&&<Text style={styles.error}>{previewLoadError105}</Text>}
    {!!previewSaveError105&&<Text style={styles.error}>{previewSaveError105}</Text>}
    {!!draftError106&&<Text style={styles.error}>{draftError106}</Text>}
    {previewsHidden105&&<Text style={styles.previewHint105}>
      Previews hidden · Search matches chat names only
    </Text>}
    {(loading&&rows.length===0||!archivedLoaded||(folder==='pinned'&&!pinsReady101)||
      (folder==='drafts'&&!draftsReady106))&&<ActivityIndicator size="small"/>}
    {!loading&&archivedLoaded&&(folder!=='pinned'||pinsReady101)&&
      (folder!=='drafts'||draftsReady106)&&visible.length===0&&<View style={styles.empty}>
      <Text style={styles.emptyTitle}>{folder==='pinned'&&!!pinError?'Pinned chats unavailable'
        :rows.length===0?'No conversations yet'
        :folder==='pinned'&&pinnedCount101===0?'No pinned chats'
        :folder==='drafts'&&!!draftError106?'Drafts unavailable'
        :folder==='drafts'&&draftCount106===0?'No saved drafts'
        :folder==='archived'&&archivedCount===0?'Archive is empty'
        :'No matching conversations'}</Text>
      <Text style={styles.emptyBody}>{folder==='pinned'&&!!pinError
        ?'Pinned chat preferences could not be verified on this device.'
        :rows.length===0
        ?'Join an activity to chat with the group, or message an accepted friend.'
        :folder==='pinned'&&pinnedCount101===0
          ?'Use the ⋮ menu on a conversation to pin it here. Archived chats do not appear in Pinned.'
        :folder==='drafts'&&!!draftError106
          ?'Secure draft storage could not be read. Your existing drafts have not been erased.'
        :folder==='drafts'&&draftCount106===0
          ?'Start writing in a group or private chat and return here. Unsent messages remain on this device.'
        :folder==='archived'&&archivedCount===0
          ?'Long-press a chat to archive it. You can unarchive it later.'
        :'Try another folder or clear your search.'}</Text>
      {(folder!=='all'||!!search.trim())&&<Pressable accessibilityRole="button"
        accessibilityLabel="Clear chats filters" style={styles.clearFilters101}
        onPress={()=>{setFolder('all');setSearch('');}}>
        <Text style={styles.clearFiltersText101}>Clear filters · Show all chats</Text>
      </Pressable>}
    </View>}
    {folder==='pinned'&&pinsReady101&&pinnedOrder102.length>1&&!search.trim()&&
      <Text style={styles.reorderHint102}>Use ↑ ↓ to arrange your pinned chats.</Text>}
    {page169.items.map(row=><View key={row.key}
      style={[styles.conversation,compact104&&styles.compactConversation104,
        isUnreadChat171(row.unread)&&styles.unreadConversation171]}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={`Open ${row.kind==='group'?'group':'private'} chat: ${row.title}${unreadChatLabel171(row.unread)}`}
        accessibilityHint="Double tap to open, long press for chat actions"
        onPress={()=>open(row)} onLongPress={()=>showActions(row)}
        style={[styles.openArea,compact104&&styles.compactOpenArea104]}>
        <View style={[styles.avatar,row.kind==='group'&&styles.groupAvatar,
          compact104&&styles.compactAvatar104]}>
          <Text style={styles.avatarText}>{row.kind==='group'?'♧':row.title.charAt(0).toUpperCase()||'•'}</Text>
        </View>
        <View style={[styles.textColumn,compact104&&styles.compactTextColumn104]}>
          <View style={styles.topLine}>
            <Text numberOfLines={1} style={[styles.name,compact104&&styles.compactName104,
              isUnreadChat171(row.unread)&&styles.unreadName171]}>
              {search.trim()?highlightSegments(row.title,search).map((part,index)=>
                <Text key={index} style={part.match?styles.chatTitleMatch173:undefined}>
                  {part.text}
                </Text>):row.title}</Text>
            {draftSet106.has(row.key)&&<Text accessibilityLabel="Unsent draft" style={styles.draftMark106}>✎</Text>}
            {mutedSet.has(row.key)&&<Text accessibilityLabel="Chat alerts muted" style={styles.muteIcon}>🔕</Text>}
            {!!row.timestamp&&<Text style={styles.time}>{displayEventTime(row.timestamp)}</Text>}
          </View>
          <View style={styles.bottomLine}>
            <Text numberOfLines={1} style={[styles.preview,compact104&&styles.compactPreview104,
              isUnreadChat171(row.unread)&&styles.unreadPreview171,
              row.kind==='private'&&
                (row.unreadInvitations>0||isInvitationPreview75(row.preview))&&styles.invitationPreview75]}>
              {previewsHidden105?HIDDEN_PREVIEW105
                :draftSet106.has(row.key)?'Draft · Continue writing'
                :row.kind==='private'&&row.unreadInvitations>0
                  ?`✦ ${row.unreadInvitations} new invitation${row.unreadInvitations===1?'':'s'} · Open chat`
                :row.kind==='private'&&isInvitationPreview75(row.preview)
                  ?INVITATION_PREVIEW_LABEL75:`${row.kind==='group'?'Group · ':''}${row.preview}`}
            </Text>
            {row.unread>0&&<View style={styles.badge}><Text style={styles.badgeText}>
              {row.unread>99?'99+':row.unread}</Text></View>}
          </View>
        </View>
      </Pressable>
      {folder==='pinned'&&!search.trim()&&row.pinned&&<View style={styles.reorderControls102}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Move pinned chat up: ${row.title}`}
          accessibilityState={{disabled:!pinsReady101||!archivedLoaded||pinnedOrder102[0]===row.key}}
          disabled={!pinsReady101||!archivedLoaded||pinnedOrder102[0]===row.key}
          onPress={()=>reorderPin102(row,'up')} style={styles.reorderButton102}>
          <Text style={[styles.reorderText102,pinnedOrder102[0]===row.key&&styles.reorderDisabled102]}>↑</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Move pinned chat down: ${row.title}`}
          accessibilityState={{disabled:!pinsReady101||!archivedLoaded||
            pinnedOrder102[pinnedOrder102.length-1]===row.key}}
          disabled={!pinsReady101||!archivedLoaded||pinnedOrder102[pinnedOrder102.length-1]===row.key}
          onPress={()=>reorderPin102(row,'down')} style={styles.reorderButton102}>
          <Text style={[styles.reorderText102,
            pinnedOrder102[pinnedOrder102.length-1]===row.key&&styles.reorderDisabled102]}>↓</Text>
        </Pressable>
      </View>}
      <Pressable accessibilityRole="button" disabled={!pinsReady101||!archivedLoaded}
        accessibilityLabel={row.pinned&&!archivedSet.has(row.key)?`Unpin chat: ${row.title}`:`Chat actions: ${row.title}`}
        onPress={()=>{if(row.pinned&&!archivedSet.has(row.key))pin(row);else showActions(row);}}
        style={[styles.pin,compact104&&styles.compactPin104]}>
        <Text style={[styles.pinIcon,!row.pinned&&styles.unpinned]}>{row.pinned?'📌':'⋮'}</Text>
      </Pressable>
    </View>)}
    {visible.length>CHAT_INBOX_BATCH169&&<Text accessibilityLiveRegion="polite"
      style={styles.pageProgress170}>
      Showing {page169.items.length} of {visible.length} conversations
    </Text>}
    {page169.remaining>0&&<Pressable accessibilityRole="button"
      accessibilityLabel={`Show ${Math.min(CHAT_INBOX_BATCH169,page169.remaining)} more conversations`}
      accessibilityHint={`${page169.remaining} conversations remain in this filtered list`}
      onPress={()=>setVisibleLimit169(current=>nextChatInboxLimit169(current,visible.length))}
      style={styles.showMore169}>
      <Text style={styles.showMoreTitle169}>
        Show {Math.min(CHAT_INBOX_BATCH169,page169.remaining)} more chats
      </Text>
      <Text style={styles.showMoreDetail169}>
        {page169.remaining} remaining · No extra loading
      </Text>
    </Pressable>}
    {canCollapse170&&<Pressable accessibilityRole="button"
      accessibilityLabel="Back to Chats top and show first 24 conversations"
      accessibilityHint="Returns to the first page without changing read status"
      onPress={()=>{
        onScrollToTop170();
        setVisibleLimit169(CHAT_INBOX_BATCH169);
      }}
      style={styles.collapseChats170}>
      <Text style={styles.collapseText170}>↑ Back to Chats top</Text>
      <Text style={styles.collapseDetail170}>Show first 24</Text>
    </Pressable>}
    <Text style={styles.foot}>Drafts lists unfinished messages in accessible, nonarchived chats and never shows their text; open a draft chat to continue writing. Use the eye icon to hide inbox previews; this does not hide chat names, unread counts, notifications or messages inside a conversation. Use Comfy or Compact in the search bar to choose chat row spacing. Compact keeps unread badges and chat actions; pinned reordering keeps full-height rows. Sort by Recent or Unread first without changing read status; pinned chats always stay on top. Long-press a conversation for Archive, Mute alerts or Unmute. In Pinned, use ↑ ↓ to move a pinned chat; clear search first to reorder. Invitations lists chats with an invite preview or a server-confirmed unread invite. New counts require the v76 database update; previews alone never count as unread. Muting only hides in-app unread banners while this app is open; unread badges still count every message. It does not control phone push notifications. Chats remain protected by server access and the 20-hour group closure.</Text>
  </View>;
}
const styles=StyleSheet.create({
  panel:{padding:12,gap:14,backgroundColor:AM108.canvas},
  header:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:4},
  headerTitle:{flex:1,gap:3},
  title:{fontSize:29,fontWeight:'900',color:AM108.ink,letterSpacing:-0.7},
  subtitle:{fontSize:12,color:'#637a91'},
  savedShortcut:{padding:9,borderRadius:11,backgroundColor:'#e6f0ff'},
  savedShortcutText:{fontSize:12,fontWeight:'800',color:'#186abd'},
  refresh:{padding:9,borderRadius:11,backgroundColor:'#eaf3ff'},
  refreshText:{fontSize:12,fontWeight:'700',color:'#1c70c8'},
  unreadQuick168:{minHeight:48,flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',gap:10,paddingHorizontal:14,
    paddingVertical:9,borderRadius:14,backgroundColor:'#eaf3ff',
    borderWidth:1,borderColor:'#cfe3fc'},
  unreadQuickActive168:{backgroundColor:'#f2f6fc'},
  unreadQuickTitle168:{fontSize:13,fontWeight:'800',color:'#1769b8',flexShrink:1},
  unreadQuickAction168:{fontSize:12,fontWeight:'700',color:'#477598'},
  searchWrap:{flexDirection:'row',alignItems:'center',borderRadius:18,
    paddingHorizontal:12,backgroundColor:AM108.surface,minHeight:52,
    borderWidth:1,borderColor:AM108.border},
  searchIcon:{fontSize:21,color:'#758a9d',paddingRight:8},
  search:{fontSize:15,color:'#1b334c',flex:1,paddingVertical:11},
  clear:{fontSize:24,color:'#60788f'},
  clearSearch172:{minHeight:44,minWidth:44,alignItems:'center',
    justifyContent:'center',borderRadius:11},
  searchSummary172:{fontSize:12,color:'#5b7187',fontWeight:'700',
    paddingHorizontal:6},
  densityButton104:{minHeight:44,minWidth:62,paddingHorizontal:8,alignItems:'center',
    justifyContent:'center',borderLeftWidth:1,borderColor:'#d1dde9'},
  densitySelected104:{backgroundColor:'#dcecff',borderRadius:9},
  densityText104:{fontSize:11,fontWeight:'800',color:'#59748e'},
  densitySelectedText104:{color:'#1769c2'},
  previewButton105:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:10},
  previewActive105:{backgroundColor:'#dcecff'},
  previewIcon105:{fontSize:19},
  previewHint105:{fontSize:11,color:'#57758d',paddingHorizontal:5},
  invitationShortcut75:{borderRadius:13,backgroundColor:'#e9f3ff',borderWidth:1,
    borderColor:'#c6ddf5',paddingVertical:12,paddingHorizontal:14,gap:3,minHeight:58},
  invitationShortcutTitle75:{fontSize:13,color:'#18578b',fontWeight:'800'},
  invitationShortcutHint75:{fontSize:11,color:'#547993'},
  folders:{gap:8,paddingVertical:2},
  folder:{paddingVertical:11,paddingHorizontal:17,minHeight:43,
    borderRadius:99,backgroundColor:'#EDF0F6',justifyContent:'center'},
  activeFolder:{backgroundColor:AM108.primary},
  folderText:{fontSize:13,color:'#54708b',fontWeight:'700'},
  activeFolderText:{color:'#fff'},
  sortBar103:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',
    gap:10,paddingHorizontal:4},
  sortLabel103:{fontSize:12,color:'#5b7187',fontWeight:'700'},
  sortChoices103:{flexDirection:'row',gap:6},
  sortChoice103:{minHeight:44,paddingHorizontal:13,borderRadius:12,backgroundColor:'#eef3f8',
    alignItems:'center',justifyContent:'center'},
  sortSelected103:{backgroundColor:'#dcecff',borderWidth:1,borderColor:'#a9cafa'},
  sortChoiceText103:{fontSize:12,color:'#56708a',fontWeight:'700'},
  sortSelectedText103:{color:'#1769c2'},
  conversation:{flexDirection:'row',alignItems:'center',backgroundColor:AM108.surface,
    borderRadius:19,borderWidth:1,borderColor:AM108.border,minHeight:75,
    shadowColor:'#1B3052',shadowOpacity:0.035,shadowRadius:6,
    shadowOffset:{width:0,height:3},elevation:1},
  compactConversation104:{minHeight:60},
  unreadConversation171:{backgroundColor:'#F2F6FF',borderColor:'#BFCFFF',
    borderLeftWidth:3,borderLeftColor:AM108.primary},
  openArea:{flex:1,flexDirection:'row',alignItems:'center',paddingVertical:12,
    paddingLeft:10,paddingRight:2,gap:12},
  compactOpenArea104:{paddingVertical:6,minHeight:60,gap:9},
  avatar:{width:48,height:48,borderRadius:24,backgroundColor:'#e1efff',
    alignItems:'center',justifyContent:'center'},
  compactAvatar104:{width:38,height:38,borderRadius:19},
  groupAvatar:{backgroundColor:'#dff2e8'},
  avatarText:{fontSize:20,color:'#2270b6',fontWeight:'800'},
  textColumn:{flex:1,gap:7},
  compactTextColumn104:{gap:3},
  topLine:{flexDirection:'row',alignItems:'center',gap:6},
  name:{flex:1,fontSize:15,fontWeight:'900',color:AM108.ink},
  compactName104:{fontSize:14},
  unreadName171:{color:AM108.primaryDark},
  chatTitleMatch173:{backgroundColor:AM108.lime,color:AM108.ink,fontWeight:'900'},
  draftMark106:{fontSize:14,fontWeight:'800',color:'#bc6727'},
  muteIcon:{fontSize:12,color:'#7e91a5'},
  time:{fontSize:10,color:'#7d8da1',maxWidth:122},
  bottomLine:{flexDirection:'row',alignItems:'center',gap:6},
  preview:{flex:1,fontSize:12,color:'#667b8d'},
  compactPreview104:{fontSize:11},
  unreadPreview171:{color:AM108.inkSoft,fontWeight:'700'},
  invitationPreview75:{color:'#186abb',fontWeight:'800'},
  badge:{borderRadius:14,backgroundColor:AM108.primary,
    paddingHorizontal:8,paddingVertical:3},
  badgeText:{color:'#fff',fontWeight:'800',fontSize:11},
  pin:{paddingHorizontal:10,paddingVertical:19},
  compactPin104:{minWidth:44,minHeight:44,paddingVertical:8,
    justifyContent:'center',alignItems:'center'},
  reorderHint102:{fontSize:12,color:'#56718b',paddingHorizontal:5},
  reorderControls102:{flexDirection:'column',alignItems:'center',justifyContent:'center'},
  reorderButton102:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
  reorderText102:{fontSize:22,fontWeight:'800',color:'#1769c2'},
  reorderDisabled102:{color:'#b8c5d2'},
  pinIcon:{fontSize:15},
  unpinned:{color:'#8294a5',fontSize:22},
  empty:{alignItems:'center',padding:25,gap:8},
  clearFilters101:{minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:10,backgroundColor:'#e6f1ff',paddingHorizontal:15,marginTop:5},
  clearFiltersText101:{fontSize:13,fontWeight:'800',color:'#1769c2'},
  emptyTitle:{color:'#224057',fontWeight:'700',fontSize:15},
  emptyBody:{color:'#6b7e90',fontSize:12,lineHeight:18,textAlign:'center'},
  error:{fontSize:12,color:'#a23838'},
  pageProgress170:{fontSize:12,color:'#607a92',textAlign:'center',fontWeight:'600'},
  collapseChats170:{minHeight:48,flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',gap:10,paddingHorizontal:14,
    paddingVertical:11,borderRadius:14,backgroundColor:AM108.surface,
    borderWidth:1,borderColor:AM108.border},
  collapseText170:{fontSize:13,color:'#1769b8',fontWeight:'800',flexShrink:1},
  collapseDetail170:{fontSize:12,color:'#60788f',fontWeight:'700',flexShrink:1},
  showMore169:{minHeight:48,flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',gap:9,paddingHorizontal:14,
    paddingVertical:11,borderRadius:14,backgroundColor:'#eaf3ff',
    borderWidth:1,borderColor:'#c8def7'},
  showMoreTitle169:{fontSize:13,fontWeight:'800',color:'#1769b8',flexShrink:1},
  showMoreDetail169:{fontSize:11,fontWeight:'600',color:'#597992',
    flexShrink:1,textAlign:'right'},
  foot:{fontSize:11,color:'#708499',lineHeight:17,paddingHorizontal:6},
});
