import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AM108} from './activityMapTheme108';
import * as SecureStore from 'expo-secure-store';
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {compactInboxTime261,chatAvatarInitial261} from './chatInboxRow261';
import {compactInboxPreview262,inboxPreviewTone262} from './chatInboxPreview262';
import {inboxActionLabel263,pinnedChatCue263} from './chatRowAction263';
import {ArchivedChatStore,buildUnifiedChats,ChatDensityStore104,filterUnifiedChats,MAX_ARCHIVED_CHATS,MAX_PINNED_CHATS,movePinnedChat102,normalizeArchives,PinnedChatStore,sortUnifiedChats103,toggleArchived,togglePinned} from './unifiedChats';
import {normalizeMuted} from './muteChats';
import {unreadQuickTarget168} from './chatUnreadShortcut168';
import {isUnreadChat171,unreadChatLabel171} from './chatUnreadVisual171';
import {chatSearchPlaceholder172,chatSearchSummary172} from './chatSearchClarity172';
import {highlightSegments} from './messageSearch';
import {CHAT_INBOX_BATCH169,canCollapseChatPage170,nextChatInboxLimit169,visibleChatPage169} from './chatInboxPage169';
import {ChatPreviewStore105,filterHiddenPreviewSearch105,HIDDEN_PREVIEW105} from './chatPreviewPrivacy105';
import {chatDraftVault106} from './chatDraftVault106';
import {scanDraftIndicators106} from './draftInbox106';
import {directQuickPeople193} from './directQuickPeople193';
import NewMessagePicker291 from './NewMessagePicker291';
import {advancedFolderSelected260,primaryInboxFolders260,secondaryInboxFolders260} from './chatInboxNavigation260';
import type {ChatPreviewPreference105} from './chatPreviewPrivacy105';
import {isInvitationPreview75,INVITATION_PREVIEW_LABEL75} from './invitationInbox75';
import type {ChatDensity104,ChatFolder,ChatSort103,UnifiedChat} from './unifiedChats';
import type {InboxRow} from './chatInbox';
import type {DirectInboxRow,DirectPeer} from './directMessages';

type Props={
  accountId:string;authToken:string;groups:InboxRow[];directs:DirectInboxRow[];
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
  accountId,authToken,groups,directs,loading,error,isForeground,onRefresh,onOpenGroup,onOpenPrivate,onOpenSaved,
  onScrollToTop170,mutedKeys,mutedLoaded,muteError,onToggleMute,
}:Props){
  const [search,setSearch]=useState('');
  const [newMessageOpen291,setNewMessageOpen291]=useState(false);
  useEffect(()=>{setNewMessageOpen291(false);},[accountId]);
  const [folder,setFolder]=useState<ChatFolder>('all');
  const [extraFoldersOpen260,setExtraFoldersOpen260]=useState(false);
  // An account switch always closes secondary tools; no cross-account UI state.
  const [toolsState290,setToolsState290]=useState<{accountId:string;open:boolean}>({accountId,open:false});
  const toolsOpen290=isForeground&&toolsState290.accountId===accountId&&toolsState290.open;
  useEffect(()=>{setToolsState290({accountId,open:false});},[accountId]);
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
    // Re-scan when returning from a conversation even if inbox row IDs did
    // not change. An editor may have created or recovered a local draft.
    if(!isForeground)return ()=>{active=false;};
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
  },[accountId,draftScope106,isForeground]);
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
  // Instagram Direct-inspired people row. Never claim these are Stories,
  // active/online users, or people outside the current authorized inbox.
  const quickPeople193=useMemo(()=>directQuickPeople193(rows,archivedSet),
    [rows,archivedSet]);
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
  function previewTone262(row:UnifiedChat){
    return inboxPreviewTone262(previewsHidden105,draftSet106.has(row.key),
      row.kind==='private'&&
        (row.unreadInvitations>0||isInvitationPreview75(row.preview)),
      isUnreadChat171(row.unread));
  }
  function renderFolder260(item:{value:ChatFolder;label:string}){
    return <Pressable key={item.value} accessibilityRole="tab"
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
    </Pressable>;
  }
  return <View style={styles.panel}>
    <View style={styles.header}>
      <View style={styles.headerTitle}>
        <Text style={styles.directEyebrow193}>ACTIVITYMAP · DIRECT</Text>
        <Text accessibilityRole="header" style={styles.title}>Messages</Text>
        <Text style={styles.subtitle}>{rows.length} conversations · {unreadChats} unread</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open Saved Messages"
        style={styles.savedShortcut} onPress={onOpenSaved}>
        <Text style={styles.savedShortcutText}>☆</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="New private message"
        accessibilityHint="Choose from your accepted friends"
        disabled={!isForeground||!authToken}
        accessibilityState={{disabled:!isForeground||!authToken}}
        onPress={()=>{
          if(!isForeground||!authToken)return;
          setToolsState290({accountId,open:false});
          setNewMessageOpen291(true);
        }}
        style={styles.composeButton291}>
        <Text style={styles.composeIcon291}>✎</Text>
      </Pressable>
      <Pressable accessibilityRole="button"
        accessibilityLabel={toolsOpen290?'Hide chat display controls':'Show chat display controls'}
        accessibilityHint="Access refresh, preview privacy, layout and sorting"
        accessibilityState={{expanded:toolsOpen290}}
        onPress={()=>setToolsState290(current=>({
          accountId,open:current.accountId===accountId?!current.open:true,
        }))}
        style={[styles.toolsToggle290,toolsOpen290&&styles.toolsToggleActive290]}>
        <Text style={styles.toolsToggleText290}>{toolsOpen290?'×':'☷'}</Text>
      </Pressable>
    </View>
    {newMessageOpen291&&isForeground&&!!authToken&&
      <NewMessagePicker291 accountId={accountId} token={authToken} isForeground={isForeground}
        onClose={()=>setNewMessageOpen291(false)}
        onSelect={peer=>{setNewMessageOpen291(false);onOpenPrivate(peer);}}/>}
    <View style={styles.searchWrap}>
      <Text style={styles.searchIcon}>⌕</Text>
      <TextInput value={search} onChangeText={setSearch}
        onFocus={()=>setToolsState290({accountId,open:false})} style={styles.search}
        accessibilityLabel="Search all conversations"
        accessibilityHint={previewsHidden105
          ?'Searches chat names only while previews are hidden'
          :'Searches chat names and visible message previews, not full chat history'}
        placeholder={chatSearchPlaceholder172(previewsHidden105)} placeholderTextColor="#838590"
        autoCapitalize="none" autoCorrect={false} returnKeyType="search"/>
      {!!search&&<Pressable accessibilityRole="button" accessibilityLabel="Clear chats search"
        accessibilityHint="Clears the search without changing your chat folder"
        onPress={()=>setSearch('')} style={styles.clearSearch172}>
        <Text style={styles.clear}>×</Text>
      </Pressable>}
    </View>
    {toolsOpen290&&<View style={styles.toolsPanel290} accessibilityLabel="Chat display controls">
      <View style={styles.toolsHeader290}>
        <Text style={styles.toolsTitle290}>Chat controls</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh all chats"
        disabled={!isForeground||loading} style={styles.refresh} onPress={onRefresh}>
        <Text style={styles.refreshText}>{loading?'…':'↻'}</Text>
      </Pressable>

      </View>
      <View style={styles.toolsDisplay290}>
        <Text style={styles.toolsHint290}>Message previews · {previewsHidden105?'Hidden':'Shown'} · Layout</Text>
        <View style={styles.toolsButtons290}>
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
      </View>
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
    </View>}
    {searchReady172&&!!searchSummary172&&<Text accessibilityLiveRegion="polite"
      style={styles.searchSummary172}>{searchSummary172}</Text>}
    {folder==='all'&&!search.trim()&&archivedLoaded&&quickPeople193.length>0&&
      <View style={styles.peopleSection193}>
        <View style={styles.peopleHeading193}>
          <Text style={styles.peopleTitle193}>People</Text>
          <Text style={styles.peopleHint193}>Recent private chats</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.peopleStrip193}>
          {quickPeople193.map(person=>
            <Pressable key={person.key} accessibilityRole="button"
              accessibilityLabel={`Open private chat with ${person.title}`}
              accessibilityHint="Opens an existing private conversation"
              onPress={()=>open(person)}
              style={styles.personButton193}>
              <View style={[styles.personAvatarOuter193,
                person.unread>0&&styles.personAvatarUnread193]}>
                <View style={styles.personAvatar193}>
                  <Text style={styles.personInitial193}>
                    {chatAvatarInitial261(person.title)}
                  </Text>
                </View>
              </View>
              <Text numberOfLines={1} style={styles.personName193}>
                {person.title.trim().split(/\s+/)[0]}
              </Text>
              {person.unread>0&&<View style={styles.personUnreadDot193}/>}
            </Pressable>)}
        </ScrollView>
      </View>}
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
    <View style={styles.folderNav260}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.primaryFolderScroll260}
        contentContainerStyle={styles.folders} keyboardShouldPersistTaps="handled">
        {primaryInboxFolders260(folders,folder,extraFoldersOpen260).map(renderFolder260)}
      </ScrollView>
      <Pressable accessibilityRole="button"
        accessibilityLabel={extraFoldersOpen260?'Hide additional chat folders':'Show additional chat folders'}
        accessibilityHint="Access pinned, drafts, invitations and archived chats"
        accessibilityState={{expanded:extraFoldersOpen260}}
        onPress={()=>setExtraFoldersOpen260(current=>!current)}
        style={[styles.moreFolders260,
          (extraFoldersOpen260||advancedFolderSelected260(folder))&&styles.moreFoldersActive260]}>
        <Text style={styles.moreFoldersText260}>
          {extraFoldersOpen260?'Less ▴':'More ▾'}
        </Text>
      </Pressable>
    </View>
    {extraFoldersOpen260&&<View style={styles.extraFolders260}>
      {secondaryInboxFolders260(folders).map(renderFolder260)}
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
        <View style={[styles.avatarFrame261,compact104&&styles.compactAvatarFrame261,
          isUnreadChat171(row.unread)&&styles.avatarUnreadFrame261]}>
          <View style={[styles.avatar,row.kind==='group'&&styles.groupAvatar,
            compact104&&styles.compactAvatar104]}>
            <Text style={styles.avatarText}>{chatAvatarInitial261(row.title)}</Text>
          </View>
          <View style={[styles.avatarType261,
            row.kind==='group'&&styles.groupAvatarType261]}>
            <Text style={styles.avatarTypeText261}>
              {row.kind==='group'?'G':'DM'}
            </Text>
          </View>
        </View>
        <View style={[styles.textColumn,compact104&&styles.compactTextColumn104]}>
          <View style={styles.topLine}>
            <Text numberOfLines={1} style={[styles.name,compact104&&styles.compactName104,
              isUnreadChat171(row.unread)&&styles.unreadName171]}>
              {search.trim()?highlightSegments(row.title,search).map((part,index)=>
                <Text key={index} style={part.match?styles.chatTitleMatch173:undefined}>
                  {part.text}
                </Text>):row.title}</Text>
            {pinnedChatCue263(row.pinned,archivedSet.has(row.key))&&
              <Text accessibilityLabel="Pinned conversation" style={styles.pinnedMark263}>📌</Text>}
            {draftSet106.has(row.key)&&<Text accessibilityLabel="Unsent draft" style={styles.draftMark106}>✎</Text>}
            {mutedSet.has(row.key)&&<Text accessibilityLabel="Chat alerts muted" style={styles.muteIcon}>🔕</Text>}
            {!!row.timestamp&&<Text numberOfLines={1}
              style={[styles.time,isUnreadChat171(row.unread)&&styles.unreadTime261]}>
              {compactInboxTime261(row.timestamp)}
            </Text>}
          </View>
          <View style={styles.bottomLine}>
            <Text numberOfLines={1} style={[styles.preview,compact104&&styles.compactPreview104,
              isUnreadChat171(row.unread)&&styles.unreadPreview171,
              row.kind==='private'&&
                (row.unreadInvitations>0||isInvitationPreview75(row.preview))&&styles.invitationPreview75,
              previewTone262(row)==='draft'&&styles.draftPreview262,
              previewTone262(row)==='hidden'&&styles.hiddenPreview262]}>
              {previewsHidden105?HIDDEN_PREVIEW105
                :draftSet106.has(row.key)?'Draft · Continue writing'
                :row.kind==='private'&&row.unreadInvitations>0
                  ?`✦ ${row.unreadInvitations} new invitation${row.unreadInvitations===1?'':'s'} · Open chat`
                :row.kind==='private'&&isInvitationPreview75(row.preview)
                  ?INVITATION_PREVIEW_LABEL75:compactInboxPreview262(row.preview)}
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
        accessibilityLabel={inboxActionLabel263(row.title,row.pinned,archivedSet.has(row.key))}
        accessibilityHint="Opens options to pin, mute or archive this conversation"
        onPress={()=>showActions(row)}
        style={[styles.pin,compact104&&styles.compactPin104]}>
        <Text style={styles.menuDots263}>⋮</Text>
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
    <Text style={styles.foot}>Long-press a chat to pin, mute or archive. Previews are private until you show them.</Text>
  </View>;
}
const styles=StyleSheet.create({
  panel:{paddingHorizontal:14,paddingTop:16,paddingBottom:22,gap:13,backgroundColor:'#101014',minHeight:580},
  directEyebrow193:{fontSize:10,fontWeight:'900',letterSpacing:1.6,color:'#A8A4B5'},
  peopleSection193:{gap:9,paddingTop:4},
  peopleHeading193:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',
    paddingHorizontal:3},
  peopleTitle193:{fontSize:15,color:'#F5F4FA',fontWeight:'800'},
  peopleHint193:{fontSize:11,color:'#9597A3',fontWeight:'600'},
  peopleStrip193:{gap:13,paddingHorizontal:1,paddingBottom:2},
  personButton193:{width:68,minHeight:104,alignItems:'center',gap:5,position:'relative'},
  personAvatarOuter193:{height:65,width:65,borderRadius:33,borderWidth:2,
    borderColor:'#36323B',alignItems:'center',justifyContent:'center'},
  personAvatarUnread193:{borderColor:'#BC6CF4'},
  personAvatar193:{height:55,width:55,borderRadius:28,alignItems:'center',
    justifyContent:'center',backgroundColor:'#40314E'},
  personInitial193:{fontSize:22,fontWeight:'800',color:'#FCF5FF'},
  personName193:{fontSize:11,color:'#E6E4EC',fontWeight:'700',maxWidth:67,textAlign:'center'},
  personUnreadDot193:{width:8,height:8,borderRadius:4,backgroundColor:'#8D80FF'},
  header:{flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:4,paddingBottom:4},
  headerTitle:{flex:1,gap:3},
  composeButton291:{minHeight:44,minWidth:44,borderRadius:22,
    backgroundColor:'#2C2936',alignItems:'center',justifyContent:'center'},
  composeIcon291:{fontSize:24,fontWeight:'700',color:'#E9D8FF'},
  toolsToggle290:{minHeight:44,minWidth:44,borderRadius:22,
    backgroundColor:'#26272C',alignItems:'center',justifyContent:'center'},
  toolsToggleActive290:{backgroundColor:'#433657'},
  toolsToggleText290:{fontSize:23,fontWeight:'700',color:'#E9D8FF'},
  toolsPanel290:{backgroundColor:'#1B1A21',borderWidth:1,borderColor:'#37323F',
    borderRadius:18,padding:12,gap:10},
  toolsHeader290:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  toolsTitle290:{fontSize:13,color:'#F4F0FB',fontWeight:'800'},
  toolsDisplay290:{gap:5},
  toolsHint290:{color:'#ABA4B8',fontSize:11,fontWeight:'600'},
  toolsButtons290:{flexDirection:'row',alignItems:'center',gap:9},
  title:{fontSize:29,fontWeight:'800',color:'#F6F6F8',letterSpacing:-0.6},
  subtitle:{fontSize:11,color:'#9597A1'},
  savedShortcut:{minWidth:44,minHeight:44,borderRadius:24,backgroundColor:'#303036',alignItems:'center',justifyContent:'center'},
  savedShortcutText:{fontSize:27,fontWeight:'600',color:'#D7B8FF'},
  refresh:{minWidth:44,minHeight:44,borderRadius:24,backgroundColor:'#26272C',alignItems:'center',justifyContent:'center'},
  refreshText:{fontSize:23,fontWeight:'600',color:'#E6E6EA'},
  unreadQuick168:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,paddingHorizontal:13,paddingVertical:7,borderRadius:16,backgroundColor:'#24232C'},
  unreadQuickActive168:{backgroundColor:'#30283D'},
  unreadQuickTitle168:{fontSize:12,fontWeight:'700',color:'#D9C2FF',flexShrink:1},
  unreadQuickAction168:{fontSize:11,fontWeight:'600',color:'#B8A5D6'},
  searchWrap:{flexDirection:'row',alignItems:'center',borderRadius:19,paddingHorizontal:10,backgroundColor:'#0B0C0F',minHeight:50,borderWidth:1,borderColor:'#26272B'},
  searchIcon:{fontSize:24,color:'#8E8F9A',paddingRight:7},
  search:{fontSize:15,color:'#F0F0F2',flex:1,paddingVertical:9},
  clear:{fontSize:24,color:'#A6A6B0'},
  clearSearch172:{minHeight:44,minWidth:44,alignItems:'center',
    justifyContent:'center',borderRadius:11},
  searchSummary172:{fontSize:11,color:'#9B9DAC',fontWeight:'600',paddingHorizontal:7},
  densityButton104:{minHeight:44,minWidth:62,paddingHorizontal:6,alignItems:'center',justifyContent:'center'},
  densitySelected104:{backgroundColor:'#3C344A',borderRadius:14},
  densityText104:{fontSize:11,fontWeight:'700',color:'#B2B3BD'},
  densitySelectedText104:{color:'#DDCAFF'},
  previewButton105:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:14},
  previewActive105:{backgroundColor:'#35303D'},
  previewIcon105:{fontSize:17},
  previewHint105:{fontSize:11,color:'#9495A0',paddingHorizontal:7},
  invitationShortcut75:{borderRadius:16,backgroundColor:'#272333',paddingVertical:11,paddingHorizontal:14,gap:3,minHeight:56},
  invitationShortcutTitle75:{fontSize:13,color:'#DEC7FF',fontWeight:'800'},
  invitationShortcutHint75:{fontSize:11,color:'#A9A1B6'},
  folderNav260:{flexDirection:'row',alignItems:'center',gap:8,minWidth:0},
  primaryFolderScroll260:{flex:1,minWidth:0},
  moreFolders260:{minHeight:44,minWidth:72,justifyContent:'center',alignItems:'center',
    paddingHorizontal:9,backgroundColor:'#26232E',borderRadius:15,
    borderWidth:1,borderColor:'#3E334D'},
  moreFoldersActive260:{backgroundColor:'#473452',borderColor:'#8B66AB'},
  moreFoldersText260:{fontSize:12,color:'#E8CFFF',fontWeight:'800'},
  extraFolders260:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingHorizontal:2,
    paddingTop:1,paddingBottom:5},
  folders:{gap:7,paddingVertical:4,paddingHorizontal:1},
  folder:{paddingVertical:10,paddingHorizontal:16,minHeight:42,borderRadius:99,backgroundColor:'#28292D',justifyContent:'center'},
  activeFolder:{backgroundColor:'#D1B3FF'},
  folderText:{fontSize:13,color:'#D5D5DD',fontWeight:'700'},
  activeFolderText:{color:'#17121E',fontWeight:'900'},
  sortBar103:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,paddingHorizontal:5},
  sortLabel103:{fontSize:11,color:'#90919C',fontWeight:'700'},
  sortChoices103:{flexDirection:'row',gap:6},
  sortChoice103:{minHeight:44,paddingHorizontal:12,borderRadius:13,backgroundColor:'#24252A',alignItems:'center',justifyContent:'center'},
  sortSelected103:{backgroundColor:'#41354F'},
  sortChoiceText103:{fontSize:11,color:'#A6A7B1',fontWeight:'700'},
  sortSelectedText103:{color:'#E3CBFF'},
  conversation:{flexDirection:'row',alignItems:'center',backgroundColor:'#19191F',
    borderRadius:18,borderWidth:1,borderColor:'#2A2A34',minHeight:84,
    marginBottom:3,overflow:'hidden'},
  compactConversation104:{minHeight:66},
  unreadConversation171:{backgroundColor:'#21202B',borderLeftWidth:2,
    borderLeftColor:'#C9A5FF',borderColor:'#4E405F'},
  openArea:{flex:1,flexDirection:'row',alignItems:'center',paddingVertical:10,
    paddingLeft:11,paddingRight:0,gap:11,minHeight:84},
  compactOpenArea104:{paddingVertical:5,minHeight:66,gap:9},
  avatarFrame261:{width:58,height:58,borderRadius:29,borderWidth:1.5,
    borderColor:'#52405F',alignItems:'center',justifyContent:'center',
    position:'relative',flexShrink:0},
  compactAvatarFrame261:{width:48,height:48,borderRadius:24},
  avatarUnreadFrame261:{borderColor:'#C9A5FF',borderWidth:2},
  avatar:{width:50,height:50,borderRadius:25,backgroundColor:'#4E3859',
    alignItems:'center',justifyContent:'center'},
  compactAvatar104:{width:42,height:42,borderRadius:21},
  groupAvatar:{backgroundColor:'#2F4E57'},
  avatarText:{fontSize:21,color:'#F7EFFF',fontWeight:'800'},
  avatarType261:{position:'absolute',bottom:-2,right:-3,minWidth:23,height:18,
    borderRadius:9,backgroundColor:'#4B3D65',borderWidth:2,borderColor:'#19191F',
    alignItems:'center',justifyContent:'center'},
  groupAvatarType261:{backgroundColor:'#225D60'},
  avatarTypeText261:{fontSize:8,color:'#FFFFFF',fontWeight:'900'},
  textColumn:{flex:1,gap:6,minWidth:0},
  compactTextColumn104:{gap:3},
  topLine:{flexDirection:'row',alignItems:'center',gap:5},
  name:{flex:1,fontSize:15,fontWeight:'800',color:'#F6F6F9'},
  compactName104:{fontSize:14},
  unreadName171:{color:'#FFFFFF',fontWeight:'900'},
  chatTitleMatch173:{backgroundColor:'#C4A4FF',color:'#17121E',fontWeight:'900'},
  pinnedMark263:{fontSize:12,color:'#DBBDFF'},
  draftMark106:{fontSize:13,fontWeight:'800',color:'#E7AB76'},
  muteIcon:{fontSize:11,color:'#9B9CA5'},
  time:{fontSize:11,color:'#93949E',maxWidth:82,flexShrink:0},
  unreadTime261:{color:'#E2C8FF',fontWeight:'800'},
  bottomLine:{flexDirection:'row',alignItems:'center',gap:7},
  preview:{flex:1,fontSize:13,color:'#9597A3'},
  compactPreview104:{fontSize:12},
  unreadPreview171:{color:'#D2D2DE',fontWeight:'600'},
  invitationPreview75:{color:'#D8B8FF',fontWeight:'800'},
  draftPreview262:{color:'#F2B77D',fontWeight:'800'},
  hiddenPreview262:{color:'#92929F',fontWeight:'500'},
  badge:{minWidth:22,minHeight:22,borderRadius:12,backgroundColor:'#BCA2EF',paddingHorizontal:5,paddingVertical:2,alignItems:'center',justifyContent:'center'},
  badgeText:{color:'#17131E',fontWeight:'900',fontSize:11},
  pin:{paddingHorizontal:6,paddingVertical:9,minWidth:44,minHeight:48,
    marginRight:3,borderRadius:13,backgroundColor:'#292630',
    alignItems:'center',justifyContent:'center'},
  compactPin104:{minWidth:44,minHeight:44,paddingVertical:8,justifyContent:'center',alignItems:'center'},
  reorderHint102:{fontSize:11,color:'#9899A3',paddingHorizontal:5},
  reorderControls102:{flexDirection:'column',alignItems:'center',justifyContent:'center'},
  reorderButton102:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
  reorderText102:{fontSize:22,fontWeight:'800',color:'#D4B8FF'},
  reorderDisabled102:{color:'#64656D'},
  pinIcon:{fontSize:15,color:'#B7A1D1'},
  menuDots263:{fontSize:24,fontWeight:'800',color:'#D0C0E1'},
  unpinned:{color:'#72747D',fontSize:22},
  empty:{alignItems:'center',padding:25,gap:8},
  clearFilters101:{minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:13,backgroundColor:'#353043',paddingHorizontal:15,marginTop:5},
  clearFiltersText101:{fontSize:13,fontWeight:'800',color:'#D9C0FF'},
  emptyTitle:{color:'#F4F4F7',fontWeight:'700',fontSize:15},
  emptyBody:{color:'#A4A4B0',fontSize:12,lineHeight:18,textAlign:'center'},
  error:{fontSize:12,color:'#FF999E',paddingHorizontal:5},
  pageProgress170:{fontSize:12,color:'#9A9CAA',textAlign:'center',fontWeight:'600'},
  collapseChats170:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,paddingHorizontal:14,paddingVertical:11,borderRadius:14,backgroundColor:'#292A2F'},
  collapseText170:{fontSize:13,color:'#D4B8FF',fontWeight:'800',flexShrink:1},
  collapseDetail170:{fontSize:12,color:'#9596A2',fontWeight:'700',flexShrink:1},
  showMore169:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:9,paddingHorizontal:14,paddingVertical:11,borderRadius:14,backgroundColor:'#292A31'},
  showMoreTitle169:{fontSize:13,fontWeight:'800',color:'#D3B7FF',flexShrink:1},
  showMoreDetail169:{fontSize:11,fontWeight:'600',color:'#A0A1AB',flexShrink:1,textAlign:'right'},
  foot:{fontSize:11,color:'#797A83',lineHeight:17,paddingHorizontal:6,marginTop:8},
});
