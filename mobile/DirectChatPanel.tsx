import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AM108} from './activityMapTheme108';
import MessageActionPopover180 from './MessageActionPopover180';
import {chatAvatarInitials121,pinnedMessagePreview121} from './chatChrome121';
import {directMessageChrome132,directNearLatest132} from './directMessageChrome132';
import {confirmedDirectRead194} from './directReadReceipt194';
import {directChromeKeys154,sameDirectChromeKeys154} from './directChromeReuse154';
import {directVisibleIndex156,directJumpRetry156} from './privateVirtualJump156';
import {privateVirtualReplayIndex159} from './privateJumpGuard159';
import {privateFailedScrollOffset279} from './privateFailedScrollOffset279';
import {isActiveDirectSend167} from './privateSendScope167';
import type {DirectSendOwner167} from './privateSendScope167';
import type {DirectJump156} from './privateVirtualJump156';
import {shouldFollowComposer135} from './chatComposerViewport135';
import {composerFocusOwnsJump280} from './chatComposerFocus280';
import {shouldRestoreCancelEditFocus268} from './chatEditCancelFocus268';
import {canRestoreFailedDraft272} from './failedDraftRestore272';
import {canActOnFailedRow274,canActOnFailedNotice274} from './chatFailedActionScope274';
import {scopedPrivatePending275,scopedPrivateNotice275} from './directSessionOutbox275';
import {canShowPrivateView276} from './directSessionView276';
import {currentLoadedMenu281} from './currentLoadedMenu281';
import {currentDirectReaction282} from './currentDirectReaction282';
import {currentDirectDelete283} from './currentDirectDelete283';
import {currentDirectMenuAction284} from './currentDirectMenuAction284';
import {chatEditConflict287} from './chatEditConflict287';
import {chatEditAck288} from './chatEditAck288';
import type {DirectMenuTicket284} from './currentDirectMenuAction284';
import type {DirectDeleteTicket283} from './currentDirectDelete283';
import {directSharedEventsDeck278} from './directSharedEventsDeck278';
import type {CancelEditFocusTicket268} from './chatEditCancelFocus268';
import {allowSavedEditReturn270} from './chatSavedEditFocus270';
import type {SavedEditTicket270} from './chatSavedEditFocus270';
import {chatMenuFocusTarget269} from './chatMenuFocus269';
import type {ChatMenuFocusTicket269} from './chatMenuFocus269';
import {contentHeightChanged138} from './chatScrollStability138';
import {privateViewportUpdate152} from './privateViewport152';
import {chatBubbleGrouping134} from './chatBubbleGrouping134';
import {countNewIncoming137,newIncomingLabel137} from './newIncomingHint137';
import {loadedDayChoices141,loadedDayPage141} from './chatDayNavigator141';
import {reconcileDirectPoll133} from './directPoll133';
import {ExploreReadEpoch312} from './exploreRefresh312';
import {ActivityIndicator,Alert,FlatList,Keyboard,KeyboardAvoidingView,Platform,Pressable,
  ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {api} from './api';
import * as Clipboard from 'expo-clipboard';
import {copyableMessage,forwardableMessage} from './messageForward';
import {parseActivityInvitation72} from './activityInvitation72';
import {findLatestUnreadInvitation77} from './invitationJump77';
import {listChatInvitations78,navigateChatInvitation78} from './invitationBrowse78';
import type {ChatInvitation78} from './invitationBrowse78';
import {invitationPage79} from './invitationList79';
import {filterChatInvitations80} from './invitationFilter80';
import type {InvitationDirection80} from './invitationFilter80';
import {displayEventTime} from './timeUI';
import {invitationCardDetails81,invitationQuickAction81} from './invitationCard81';
import {organizeChatInvitations82,invitationTimeHint82} from './invitationSchedule82';
import {invitationMinuteKey142} from './invitationRefresh142';
import type {InvitationSort82,InvitationWindow82} from './invitationSchedule82';
import {browseInvitationGroups83} from './invitationGroups83';
import type {InvitationGroupFilter83} from './invitationGroups83';
import {compactInvitationSummary84} from './invitationCompact84';
import {eventChatShortcut88} from './eventChatNavigation88';
import {privateChatSubtitle85,invitationEmptyHint85,canClearMessageSearch85} from './chatPolish85';
import type {ActivityInvitation72} from './activityInvitation72';
import {useChatDraft} from './useChatDraft';
import {chatDraftVault106} from './chatDraftVault106';
import {mergeDirectMessages,safeDirectReactions,validDirectMessage} from './directMessages';
import {REACTION_EMOJIS} from './chatMedia';
import {reactionChoice139} from './reactionChoice139';
import {messageSwipe128,quickHeartAllowed128} from './messageGestures128';
import {visibleDirectMessages131,pruneDirectOutbox131,markDirectOutbox131} from './directOutbox131';
import type {DirectOutboxMessage131} from './directOutbox131';
import {CHAT_TEXT_LIMIT130,composerLimitHint130} from './messageComposer130';
import {directDraftMayClear251} from './directDraftIntent251';
import {findMessageMatches,highlightSegments,navigateMatchIndex} from './messageSearch';
import {replyJump127,replyReturnIndex127} from './replyNavigation127';
import type {DirectMessage,DirectPeer} from './directMessages';

type Props={
  token:string;userId:string;peer:DirectPeer;isForeground:boolean;onBack:()=>void;
  onRead?:()=>void;
  onForwardText?: (text:string)=>void;
  invitationDraft70?:string;
  onFindActivity72?:(title:string)=>void;
  onOpenActivity74?:(invitation:ActivityInvitation72)=>void;
};

/**
 * v148: keep the expensive message body isolated from parent scroll, draft,
 * reaction and five-second poll updates. Primitive props let React.memo use
 * its default safe shallow comparison: edits, search and invitation changes
 * still update the text; unrelated changes cannot reuse stale callbacks.
 */
type DirectMessageBody148Props={
  content:string;mine:boolean;searchOpen:boolean;searchText:string;
  invitationTitle:string|null;invitationWhen:string|null;invitationLocation:string|null;
};
const DirectMessageBody148=React.memo(function DirectMessageBody148({
  content,mine,searchOpen,searchText,
  invitationTitle,invitationWhen,invitationLocation,
}:DirectMessageBody148Props){
  return invitationTitle!==null&&!searchOpen
    ? <View style={styles.invitationCard73}
        accessibilityLabel={`Activity invitation: ${invitationTitle}. ${invitationWhen??''}. ${invitationLocation??''}. Check availability in Explore.`}>
        <Text style={styles.invitationEyebrow73}>✦ ACTIVITY INVITATION</Text>
        <Text style={styles.invitationTitle73}>{invitationTitle}</Text>
        <View style={styles.invitationDetails73}>
          <Text style={styles.invitationDetail73}>📅 {invitationWhen}</Text>
          <Text style={styles.invitationDetail73}>📍 {invitationLocation}</Text>
        </View>
        <Text style={styles.invitationDisclaimer73}>
          Preview only · Check current availability in Explore
        </Text>
      </View>
    : <Text style={mine?styles.myText:styles.theirText}>
        {searchOpen&&searchText.trim()
          ?highlightSegments(content,searchText).map((segment,index)=>
            <Text key={index}
              style={segment.match?[styles.highlight,mine&&styles.myHighlight]:undefined}>
              {segment.text}
            </Text>)
          :content}
      </Text>;
});

/** Read receipts and edits change independently of static message content. */
type DirectMessageTime148Props={
  mine:boolean;timeLabel:string;read:boolean;edited:boolean;deleted:boolean;
};
const DirectMessageTime148=React.memo(function DirectMessageTime148({
  mine,timeLabel,read,edited,deleted,
}:DirectMessageTime148Props){
  const announcement=[
    timeLabel,
    mine?(read?'Read by recipient':'Sent'):null,
    edited&&!deleted?'edited':null,
    deleted?'deleted':null,
  ].filter(Boolean).join(', ');
  return <Text accessibilityLabel={announcement} style={mine?styles.myTime:styles.theirTime}>
    {timeLabel}
    {mine&&read?' · ✓✓ Read':''}
    {mine&&!read?' · ✓ Sent':''}
    {edited&&!deleted?' · edited':''}
    {deleted?' · deleted':''}
  </Text>;
});

/**
 * v150: unchanged verified rows from v147 keep their reaction chips stable
 * across unrelated composer, search and polling updates.
 * The current handler is injected separately so this component never owns
 * auth credentials, a network request or cross-account state.
 */
type DirectReactionBadges150Props={
  message:DirectMessage;
  mine:boolean;
  disabled:boolean;
  reactToDirectMessage:(message:DirectMessage,emoji:string)=>void;
};
const DirectReactionBadges150=React.memo(function DirectReactionBadges150({
  message,mine,disabled,reactToDirectMessage,
}:DirectReactionBadges150Props){
  if(!message.reactions?.length||message.deleted_at)return null;
  return <View style={[styles.reactionBadges,mine&&styles.reactionBadgesMine]}>
    {message.reactions.map(reaction=><Pressable key={reaction.emoji}
      accessibilityRole="button"
      accessibilityLabel={`${reaction.emoji} reaction, ${reaction.count}. ${reaction.mine?'Tap to remove your reaction':'Tap to react'}`}
      accessibilityState={{selected:reaction.mine,disabled}}
      disabled={disabled} onPress={()=>void reactToDirectMessage(message,reaction.emoji)}
      style={[styles.reactionBadge,reaction.mine&&styles.myReactionBadge]}>
      <Text style={styles.reactionBadgeText}>{reaction.emoji} {reaction.count}</Text>
    </Pressable>)}
  </View>;
});

export default function DirectChatPanel({token,userId,peer,isForeground,onBack,onRead,onForwardText,
  invitationDraft70,onFindActivity72,onOpenActivity74}:Props) {
  // The same peer/account with a NEW auth token is a different UI session.
  // Define identity before optimistic state so render can hide old rows
  // even before useEffect cleanup runs.
  const peerId=peer.user_id;
  const directScope137=peerId+'|'+userId;
  const directScope156=userId+'|'+peerId+'|'+token;
  const [messages,setMessages]=useState<DirectMessage[]>([]);
  // Screen-level privacy gate: prevent old history, Reply and Edit plaintext
  // from flashing after a token/account/peer change but before effects reset.
  const [renderScope276,setRenderScope276]=useState(directScope156);
  // Cache immutable presentation hints until authenticated history or local day changes.
  const localDay132=new Date().toDateString();
  // v154: v147 preserves unaffected message objects, but React still creates a
  // new history array for a read receipt or reaction. Reuse expensive date,
  // invitation and Reply chrome when all chrome-relevant scalars are identical.
  const chromeCache154=useRef<{
    userId:string;peerId:string;token:string;day:string;
    keys:ReturnType<typeof directChromeKeys154>;
    chrome:ReturnType<typeof directMessageChrome132>;
  }|null>(null);
  const chromeKeys154=useMemo(()=>directChromeKeys154(messages),[messages]);
  const messageChrome132=useMemo(()=>{
    const previous=chromeCache154.current;
    if(previous&&previous.userId===userId&&previous.peerId===peer.user_id&&
       previous.token===token&&previous.day===localDay132&&
       sameDirectChromeKeys154(previous.keys,chromeKeys154))return previous.chrome;
    return directMessageChrome132(messages);
  },[messages,chromeKeys154,localDay132,userId,peer.user_id,token]);
  // Update only after the render commits. A rejected/concurrent render must not
  // populate the verified cache for another conversation or a stale snapshot.
  useEffect(()=>{
    chromeCache154.current={
      userId,peerId:peer.user_id,token,day:localDay132,
      keys:chromeKeys154,chrome:messageChrome132,
    };
  },[userId,peer.user_id,token,localDay132,chromeKeys154,messageChrome132]);
  const loadedDirectDays141=useMemo(()=>
    loadedDayChoices141(messages,messageChrome132),[messages,messageChrome132]);
  const bubblePositions134=useMemo(()=>chatBubbleGrouping134(messages),[messages]);
  // Provisional bubbles are never used as authenticated, searchable messages.
  const [pendingDirect131,setPendingDirect131]=useState<DirectOutboxMessage131[]>([]);
  const [pendingScope275,setPendingScope275]=useState(directScope156);
  const scopedPending275=scopedPrivatePending275(
    pendingDirect131,pendingScope275,directScope156);
  const pendingSequence131=useRef(0);
  const optimisticVisible131=useMemo(()=>
    visibleDirectMessages131(messages,scopedPending275).slice(messages.length),
    [messages,scopedPending275]);
  useEffect(()=>{setPendingDirect131(rows=>pruneDirectOutbox131(rows,messages));},[messages]);
  const [draft,setDraft,draftReady70,draftLoadError70,retryDraft250]=useChatDraft(userId,'private',peer.user_id);
  const [hiddenSubmittedDraft131,setHiddenSubmittedDraft131]=useState<string|null>(null);
  // Keep the original saved draft until server confirmation, but display an
  // empty input immediately. Fresh typing never includes the submitted text.
  const composerValue131=hiddenSubmittedDraft131===draft?'':draft;
  const latestDraft130=useRef(draft);
  latestDraft130.current=draft;
  const draftEditEpoch251=useRef(0);
  function changePrivateDraft130(value:string){
    // Even typing the exact same text again is a new, protected intent.
    draftEditEpoch251.current+=1;
    setHiddenSubmittedDraft131(null);
    latestDraft130.current=value;
    setDraft(value);
  }
  const [showInvite70,setShowInvite70]=useState(!!invitationDraft70);
  const [sharedEventsExpanded278,setSharedEventsExpanded278]=useState(false);
  const previewInvite73=invitationDraft70?parseActivityInvitation72(invitationDraft70):null;
  const [loading,setLoading]=useState(true);
  const [sending,setSending]=useState(false);
  const [selectedMessageSnapshot281,setSelectedMessage]=useState<DirectMessage|null>(null);
  const [messageAnchor180,setMessageAnchor180]=useState<{x:number;y:number}|null>(null);
  const [messageScope180,setMessageScope180]=useState('');
  const [menuTicket284,setMenuTicket284]=useState<DirectMenuTicket284|null>(null);
  const committedMenuTicket284=useRef<DirectMenuTicket284|null>(null);
  React.useLayoutEffect(()=>{
    committedMenuTicket284.current=
      selectedMessageSnapshot281&&messageScope180===directScope156&&
      renderScope276===directScope156&&isForeground
        ?menuTicket284:null;
    return()=>{committedMenuTicket284.current=null;};
  },[selectedMessageSnapshot281,messageScope180,directScope156,
     renderScope276,isForeground,menuTicket284]);
  const [replyTo,setReplyTo]=useState<DirectMessage|null>(null);
  const latestReplyId130=useRef<string|null>(null);
  latestReplyId130.current=replyTo?.id??null;
  const [savingMessageId,setSavingMessageId]=useState<string|null>(null);
  const [reactionBusyId,setReactionBusyId]=useState<string|null>(null);
  const [editingMessage,setEditingMessage]=useState<DirectMessage|null>(null);
  const [editingText,setEditingText]=useState('');
  const editTypingEpoch288=useRef(0);
  const editComposerRef181=useRef<React.ComponentRef<typeof TextInput>>(null);
  const replyComposerRef183=useRef<React.ComponentRef<typeof TextInput>>(null);
  const cancelEditFocus268=useRef<CancelEditFocusTicket268|null>(null);
  // A delayed Edit ACK must not close a newer Edit or reopen another peer's
  // keyboard after Cancel Edit/Reply or account switching.
  const editIntentRevision270=useRef(0);
  const menuFocus269=useRef<ChatMenuFocusTicket269|null>(null);
  useEffect(()=>{
    setEditingMessage(null);setEditingText('');
    cancelEditFocus268.current=null;
    editIntentRevision270.current+=1;
    menuFocus269.current=null;
  },[peer.user_id,userId,token]);
  const [mutating,setMutating]=useState(false);
  // A native confirmation closure may capture busy=false before Edit starts.
  // Read the most recent committed mutation state at confirmation tap-time.
  const latestMutating283=useRef(mutating);
  React.useLayoutEffect(()=>{latestMutating283.current=mutating;},[mutating]);
  // v287: an Edit PATCH can finish after this screen changes account,
  // peer, token, or background state. Its old finally cannot release the
  // next session's busy indicator, so revoke old ownership immediately.
  useEffect(()=>{
    latestMutating283.current=false;
    setMutating(false);
  },[directScope156,isForeground]);
  const [error,setError]=useState('');
  // If a slow send fails after new typing, keep the older unsent text recoverable.
  const [failedPending130,setFailedPending130]=useState<string|null>(null);
  const scopedFailedNotice275=scopedPrivateNotice275(
    failedPending130,pendingScope275,directScope156);
  const [refresh,setRefresh]=useState(0);
  const [searchOpen,setSearchOpen]=useState(false);
  const [dayBrowseOpen141,setDayBrowseOpen141]=useState(false);
  const [dayPage141,setDayPage141]=useState(0);
  const directDayPage141=loadedDayPage141(loadedDirectDays141,dayPage141);
  useEffect(()=>{if(searchOpen)setDayBrowseOpen141(false);},[searchOpen]);
  const [atBottom,setAtBottom]=useState(true);
  const [newIncoming137,setNewIncoming137]=useState(0);
  const seenDirect137=useRef<{scope:string;rows:DirectMessage[]}>({scope:'',rows:[]});
  const [inputFocused135,setInputFocused135]=useState(false);
  const [searchText,setSearchText]=useState('');
  const [activeMatchId,setActiveMatchId]=useState<string|null>(null);
  const [unreadInvitationId77,setUnreadInvitationId77]=useState<string|null>(null);
  const [focusedInvitationId77,setFocusedInvitationId77]=useState<string|null>(null);
  const [invitationListOpen79,setInvitationListOpen79]=useState(false);
  const [invitationListPage79,setInvitationListPage79]=useState(0);
  const [invitationSearch80,setInvitationSearch80]=useState('');
  const [invitationDirection80,setInvitationDirection80]=useState<InvitationDirection80>('all');
  const [invitationSort82,setInvitationSort82]=useState<InvitationSort82>('recent');
  const [invitationWindow82,setInvitationWindow82]=useState<InvitationWindow82>('all');
  const [invitationGroup83,setInvitationGroup83]=useState<InvitationGroupFilter83>('all');
  const [invitationAdvanced84,setInvitationAdvanced84]=useState(false);
  // v156: Native FlatList may unmount distant rows. Navigate by exact,
  // server-verified message IDs and bounded, session-scoped index retries.
  const pendingVirtualJump156=useRef<DirectJump156|null>(null);
  const virtualJumpTimer156=useRef<ReturnType<typeof setTimeout>|null>(null);
  // v159: timer callbacks must verify against committed, not captured history.
  const committedHistory159=useRef<{scope:string;rows:DirectMessage[]}>({scope:'',rows:[]});
  const followLatest=useRef(true);
  // Native ScrollView can report duplicate sizes after polls and keyboard changes.
  const lastPrivateHeight146=useRef<number|null>(null);
  const lastPrivateViewport152=useRef<number|null>(null);
  const scroll=useRef<FlatList<DirectMessage>>(null);
  const instance=useRef(0);
  // A confirmed mutation invalidates any older in-flight history snapshot.
  const directHistory316=useRef(new ExploreReadEpoch312());
  const sendLock=useRef(false);
  // v167: a finished POST may only change the conversation which owns it.
  const sendOwner167=useRef<DirectSendOwner167|null>(null);
  const reactionLock=useRef(false);
  const saveLock284=useRef<{
    scope:string;generation:number;menu:DirectMenuTicket284;messageId:string;
  }|null>(null);
  const deleteLock283=useRef<DirectDeleteTicket283<DirectMessage>|null>(null);
  useEffect(()=>{
    if(deleteLock283.current&&
       (deleteLock283.current.scope!==directScope156||!isForeground)){
      deleteLock283.current=null;
      latestMutating283.current=false;
      setMutating(false);
    }
  },[directScope156,isForeground]);
  const dmLongPressHandled=useRef(false);
  const dmSwipeHandled=useRef(false);
  const dmTouchStart=useRef<{x:number;y:number}|null>(null);
  const onReadRef=useRef(onRead);
  onReadRef.current=onRead;
  // A Cancel Edit gesture can restore focus only after React has mounted
  // the regular composer, never for an old peer/account/session.
  useEffect(()=>{
    if(editingMessage)return;
    const ticket=cancelEditFocus268.current;
    if(!ticket)return;
    cancelEditFocus268.current=null;
    if(shouldRestoreCancelEditFocus268(
      ticket,directScope156,0,isForeground,draftReady70,
      !!draftLoadError70,false))
      replyComposerRef183.current?.focus();
  },[editingMessage,directScope156,isForeground,draftReady70,draftLoadError70]);
  useEffect(()=>{draftEditEpoch251.current+=1;},[directScope156]);
  // Track only committed screens (not abandoned concurrent renders), before
  // passive cleanup effects can release the previous conversation's Send lock.
  const latestDirectScope167=useRef(directScope156);
  React.useLayoutEffect(()=>{
    latestDirectScope167.current=directScope156;
  },[directScope156]);
  // A native focus event from a backgrounded or replaced chat must never
  // cancel the new conversation's explicit Reply/Search navigation.
  const committedDirectFocus280=useRef({scope:directScope156,foreground:isForeground});
  React.useLayoutEffect(()=>{
    committedDirectFocus280.current={scope:directScope156,foreground:isForeground};
    return ()=>{committedDirectFocus280.current={scope:'',foreground:false};};
  },[directScope156,isForeground]);
  function handleDirectComposerFocus280(follow:boolean){
    if(!composerFocusOwnsJump280(directScope156,committedDirectFocus280.current.scope,
      isForeground,committedDirectFocus280.current.foreground))return;
    // Tapping an editor supersedes old delayed native jumps. Do NOT close
    // message search, alter selected Reply, or force Latest while reading.
    cancelPendingVirtualJump159();
    setInputFocused135(true);
    if(follow&&shouldFollowComposer135(searchOpen,followLatest.current))
      scroll.current?.scrollToEnd({animated:false});
  }
  // v274: old rendered outbox actions must never copy or dismiss a row from
  // another peer/account/session. Only the last COMMITTED rows are trusted;
  // discarded concurrent renders and unmounted screens never grant access.
  const committedFailedOutbox274=useRef({
    scope:directScope156,rows:scopedPending275,notice:scopedFailedNotice275,
  });
  React.useLayoutEffect(()=>{
    committedFailedOutbox274.current={
      scope:directScope156,rows:scopedPending275,notice:scopedFailedNotice275,
    };
    return ()=>{
      committedFailedOutbox274.current={scope:'',rows:[],notice:null};
    };
  },[directScope156,scopedPending275,scopedFailedNotice275]);
  useEffect(()=>{
    // Switching friend/account/session releases ONLY the previous send's lock.
    // Its eventual response must not clear this thread's draft or outbox.
    if(sendOwner167.current&&sendOwner167.current.scope!==directScope156){
      sendOwner167.current=null;
      sendLock.current=false;
      setSending(false);
      setHiddenSubmittedDraft131(null);
    }
  },[directScope156]);
  useEffect(()=>{
    committedHistory159.current={scope:directScope156,rows:messages};
  },[messages,directScope156]);
  // A native swipe/chip can fire before passive polling effects run.
  // Reactions must be checked against the latest COMMITTED and visible
  // server snapshot, not a stale FlatList row closure or render-in-progress.
  const committedReaction282=useRef<{scope:string;rows:DirectMessage[]}>({
    scope:'',rows:[],
  });
  React.useLayoutEffect(()=>{
    committedReaction282.current={
      scope:directScope156,
      rows:canShowPrivateView276(renderScope276,directScope156,
        !!token&&!!userId&&!!peerId)&&isForeground?messages:[],
    };
    return()=>{committedReaction282.current={scope:'',rows:[]};};
  },[directScope156,renderScope276,messages,token,userId,peerId,isForeground]);
  function cancelPendingVirtualJump159(){
    pendingVirtualJump156.current=null;
    if(virtualJumpTimer156.current)clearTimeout(virtualJumpTimer156.current);
    virtualJumpTimer156.current=null;
  }
  useEffect(()=>()=>{
    committedHistory159.current={scope:'',rows:[]};
    cancelPendingVirtualJump159();
  },[directScope156]);
  useEffect(()=>{
    lastPrivateHeight146.current=null;
    lastPrivateViewport152.current=null;
  },[peerId,userId,token]);
  useEffect(()=>{setDayBrowseOpen141(false);setDayPage141(0);},[peerId,userId,token]);
  useEffect(()=>{setSharedEventsExpanded278(false);},[peerId,userId,token]);
  useEffect(()=>{
    const previous=seenDirect137.current;
    seenDirect137.current={scope:directScope137,rows:messages};
    if(previous.scope!==directScope137){
      setNewIncoming137(0);return;
    }
    const incoming=countNewIncoming137(previous.rows,messages,userId,!followLatest.current);
    if(incoming>0)setNewIncoming137(count=>Math.min(100,count+incoming));
  },[messages,directScope137,userId]);
  useEffect(()=>{setSelectedMessage(null);setMessageAnchor180(null);},[directScope156]);
  // A previous Save must not leave the next peer with a busy Save button.
  useEffect(()=>{
    saveLock284.current=null;
    setSavingMessageId(null);
  },[directScope156]);
  useEffect(()=>{
    if(!isForeground){saveLock284.current=null;setSavingMessageId(null);}
  },[isForeground]);
  const messageById=useMemo(()=>new Map<string,DirectMessage>(
    messages.map((item):[string,DirectMessage]=>[item.id,item])),[messages]);
  // A poll may edit/delete/evict a selected message while its menu is open.
  // Rebind the old long-press snapshot to the current authenticated row.
  const selectedMessage=currentLoadedMenu281(
    selectedMessageSnapshot281,messageById,
    messageScope180===directScope156&&isForeground);
  // v163: only loaded, undeleted originals can be revisited from the composer.
  const replyPreviewTarget163=useMemo(()=>
    replyTo&&directVisibleIndex156(messages,replyTo.id)>=0?replyTo.id:null,
    [messages,replyTo?.id]);
  // v165: an unavailable original cannot be submitted as a Reply; plain sends
  // remain available after using the independent Cancel Reply control.
  const replyUnavailable165=!!replyTo&&!replyPreviewTarget163;
  const searchMatches=useMemo(()=>findMessageMatches(messages,searchText),[messages,searchText]);
  // Browse only verified invitation cards from this peer's loaded DM history.
  const invitationCards78=useMemo(()=>listChatInvitations78(messages),[messages]);
  const eventShortcut88=eventChatShortcut88(invitationDraft70,invitationCards78,messages);
  const activeInvitationIndex78=invitationCards78.findIndex(row=>row.id===focusedInvitationId77);
  const filteredInvitations80=useMemo(()=>filterChatInvitations80(
    invitationCards78,messages,userId,invitationSearch80,invitationDirection80,
  ),[invitationCards78,messages,userId,invitationSearch80,invitationDirection80]);
  // v142: the shared schedule hints only carry minute precision. Do not
  // re-sort or re-group validated private invitations on every composer render.
  // Crossing a minute boundary still invalidates upcoming and day grouping.
  const now82=Date.now();
  const invitationMinute142=invitationMinuteKey142(now82);
  const invitationTimezone142=new Date(now82).getTimezoneOffset();
  const orderedInvitations82=useMemo(()=>organizeChatInvitations82(
    filteredInvitations80,messageById,invitationSort82,invitationWindow82,now82,
  ),[filteredInvitations80,messageById,invitationSort82,invitationWindow82,invitationMinute142,invitationTimezone142]);
  const invitationGroups83=useMemo(()=>
    browseInvitationGroups83(orderedInvitations82,messageById,invitationGroup83,now82),
    [orderedInvitations82,messageById,invitationGroup83,invitationMinute142,invitationTimezone142]);
  const invitationListSlice79=useMemo(()=>
    invitationPage79(invitationGroups83.rows,invitationListPage79),
    [invitationGroups83.rows,invitationListPage79]);
  const invitationSummary84=compactInvitationSummary84(
    invitationSearch80,invitationDirection80,invitationSort82,invitationWindow82,
  );
  // v127: never navigate to a DM outside the 100 currently loaded messages.
  const [replyJourney127,setReplyJourney127]=useState<{sourceId:string;targetId:string}|null>(null);
  const [replyHighlight127,setReplyHighlight127]=useState<string|null>(null);
  const activeReplyLink127=replyJourney127?replyJump127(messages,replyJourney127.sourceId):null;
  const canReturnReply127=activeReplyLink127?.targetId===replyJourney127?.targetId&&
    replyReturnIndex127(messages,activeReplyLink127)!==null;
  useEffect(()=>{
    setReplyJourney127(null);setReplyHighlight127(null);
  },[peerId,userId,token]);
  useEffect(()=>{
    if(!replyHighlight127)return;
    const timeout=setTimeout(()=>setReplyHighlight127(null),2200);
    return()=>clearTimeout(timeout);
  },[replyHighlight127]);
  function jumpToVerifiedDirect156(messageId:string,viewPosition=0.3){
    const index=directVisibleIndex156(messages,messageId);
    if(index<0)return;
    followLatest.current=false;setAtBottom(false);
    if(virtualJumpTimer156.current)clearTimeout(virtualJumpTimer156.current);
    virtualJumpTimer156.current=null;
    pendingVirtualJump156.current={
      id:messageId,scope:directScope156,viewPosition,retries:0,
    };
    scroll.current?.scrollToIndex({index,animated:true,viewPosition});
  }
  function scrollToPrivateReply127(messageId:string){
    jumpToVerifiedDirect156(messageId,0.3);
  }
  function jumpToPrivateDay141(dayId:string){
    const choice=loadedDirectDays141.find(day=>day.id===dayId);
    if(!choice||!messages.some(row=>row.id===dayId&&!row.deleted_at))return;
    setDayBrowseOpen141(false);
    setReplyJourney127(null);
    setReplyHighlight127(dayId);
    scrollToPrivateReply127(dayId);
  }
  function jumpToPrivateReply127(sourceId:string){
    const link=replyJump127(messages,sourceId);
    if(!link)return;
    setReplyJourney127({sourceId:link.sourceId,targetId:link.targetId});
    setReplyHighlight127(link.targetId);
    scrollToPrivateReply127(link.targetId);
  }
  function returnFromPrivateReply127(){
    if(!activeReplyLink127||!canReturnReply127)return;
    const sourceId=activeReplyLink127.sourceId;
    setReplyJourney127(null);
    setReplyHighlight127(sourceId);
    scrollToPrivateReply127(sourceId);
  }
  function navigateInvitation78(direction:-1|1){
    const next=navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction);
    if(!next)return;
    focusInvitation79(next);
  }
  function focusInvitation79(next:ChatInvitation78){
    // The selected card must come from the latest validated local DM list.
    if(!invitationCards78.some(card=>card.id===next.id))return;
    setFocusedInvitationId77(next.id);
    setSharedEventsExpanded278(false);
    jumpToVerifiedDirect156(next.id,0.3);
  }
  const inviteTarget77=unreadInvitationId77?messageById.get(unreadInvitationId77):undefined;
  const canJumpInvitation77=!!inviteTarget77&&!inviteTarget77.deleted_at&&
    !!parseActivityInvitation72(inviteTarget77.content);
  const sharedEventsDeck278=directSharedEventsDeck278(
    invitationCards78.length,!!eventShortcut88&&!!onOpenActivity74,
    canJumpInvitation77,sharedEventsExpanded278,searchOpen);
  useEffect(()=>{
    if(!sharedEventsDeck278.available)setSharedEventsExpanded278(false);
  },[sharedEventsDeck278.available]);
  function jumpToInvitation77(){
    if(!canJumpInvitation77||!unreadInvitationId77)return;
    setFocusedInvitationId77(unreadInvitationId77);
    setSharedEventsExpanded278(false);
    jumpToVerifiedDirect156(unreadInvitationId77,0.3);
  }
  const activeMatchIndex=searchMatches.findIndex(message=>message.id===activeMatchId);
  const currentMatch=activeMatchIndex>=0?searchMatches[activeMatchIndex]:null;
  function navigateSearch(direction:-1|1) {
    if(searchMatches.length===0)return;
    const base=activeMatchIndex>=0?activeMatchIndex
      :direction===1?searchMatches.length-1:0;
    const next=navigateMatchIndex(base,searchMatches.length,direction);
    const selected=searchMatches[next];
    // Navigating older history is a deliberate scroll, not a follow-latest cue.
    setActiveMatchId(selected.id);
    jumpToVerifiedDirect156(selected.id,0.3);
  }
  useEffect(()=>{
    pendingVirtualJump156.current=null;
    if(virtualJumpTimer156.current)clearTimeout(virtualJumpTimer156.current);
    virtualJumpTimer156.current=null;
    setUnreadInvitationId77(null);setFocusedInvitationId77(null);
    setInvitationListOpen79(false);setInvitationListPage79(0);
    setInvitationSearch80('');setInvitationDirection80('all');
    setInvitationSort82('recent');setInvitationWindow82('all');
    setInvitationGroup83('all');setInvitationAdvanced84(false);
    setSearchOpen(false);setSearchText('');
    setActiveMatchId(null);followLatest.current=true;setAtBottom(true);setNewIncoming137(0);
    setSelectedMessage(null);setReplyTo(null);setEditingMessage(null);setEditingText('');
    // v275: clear token-only session changes too, not just peer/user changes.
    // Render-time masking prevents old outbox rows flashing before this effect.
    setFailedPending130(null);setPendingDirect131([]);setPendingScope275(directScope156);
    setHiddenSubmittedDraft131(null);
    reactionLock.current=false;setReactionBusyId(null);
  },[peerId,userId,token]);
  useEffect(()=>{
    const current=++instance.current;
    // Scope and history reset in the SAME effect so the view never unmasks
    // previous-session plaintext between separate state updates.
    setRenderScope276(directScope156);setMessages([]);setError('');setLoading(true);
    if(!isForeground) {setLoading(false);return ()=>{instance.current++};}
    let busy=false;
    async function load(){
      if(busy)return;
      busy=true;
      const historyTicket316=directHistory316.current.begin();
      try{
        const data=await api<unknown>(`/me/direct-messages/${encodeURIComponent(peerId)}`,token);
        if(instance.current!==current||latestDirectScope167.current!==directScope156||
           !directHistory316.current.isCurrent(historyTicket316))return;
        if(!Array.isArray(data))throw Error('Invalid private messages response');
        const rows=data.filter(validDirectMessage);
        // Capture the unread target BEFORE the existing read receipt POST.
        // Refreshes after read_at changes must not erase this in-chat shortcut.
        const unreadInvite77=findLatestUnreadInvitation77(rows,userId);
        if(unreadInvite77)setUnreadInvitationId77(unreadInvite77);
        // v133: unchanged five-second responses do not invalidate the v132 cache.
        setMessages(before=>reconcileDirectPoll133(before,rows));
        setError('');
        if(rows.some(row=>row.sender_id!==userId&&!row.read_at)){
          // Recipient marks only the peer's messages as read.
          await api<{updated:number}>(`/me/direct-messages/${encodeURIComponent(peerId)}/read`,
            token,'POST');
          if(instance.current===current) onReadRef.current?.();
        }
      }catch(reason) {
        if(instance.current===current)
          setError(reason instanceof Error?reason.message:'Cannot load private messages');
      }finally{busy=false;if(instance.current===current)setLoading(false);}
    }
    void load();
    const timer=setInterval(()=>{void load()},5000);
    return ()=>{instance.current++;clearInterval(timer)};
  },[token,userId,peerId,isForeground,refresh]);
  async function send(){
    const content=draft.trim();
    const submittedDraft130=draft;
    const submittedDraftEpoch251=draftEditEpoch251.current;
    if(!draftReady70||draftLoadError70||!content||content.length>CHAT_TEXT_LIMIT130||
       sendLock.current||!isForeground)return;
    const replyId=replyTo?.id;
    if(replyId&&messageById.get(replyId)?.deleted_at){
      setError('Original message was deleted. Cancel Reply and try again.');
      return;
    }
    // Recheck the latest loaded authenticated history at Send time, not only
    // the earlier render: polling can remove the original while typing.
    if(replyId&&directVisibleIndex156(messages,replyId)<0){
      setError('Original message unavailable. Cancel Reply to send your message.');
      return;
    }
    const draftTicket252=chatDraftVault106.captureSend252(
      userId,'private',peerId,submittedDraft130);
    sendLock.current=true;setSending(true);setError('');
    const localId131=`local-direct-${++pendingSequence131.current}`;
    sendOwner167.current={scope:directScope156,localId:localId131};
    const optimistic131:DirectOutboxMessage131={
      id:localId131,sender_id:userId,content,
      sent_at:new Date().toISOString(),reply_to_id:replyId??null,
      delivery:'sending',
    };
    // v267: a confirmed Send gesture exits message search and any
    // old Reply navigation. The new optimistic bubble belongs at Latest.
    // Never dismiss the keyboard or reset search when Send is rejected.
    cancelPendingVirtualJump159();
    setSearchOpen(false);setSearchText('');setActiveMatchId(null);
    setReplyJourney127(null);setDayBrowseOpen141(false);
    followLatest.current=true;setAtBottom(true);setNewIncoming137(0);
    setHiddenSubmittedDraft131(submittedDraft130);
    setPendingDirect131(rows=>[...rows,optimistic131].slice(-20));
    const current=instance.current;
    try{
      const saved=await api<DirectMessage>(
        `/me/direct-messages/${encodeURIComponent(peerId)}`,token,'POST',
        replyId?{content,reply_to_id:replyId}:{content});
      if(!validDirectMessage(saved))throw new Error('Message not confirmed by server');
      // This clear is safe after unmount because it checks the shared vault
      // generation and the original encrypted raw text before deleting.
      void chatDraftVault106.confirmSent252(draftTicket252).catch(()=>{});
      if(current!==instance.current||latestDirectScope167.current!==directScope156||
         !isActiveDirectSend167(sendOwner167.current,directScope156,localId131)){
        // Changed session while POST was in flight: do not touch another chat.
        return;
      }
      directHistory316.current.begin();
      setMessages(old=>mergeDirectMessages(old,[saved]));
      setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'sent',saved.id));
      // This network response must not erase a newer draft typed while sending.
      if(directDraftMayClear251(submittedDraft130,latestDraft130.current,
          submittedDraftEpoch251,draftEditEpoch251.current)){
        draftEditEpoch251.current+=1;
        latestDraft130.current='';
        setDraft('');
      }
      if(latestReplyId130.current===replyId)setReplyTo(null);
    }catch(reason){
      if(current===instance.current&&latestDirectScope167.current===directScope156&&
         isActiveDirectSend167(sendOwner167.current,directScope156,localId131)){
        setError(reason instanceof Error?reason.message:'Message failed. Try again.');
        setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'failed'));
        if(latestDraft130.current!==submittedDraft130)
          setFailedPending130(submittedDraft130);
      }
      // An older request cannot mark a new friend's outbox as failed.
    }finally{
      if(latestDirectScope167.current===directScope156&&
         isActiveDirectSend167(sendOwner167.current,directScope156,localId131)){
        sendOwner167.current=null;
        sendLock.current=false;
        setHiddenSubmittedDraft131(null);
        setSending(false);
      }
    }
  }
  async function editOwnMessage(){
    if(!editingMessage||editingMessage.sender_id!==userId||
       !editingText.trim()||editingText.trim().length>2000||mutating||
       !isForeground||latestDirectScope167.current!==directScope156)return;
    // A poll can delete or update the source after Edit was opened.
    // Preserve the unsent editingText rather than overwriting a newer edit.
    const latest287=currentDirectReaction282(
      editingMessage,committedReaction282.current.rows,
      directScope156,committedReaction282.current.scope,isForeground);
    const conflict287=chatEditConflict287(editingMessage,latest287);
    if(conflict287!=='ready'){
      Alert.alert('Message changed',conflict287==='missing'
        ?'This message is no longer available. Copy your edit before closing the editor.'
        :'This message was updated elsewhere. Copy your edit and reopen Edit to review the latest text.');
      return;
    }
    latestMutating283.current=true;
    setMutating(true);setError('');
    const current=instance.current;
    const editTarget270=editingMessage.id;
    const submittedEditText288=editingText;
    const submittedTypingEpoch288=editTypingEpoch288.current;
    const savedEditTicket270:SavedEditTicket270={
      scope:directScope156,sessionRevision:0,
      editIntent:editIntentRevision270.current,messageId:editTarget270,
      focusedAtSubmit:editComposerRef181.current?.isFocused()===true,
    };
    try{
      const saved=await api<DirectMessage>(
        `/me/direct-messages/${encodeURIComponent(peerId)}/${editTarget270}`,
        token,'PATCH',{content:editingText.trim()});
      if(!validDirectMessage(saved)||saved.id!==editTarget270||
         saved.sender_id!==editingMessage.sender_id||
         saved.sent_at!==editingMessage.sent_at||!!saved.deleted_at)
        throw Error('Message edit not confirmed.');
      if(current===instance.current&&latestDirectScope167.current===directScope156){
        // Even a confirmed PATCH can race a poll or newer Edit. Never close
        // the composer if the current server history contradicts the ACK.
        const live288=committedReaction282.current.scope===directScope156
          ?committedReaction282.current.rows.find(row=>row.id===editTarget270)
          :null;
        directHistory316.current.begin();
        const ack288=chatEditAck288(editingMessage,saved,live288,submittedEditText288);
        if(ack288==='conflict'){
          if(editIntentRevision270.current===savedEditTicket270.editIntent)
            Alert.alert('Message changed while saving',
              'Your edit remains in the editor. Review the newest message before trying again.');
          return;
        }
        if(ack288==='apply')
          setMessages(before=>chatEditAck288(editingMessage,saved,
            before.find(row=>row.id===editTarget270),submittedEditText288)==='apply'
            ?mergeDirectMessages(before,[saved]):before);
        // The latest typing intent is independent of the Edit selection
        // epoch: typing again while PATCH runs must never be erased.
        if(editIntentRevision270.current===savedEditTicket270.editIntent){
          if(editTypingEpoch288.current!==submittedTypingEpoch288){
            setEditingMessage(saved); // Rebase unsent typing onto confirmed edit.
            return;
          }
          const returnFocus270=allowSavedEditReturn270(
            savedEditTicket270,directScope156,0,editIntentRevision270.current,
            editingMessage?.id,isForeground,true,
            editComposerRef181.current?.isFocused()===true);
          if(returnFocus270)cancelEditFocus268.current={
            scope:directScope156,revision:0,wasFocused:true,
          };
          setEditingMessage(null);setEditingText('');setSelectedMessage(null);
        }
      }
    }catch(reason){if(current===instance.current)
      Alert.alert('Edit message',reason instanceof Error?reason.message:'Unable to edit.');}
    finally{if(current===instance.current){
      latestMutating283.current=false;
      setMutating(false);
    }}
  }
  async function reactToDirectMessage(message:DirectMessage,emoji:string){
    // A stale FlatList chip/swipe or old menu must never send a reaction for
    // a deleted, evicted, or different-auth-session message.
    const target282=currentDirectReaction282(
      message,committedReaction282.current.rows,directScope156,
      committedReaction282.current.scope,isForeground);
    if(!target282||reactionLock.current||
       latestDirectScope167.current!==directScope156||
       !REACTION_EMOJIS.some(value=>value===emoji))return;
    reactionLock.current=true;
    const current=instance.current;
    setReactionBusyId(target282.id);
    try{
      const saved=await api<{message_id:string;reactions:unknown}>(
        `/me/direct-messages/${encodeURIComponent(peerId)}/reactions`,
        token,'POST',{message_id:target282.id,emoji});
      if(saved?.message_id!==target282.id||!Array.isArray(saved.reactions))
        throw Error('Reaction not confirmed.');
      // A later poll may have removed or deleted the row while POST ran.
      // Ignore old ACKs and never rehydrate reactions on deleted history.
      if(current!==instance.current||
         !currentDirectReaction282(
           target282,committedReaction282.current.rows,directScope156,
           committedReaction282.current.scope,isForeground))return;
      const verified=safeDirectReactions(saved.reactions);
      directHistory316.current.begin();
      setMessages(rows=>rows.map(row=>
        row.id===target282.id&&row.sender_id===target282.sender_id&&
        row.sent_at===target282.sent_at&&!row.deleted_at
        ?{...row,reactions:verified}:row));
      setSelectedMessage(selected=>selected?.id===target282.id?null:selected);
    }catch(reason){
      if(current===instance.current)
        Alert.alert('React to message',reason instanceof Error?reason.message:'Unable to react.');
    }finally{
      if(current===instance.current){
        reactionLock.current=false;
        setReactionBusyId(null);
      }
    }
  }
  // v150: stable chip callback without a stale auth closure. New chat/account
  // scopes get a new callback; old chips cannot submit to the new peer.
  const reactionAction150=useRef<{
    userId:string;peerId:string;token:string;
    handler:(message:DirectMessage,emoji:string)=>Promise<void>;
  }|null>(null);
  reactionAction150.current={userId,peerId,token,handler:reactToDirectMessage};
  const stableReactionPress150=useMemo(()=>{
    const scope={userId,peerId,token};
    return (message:DirectMessage,emoji:string)=>{
      const action=reactionAction150.current;
      if(!action||action.userId!==scope.userId||
         action.peerId!==scope.peerId||action.token!==scope.token)return;
      void action.handler(message,emoji);
    };
  },[userId,peerId,token]);
  function resolveDirectMenuAction284(message:DirectMessage):DirectMessage|null{
    // A stale RN handler may execute after unmount, another menu opening,
    // or A -> B -> A. Match the exact committed selection and canonical row.
    if(latestDirectScope167.current!==directScope156)return null;
    return currentDirectMenuAction284(
      message,committedReaction282.current,directScope156,
      menuTicket284,committedMenuTicket284.current,
      instance.current,isForeground);
  }
  async function saveDirectText(message:DirectMessage){
    const currentRow284=resolveDirectMenuAction284(message);
    const selectedTicket284=menuTicket284;
    if(!currentRow284||!copyableMessage(currentRow284)||
       !selectedTicket284||saveLock284.current)return;
    const current=instance.current;
    const saving284={
      scope:directScope156,generation:current,
      menu:selectedTicket284,messageId:currentRow284.id,
    };
    saveLock284.current=saving284;
    setSavingMessageId(currentRow284.id);
    try{
      const result=await api<{id:string;already_saved:boolean}>(
        '/me/saved-messages/direct',token,'POST',
        {peer_id:peerId,message_id:currentRow284.id});
      if(!result?.id)throw Error('Save was not confirmed.');
      if(current!==instance.current||latestDirectScope167.current!==directScope156||
         saveLock284.current!==saving284||
         committedMenuTicket284.current!==selectedTicket284)return;
      setSelectedMessage(selected=>
        selected?.id===currentRow284.id?null:selected);
      Alert.alert(result.already_saved?'Already saved':'Saved',
        result.already_saved?'This message is already saved.':'Open Chats → Saved to find it.');
    }catch(reason){
      if(current===instance.current&&latestDirectScope167.current===directScope156&&
         saveLock284.current===saving284&&
         committedMenuTicket284.current===selectedTicket284)
        Alert.alert('Save message',reason instanceof Error?reason.message:'Unable to save.');
    }finally{
      if(saveLock284.current===saving284){
        saveLock284.current=null;
        if(current===instance.current&&latestDirectScope167.current===directScope156)
          setSavingMessageId(null);
      }
    }
  }
  async function copyDirectMessage(message:DirectMessage){
    const currentRow284=resolveDirectMenuAction284(message);
    if(!currentRow284||!copyableMessage(currentRow284))return;
    const current=instance.current;
    const selectedTicket284=menuTicket284;
    try{
      await Clipboard.setStringAsync(currentRow284.content,{android:{isSensitive:true}});
      if(current===instance.current&&latestDirectScope167.current===directScope156&&
         committedMenuTicket284.current===selectedTicket284)
        setSelectedMessage(selected=>
          selected?.id===currentRow284.id?null:selected);
    }catch{
      if(current===instance.current&&latestDirectScope167.current===directScope156&&
         committedMenuTicket284.current===selectedTicket284)
        Alert.alert('Copy message','Unable to copy the message.');
    }
  }
  function forwardDirectMessage284(message:DirectMessage){
    const currentRow284=resolveDirectMenuAction284(message);
    if(!currentRow284||!forwardableMessage(currentRow284)||!onForwardText)return;
    // Forward only the currently loaded canonical text, never the old menu
    // closure's captured plaintext. The origin menu is dismissed by identity.
    onForwardText(currentRow284.content);
    setSelectedMessage(selected=>selected?.id===currentRow284.id?null:selected);
  }
  function beginDirectReply(message:DirectMessage,fromContextMenu=false){
    // v286: menu Reply needs the EXACT current long-press; swipe Reply
    // needs the last committed current-session server row, not its memoized
    // FlatList item. Both fail closed when the original was deleted/evicted.
    const original286=fromContextMenu
      ?resolveDirectMenuAction284(message)
      :currentDirectReaction282(message,committedReaction282.current.rows,
        directScope156,committedReaction282.current.scope,isForeground);
    if(editingMessage||!original286||sending||!isForeground||
       latestDirectScope167.current!==directScope156)return;
    if(fromContextMenu)menuFocus269.current={
      kind:'reply',scope:directScope156,revision:0,messageId:original286.id,
    };
    else menuFocus269.current=null;
    editIntentRevision270.current+=1;
    setReplyTo(original286);setSelectedMessage(null);setEditingMessage(null);
    setError('');
    // Swipe-to-Reply focuses immediately; modal Reply waits for onDismiss.
    if(!fromContextMenu)replyComposerRef183.current?.focus();
  }
  function beginDirectEdit(message:DirectMessage):boolean{
    // v286: stale Edit menu callbacks cannot replace the composer with
    // old plaintext or edit a message that vanished after the last poll.
    const original286=resolveDirectMenuAction284(message);
    if(!original286||!isForeground||latestDirectScope167.current!==directScope156||
       original286.sender_id!==userId||latestMutating283.current||
       !Number.isFinite(Date.parse(original286.sent_at))||
       Date.now()-Date.parse(original286.sent_at)>48*60*60*1000)return false;
    menuFocus269.current={
      kind:'edit',scope:directScope156,revision:0,messageId:original286.id,
    };
    editIntentRevision270.current+=1;
    setEditingMessage(original286);setEditingText(original286.content);
    setReplyTo(null);setSelectedMessage(null);
    return true;
  }
  function deleteOwnMessage(message:DirectMessage){
    // The Alert stays alive in native UI while a user can switch peer,
    // account, token, foreground, or even return A -> B -> A.
    const ticket283:DirectDeleteTicket283<DirectMessage>={
      scope:directScope156,generation:instance.current,message,
    };
    if(latestDirectScope167.current!==directScope156||deleteLock283.current||
       !currentDirectDelete283(ticket283,committedReaction282.current,
         directScope156,instance.current,isForeground,userId,latestMutating283.current))return;
    Alert.alert('Delete message?','Remove this message for both people?',[
      {text:'Cancel',style:'cancel'},
      {text:'Delete for everyone',style:'destructive',onPress:()=>{
        // A confirmation must be validated a second time immediately BEFORE
        // sending DELETE. Never trust only the old snapshot or Alert closure.
        if(latestDirectScope167.current!==directScope156||deleteLock283.current)return;
        const currentRow283=currentDirectDelete283(
          ticket283,committedReaction282.current,directScope156,
          instance.current,isForeground,userId,latestMutating283.current);
        if(!currentRow283)return;
        deleteLock283.current=ticket283;
        latestMutating283.current=true;
        const current=ticket283.generation;
        setMutating(true);
        void api<DirectMessage>(
          `/me/direct-messages/${encodeURIComponent(peerId)}/${currentRow283.id}`,token,'DELETE')
          .then(saved=>{
            if(!validDirectMessage(saved)||!saved.deleted_at||
               saved.id!==currentRow283.id||
               saved.sender_id!==currentRow283.sender_id||
               saved.sent_at!==currentRow283.sent_at)
              throw Error('Deletion not confirmed.');
            if(current===instance.current&&
               latestDirectScope167.current===directScope156&&
               deleteLock283.current===ticket283){
              // Do not resurrect an evicted message using a late DELETE ACK.
              directHistory316.current.begin();
              setMessages(before=>before.some(row=>
                row.id===currentRow283.id&&row.sender_id===currentRow283.sender_id&&
                row.sent_at===currentRow283.sent_at&&!row.deleted_at)
                  ?mergeDirectMessages(before,[saved]):before);
              setSelectedMessage(selected=>
                selected?.id===currentRow283.id?null:selected);
              setEditingMessage(edit=>
                edit?.id===currentRow283.id?null:edit);
            }
          }).catch(reason=>{
            if(current===instance.current&&
               latestDirectScope167.current===directScope156&&
               deleteLock283.current===ticket283)
              Alert.alert('Delete message',reason instanceof Error?reason.message:'Deletion failed.');
          }).finally(()=>{
            if(deleteLock283.current===ticket283){
              deleteLock283.current=null;
              latestMutating283.current=false;
              if(current===instance.current&&latestDirectScope167.current===directScope156)
                setMutating(false);
            }
          });
      }},
    ]);
  }
  // v161: keep the native FlatList row factory stable while composing a draft.
  // Commands are resolved at tap-time so a memoized cell never invokes stale
  // edit, Reply, reaction, or search handlers after an unrelated state change.
  const directRowActions161=useRef<{
    scope:string;
    reply:(message:DirectMessage)=>void;
    react:(message:DirectMessage,emoji:string)=>Promise<void>;
    jumpReply:(messageId:string)=>void;
  }|null>(null);
  directRowActions161.current={
    scope:directScope156,reply:beginDirectReply,
    react:reactToDirectMessage,jumpReply:jumpToPrivateReply127,
  };
  const renderDirectMessage161=React.useCallback(
    ({item:message,index}:{item:DirectMessage;index:number})=>{
        const rowChrome132=messageChrome132[index];
        const bubblePosition134=bubblePositions134[index];
        const replyPlan127=rowChrome132?.replyPlan??null;
        const day121=rowChrome132?.dayLabel??'';
        const previousDay121=rowChrome132?.previousDayLabel??'';
        const mine=message.sender_id===userId;
        const invitation72=rowChrome132?.invitation??null;
        return <React.Fragment key={message.id}>
         {!!day121 && day121!==previousDay121 && <Text style={styles.dayChip121}>{day121}</Text>}
         <Pressable
          accessibilityRole="button"
          accessibilityLabel={mine&&!message.deleted_at
            ?'Your private message. Hold for options':'Private message. Hold for options'}
          onPressIn={()=>{dmLongPressHandled.current=false;}}
          onTouchStart={event=>{
            dmSwipeHandled.current=false;
            dmTouchStart.current={x:event.nativeEvent.pageX,y:event.nativeEvent.pageY};
          }}
          onTouchEnd={event=>{
            const start=dmTouchStart.current;dmTouchStart.current=null;
            if(!start||dmLongPressHandled.current)return;
            const dx=event.nativeEvent.pageX-start.x;
            const dy=event.nativeEvent.pageY-start.y;
            const gesture=messageSwipe128(dx,dy,!message.deleted_at,
              isForeground&&!reactionLock.current&&quickHeartAllowed128(message));
            if(gesture==='reply'){
              if(editingMessage)return;
              dmSwipeHandled.current=true;
              const action=directRowActions161.current;
              if(action?.scope===directScope156)action.reply(message);
            }else if(gesture==='heart'){
              dmSwipeHandled.current=true;setSelectedMessage(null);
              const action=directRowActions161.current;
              if(action?.scope===directScope156)void action.react(message,'❤️');
            }
          }}
          onPress={()=>{
            // A text tap never triggers editing; hold for contextual actions.
            if(dmSwipeHandled.current||dmLongPressHandled.current){
              dmSwipeHandled.current=false;dmLongPressHandled.current=false;
            }
          }}
          onLongPress={event=>{
            dmLongPressHandled.current=true;
            if(!message.deleted_at&&isForeground&&
               latestDirectScope167.current===directScope156){
              Keyboard.dismiss();
              // New actions must not inherit a stale modal focus ticket.
              menuFocus269.current=null;
              setMessageAnchor180({x:event.nativeEvent.pageX,y:event.nativeEvent.pageY});
              setMessageScope180(directScope156);
              setMenuTicket284({
                scope:directScope156,generation:instance.current,messageId:message.id,
              });
              setSelectedMessage(message);
            }
          }}
          style={[styles.bubble,mine?styles.mine:styles.theirs,
            bubblePosition134?.joinedBefore&&styles.bubbleFollowing134,
            bubblePosition134?.joinedBefore&&(mine?styles.mineTopJoined134:styles.theirsTopJoined134),
            bubblePosition134?.joinedAfter&&(mine?styles.mineTailHidden134:styles.theirsTailHidden134),
            currentMatch?.id===message.id&&styles.activeMatch,
            focusedInvitationId77===message.id&&styles.activeInvitation77,
            replyHighlight127===message.id&&styles.replyTargetHighlight127]}>
          {!!message.reply_to_id&&<Pressable accessibilityRole="button"
            accessibilityLabel={replyPlan127?'Jump to replied private message':'Original private message unavailable'}
            accessibilityState={{disabled:!replyPlan127}}
            disabled={!replyPlan127}
            onPress={event=>{
              event.stopPropagation();
              const action=directRowActions161.current;
              if(action?.scope===directScope156)action.jumpReply(message.id);
            }}
            style={[styles.replyQuote,mine&&styles.replyQuoteMine]}>
            <Text style={[styles.replyAuthor,mine&&styles.replyLight]}>
              {!messageById.get(message.reply_to_id)?'Unavailable'
                :messageById.get(message.reply_to_id)?.deleted_at?'Deleted message'
                :messageById.get(message.reply_to_id)?.sender_id===userId?'You':peer.display_name}
            </Text>
            <Text numberOfLines={2} style={[styles.replyBody,mine&&styles.replyLight]}>
              {messageById.get(message.reply_to_id)?.deleted_at?'Original message deleted'
               :messageById.get(message.reply_to_id)?.content??'Original message unavailable'}
            </Text>
          </Pressable>}
          <DirectMessageBody148
            content={message.content} mine={mine}
            searchOpen={searchOpen} searchText={searchOpen?searchText:''}
            invitationTitle={invitation72?.title??null}
            invitationWhen={invitation72?.when??null}
            invitationLocation={invitation72?.location??null}/>
          {invitation72&&onFindActivity72&&<Pressable accessibilityRole="button"
            accessibilityLabel="Find invited activity in Explore"
            accessibilityHint="Searches current public activities; does not reserve or join"
            onPress={event=>{
              event.stopPropagation();
              if(invitation72.activityId&&onOpenActivity74)onOpenActivity74(invitation72);
              else onFindActivity72(invitation72.title);
            }} style={[styles.invitationSearch72,mine&&styles.invitationSearchMine72]}>
            <Text style={[styles.invitationSearchText72,mine&&styles.invitationSearchTextMine72]}>
              {invitation72.activityId?'View invited activity ›':'⌕ Find in Explore ›'}
            </Text>
          </Pressable>}
          <DirectMessageTime148
            mine={mine} timeLabel={rowChrome132?.timeLabel??''}
            read={confirmedDirectRead194(message.read_at)} edited={!!message.edited_at}
            deleted={!!message.deleted_at}/>
        </Pressable>
        <DirectReactionBadges150
          message={message} mine={mine} disabled={!!reactionBusyId}
          reactToDirectMessage={stableReactionPress150}/>
        </React.Fragment>;
  },
    [
      messageChrome132,bubblePositions134,userId,peer.display_name,isForeground,
      searchOpen,searchText,messageById,currentMatch?.id,focusedInvitationId77,
      replyHighlight127,reactionBusyId,stableReactionPress150,onFindActivity72,
      onOpenActivity74,directScope156,
    ],
  );
  // All hooks above always execute. Until the current committed auth scope
  // has reset history/edit/reply state, render no private text or actions.
  if(!canShowPrivateView276(renderScope276,directScope156,
    !!token&&!!userId&&!!peerId)){
    return <View style={[styles.root,styles.sessionTransition276]}
      accessibilityLabel="Loading private conversation">
      <ActivityIndicator color="#8F95FF"/>
    </View>;
  }
  return <KeyboardAvoidingView style={styles.root}
    behavior={Platform.OS==='ios'?'padding':undefined} keyboardVerticalOffset={0}>
    <View style={styles.header}>
      <View pointerEvents="none" style={styles.headerRail113}/>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to conversations"
        onPress={onBack} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>
      <View style={styles.chatAvatar121} accessibilityLabel="Conversation avatar">
        <Text style={styles.chatAvatarText121}>{chatAvatarInitials121(peer.display_name)}</Text>
      </View>
      <View style={styles.headerText}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{peer.display_name}</Text>
        <Text style={styles.subtitle}>{privateChatSubtitle85(messages.length,loading)}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Search private messages"
        accessibilityState={{expanded:searchOpen}}
        onPress={()=>{
          setSearchOpen(value=>!value);setSearchText('');setActiveMatchId(null);
          setInvitationListOpen79(false);setInvitationAdvanced84(false);
        }} style={styles.refresh}>
        <Text style={styles.refreshText}>{searchOpen?'×':'⌕'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh private chat"
        onPress={()=>setRefresh(n=>n+1)} style={styles.refresh}>
        <Text style={styles.refreshText}>↻</Text>
      </Pressable>
    </View>
    {searchOpen&&<View style={styles.searchCard}>
      <TextInput accessibilityLabel="Search loaded private messages"
        placeholder="Find a message…" autoCapitalize="none" autoCorrect={false}
        value={searchText} onChangeText={value=>{
          setSearchText(value.slice(0,100));setActiveMatchId(null);
        }} style={styles.searchInput} />
      <View style={styles.searchFooter}>
        <Text style={styles.searchCount}>
          {searchText.trim()?searchMatches.length===0?'No matches':`${activeMatchIndex>=0?activeMatchIndex+1:0} / ${searchMatches.length} matches`
            :'Search only the latest 100 loaded messages'}
        </Text>
        {canClearMessageSearch85(searchText)&&
          <Pressable accessibilityRole="button" accessibilityLabel="Clear private message search"
            onPress={()=>{setSearchText('');setActiveMatchId(null);}}
            style={styles.searchClear85}>
            <Text style={styles.searchClearLabel85}>Clear</Text>
          </Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel="Previous private message match"
          disabled={searchMatches.length===0} onPress={()=>navigateSearch(-1)} style={styles.searchAction}>
          <Text style={styles.searchActionText}>↑</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next private message match"
          disabled={searchMatches.length===0} onPress={()=>navigateSearch(1)} style={styles.searchAction}>
          <Text style={styles.searchActionText}>↓</Text>
        </Pressable>
      </View>
    </View>}
    {!searchOpen&&sharedEventsDeck278.available&&
      <Pressable accessibilityRole="button"
        accessibilityLabel={sharedEventsDeck278.expanded
          ?'Hide shared activity invitations':'Show shared activity invitations'}
        accessibilityHint="Expands shortcuts to activity invitations in this conversation"
        accessibilityState={{expanded:sharedEventsDeck278.expanded}}
        onPress={()=>{
          if(!sharedEventsDeck278.available)return;
          setSharedEventsExpanded278(expanded=>!expanded);
          if(sharedEventsDeck278.expanded){
            setInvitationListOpen79(false);setInvitationAdvanced84(false);
          }
        }}
        style={styles.sharedEventsToggle278}>
        <Text style={styles.sharedEventsLabel278} numberOfLines={1}>
          ✦ Shared events · {sharedEventsDeck278.count}
        </Text>
        <Text style={styles.sharedEventsChevron278}>
          {sharedEventsDeck278.expanded?'Hide ⌃':'Open ⌄'}
        </Text>
      </Pressable>}
    {sharedEventsDeck278.expanded&&<>
    {!searchOpen&&eventShortcut88&&onOpenActivity74&&<View style={styles.eventReturn88}>
      <View style={styles.eventReturnText88}>
        <Text style={styles.eventReturnTitle88} numberOfLines={1}>
          ✦ {eventShortcut88.title}
        </Text>
        <Text style={styles.eventReturnHint88} numberOfLines={1}>
          Shared event · Verify availability in Explore
        </Text>
      </View>
      <Pressable accessibilityRole="button"
        accessibilityLabel={`View shared event: ${eventShortcut88.title}`}
        accessibilityHint="Checks a fresh public event list; does not join or send a message"
        style={styles.eventReturnButton88}
        onPress={()=>{
          const current88=eventChatShortcut88(
            invitationDraft70,listChatInvitations78(messages),messages);
          if(current88?.activityId!==eventShortcut88.activityId)return;
          onOpenActivity74(current88);
        }}>
        <Text style={styles.eventReturnAction88}>View event ›</Text>
      </Pressable>
    </View>}
    {!searchOpen&&canJumpInvitation77&&<Pressable accessibilityRole="button"
      accessibilityLabel="Jump to recent unread activity invitation"
      accessibilityHint="Scrolls to an invitation that was unread when loaded; does not join"
      onPress={jumpToInvitation77} style={styles.jumpInvitation77}>
      <Text style={styles.jumpInvitationTitle77}>✦ Jump to invitation</Text>
      <Text style={styles.jumpInvitationHint77}>Find the event card in this conversation ›</Text>
    </Pressable>}
    {!searchOpen&&invitationCards78.length>1&&<View style={styles.inviteBrowse78}>
      <View style={styles.inviteBrowseLabel78}>
        <Text numberOfLines={1} style={styles.inviteBrowseTitle78}>
          ✦ Invitations · {activeInvitationIndex78>=0?activeInvitationIndex78+1:'–'} / {invitationCards78.length}
        </Text>
        <Text numberOfLines={1} style={styles.inviteBrowseHint78}>
          {activeInvitationIndex78>=0
            ?invitationCards78[activeInvitationIndex78].title:'Browse loaded event cards'}
        </Text>
      </View>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Show invitation list"
        accessibilityState={{expanded:invitationListOpen79}}
        onPress={()=>{
          setInvitationListOpen79(open=>!open);
          setInvitationListPage79(0);
          setInvitationAdvanced84(false);
        }} style={styles.inviteListToggle79}>
        <Text style={styles.inviteListToggleText79}>{invitationListOpen79?'Hide':'List'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Previous activity invitation"
        accessibilityHint="Scroll to the previous invitation in this chat"
        onPress={()=>navigateInvitation78(-1)} style={styles.inviteBrowseButton78}>
        <Text style={styles.inviteBrowseButtonText78}>‹</Text>
      </Pressable>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Next activity invitation"
        accessibilityHint="Scroll to the next invitation in this chat"
        onPress={()=>navigateInvitation78(1)} style={styles.inviteBrowseButton78}>
        <Text style={styles.inviteBrowseButtonText78}>›</Text>
      </Pressable>
    </View>}
    {!searchOpen&&invitationCards78.length>1&&invitationListOpen79&&
      <View style={styles.invitationList79}>
        <View style={styles.invitationListHeader79}>
          <Text style={styles.invitationListHeading79}>
            ✦ Activity invitations · {invitationListSlice79.total} / {invitationCards78.length}
          </Text>
          <Text style={styles.invitationListNote79}>
            Search titles from the latest 100 messages in this chat
          </Text>
        </View>
        <Pressable accessibilityRole="button"
          accessibilityLabel="Show invitation search, filters and sort"
          accessibilityState={{expanded:invitationAdvanced84}}
          onPress={()=>setInvitationAdvanced84(open=>!open)}
          style={styles.invitationAdvancedToggle84}>
          <View style={styles.invitationAdvancedToggleLabel84}>
            <Text style={styles.invitationAdvancedToggleTitle84}>
              {invitationAdvanced84?'Hide filters & sort':'Filters & sort'}
              {invitationSummary84.count>0?` · ${invitationSummary84.count} active`:''}
            </Text>
            <Text numberOfLines={1} style={styles.invitationAdvancedToggleSummary84}>
              {invitationSummary84.summary}
            </Text>
          </View>
          <Text style={styles.invitationAdvancedChevron84}>{invitationAdvanced84?'⌃':'⌄'}</Text>
        </Pressable>
        {invitationAdvanced84&&<ScrollView nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={styles.invitationAdvancedScroll84}
          contentContainerStyle={styles.invitationAdvancedContent84}>
        <TextInput accessibilityLabel="Search activity invitations by title"
          placeholder="Find an activity…" autoCapitalize="none" autoCorrect={false}
          maxLength={80} value={invitationSearch80}
          onChangeText={value=>{
            setInvitationSearch80(value.slice(0,80));
            setInvitationListPage79(0);
          }} style={styles.invitationSearchInput80}/>
        <View style={styles.invitationFilters80}>
          {(['all','received','sent'] as const).map(mode=>
            <Pressable key={mode} accessibilityRole="button"
              accessibilityLabel={`Filter invitations: ${mode}`}
              accessibilityState={{selected:invitationDirection80===mode}}
              onPress={()=>{
                setInvitationDirection80(mode);
                setInvitationListPage79(0);
              }} style={[styles.invitationFilterChip80,
                invitationDirection80===mode&&styles.invitationFilterActive80]}>
              <Text style={[styles.invitationFilterLabel80,
                invitationDirection80===mode&&styles.invitationFilterLabelActive80]}>
                {mode==='all'?'All':mode==='received'?'Received':'Sent'}
              </Text>
            </Pressable>
          )}
        </View>
        <View style={styles.invitationSort82}>
          {(['recent','event-soonest'] as const).map(mode=>
            <Pressable key={mode} accessibilityRole="button"
              accessibilityLabel={mode==='recent'
                ?'Sort invitations by message recency':'Sort invitations by event date'}
              accessibilityState={{selected:invitationSort82===mode}}
              onPress={()=>{
                setInvitationSort82(mode);
                setInvitationListPage79(0);
              }} style={[styles.invitationSortButton82,
                invitationSort82===mode&&styles.invitationSortSelected82]}>
              <Text style={styles.invitationSortLabel82}>
                {mode==='recent'?'Recent messages':'Event date ↑'}
              </Text>
            </Pressable>
          )}
        </View>
        <Pressable accessibilityRole="button"
          accessibilityLabel="Show upcoming invitation dates only"
          accessibilityState={{selected:invitationWindow82==='upcoming'}}
          onPress={()=>{
            setInvitationWindow82(old=>old==='all'?'upcoming':'all');
            setInvitationListPage79(0);
          }} style={[styles.invitationUpcoming82,
            invitationWindow82==='upcoming'&&styles.invitationUpcomingSelected82]}>
          <Text style={styles.invitationUpcomingText82}>
            {invitationWindow82==='upcoming'?'✓ Upcoming dates only':'○ All invitation dates'}
          </Text>
        </Pressable>
        <Text style={styles.invitationDateNote82}>
          Dates come from shared invitation text (local time); verify the event in Explore.
        </Text>
        </ScrollView>}
        <View style={styles.invitationGroupsWrap83}>
          <Text style={styles.invitationGroupCaption83}>
            Browse by event date · week starts Monday
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled" style={styles.invitationGroupScroll83}>
            {invitationGroups83.counts.map(group=>
              <Pressable key={group.id} accessibilityRole="button"
                accessibilityLabel={`Show ${group.label} invitations, ${group.count}`}
                accessibilityState={{selected:invitationGroup83===group.id}}
                onPress={()=>{
                  setInvitationGroup83(group.id);
                  setInvitationListPage79(0);
                }} style={[styles.invitationGroupChip83,
                  invitationGroup83===group.id&&styles.invitationGroupChipActive83]}>
                <Text style={[styles.invitationGroupText83,
                  invitationGroup83===group.id&&styles.invitationGroupTextActive83]}>
                  {group.label} · {group.count}
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
        {invitationGroups83.rows.length===0&&
          <View style={styles.invitationEmpty80}>
            <Text style={styles.invitationEmptyText80}>No invitations match these filters.</Text>
            <Text style={styles.invitationEmptyHint85}>
              {invitationEmptyHint85(invitationGroup83,invitationGroups83.counts[0]?.count??0)}
            </Text>
            {invitationGroup83!=='all'&&
              <Pressable accessibilityRole="button" accessibilityLabel="Show all invitation date groups"
                onPress={()=>{setInvitationGroup83('all');setInvitationListPage79(0);}}
                style={styles.invitationAllGroups85}>
                <Text style={styles.invitationAllGroupsText85}>Show all dates</Text>
              </Pressable>}
            <Pressable accessibilityRole="button" accessibilityLabel="Clear invitation filters"
              style={styles.invitationClear80} onPress={()=>{
                setInvitationSearch80('');
                setInvitationDirection80('all');
                setInvitationSort82('recent');
                setInvitationWindow82('all');
                setInvitationGroup83('all');
                setInvitationListPage79(0);
              }}>
              <Text style={styles.invitationClearText80}>Clear filters</Text>
            </Pressable>
          </View>}
        <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled"
          style={[styles.invitationListScroll81,styles.invitationListScrollCompact84,
            invitationAdvanced84&&styles.invitationListScrollAdvanced84]}>
        {invitationListSlice79.rows.map(item=>{
          const mine=messageById.get(item.id)?.sender_id===userId;
          const selected=focusedInvitationId77===item.id;
          const details81=invitationCardDetails81(item,messageById.get(item.id));
          const action81=invitationQuickAction81(details81,!!onOpenActivity74,!!onFindActivity72);
          return <View key={item.id}
            style={[styles.invitationListRow79,selected&&styles.invitationListSelected79]}>
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Jump to invitation: ${item.title}`}
              accessibilityState={{selected}}
              onPress={()=>{
                focusInvitation79(item);
                setInvitationListOpen79(false);
              }} style={styles.invitationMessageButton81}>
              <View style={styles.invitationListRowText79}>
                <Text numberOfLines={1} style={styles.invitationListRowTitle79}>
                  {item.title}
                </Text>
                <Text numberOfLines={1} style={styles.invitationListRowMeta79}>
                  {mine?'You sent':'Received'} · {displayEventTime(item.sentAt)}
                </Text>
                {details81&&<View style={styles.invitationInfo81}>
                  <Text numberOfLines={1} style={styles.invitationInfoText81}>
                    📅 {details81.when}
                  </Text>
                  <Text numberOfLines={1} style={styles.invitationInfoText81}>
                    📍 {details81.location}
                  </Text>
                  <Text style={styles.invitationStatusHint82}>
                    {invitationTimeHint82(details81.when,now82)} · verify in Explore
                  </Text>
                </View>}
              </View>
              <Text style={styles.invitationListArrow79}>{selected?'✓':'›'}</Text>
            </Pressable>
            {action81&&<Pressable accessibilityRole="button"
              accessibilityLabel={action81==='view'
                ?`View invited event: ${item.title}`:`Find invited event: ${item.title}`}
              accessibilityHint="Checks public Explore; does not reserve or join"
              onPress={()=>{
                // Revalidate against the freshest loaded message at tap time.
                const current=invitationCardDetails81(item,messageById.get(item.id));
                const nextAction=invitationQuickAction81(current,!!onOpenActivity74,!!onFindActivity72);
                if(nextAction==='view'&&current&&onOpenActivity74)onOpenActivity74(current);
                else if(nextAction==='find'&&current&&onFindActivity72)
                  onFindActivity72(current.title);
              }} style={styles.invitationEventButton81}>
              <Text style={styles.invitationEventButtonText81}>
                {action81==='view'?'View event in Explore ›':'Find in Explore ›'}
              </Text>
            </Pressable>}
          </View>;
        })}
        </ScrollView>
        {invitationListSlice79.pages>1&&<View style={styles.invitationListPagination79}>
          <Pressable accessibilityRole="button" accessibilityLabel="Newer invitation list page"
            disabled={invitationListSlice79.page===0}
            onPress={()=>setInvitationListPage79(page=>Math.max(0,page-1))}
            style={styles.invitationListPageButton79}>
            <Text style={styles.invitationListPageText79}>‹ Newer</Text>
          </Pressable>
          <Text style={styles.invitationListPageCount79}>
            {invitationListSlice79.page+1} / {invitationListSlice79.pages}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Older invitation list page"
            disabled={invitationListSlice79.page>=invitationListSlice79.pages-1}
            onPress={()=>setInvitationListPage79(page=>Math.min(invitationListSlice79.pages-1,page+1))}
            style={styles.invitationListPageButton79}>
            <Text style={styles.invitationListPageText79}>Older ›</Text>
          </Pressable>
        </View>}
      </View>}
    </>}
    {!!error&&<Text style={styles.error}>{error}</Text>}
    {!!scopedFailedNotice275&&!scopedPending275.some(row=>row.delivery==='failed')&&<View style={styles.failedSendNotice130}>
      <Text style={styles.failedSendHint130}>
        An earlier message was not confirmed. Your newer draft is safe.
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Copy earlier unsent private message"
        style={styles.failedSendCopy130}
        onPress={()=>{
          if(!isForeground||!canActOnFailedNotice274(
            directScope156,latestDirectScope167.current,
            committedFailedOutbox274.current.scope,
            failedPending130,committedFailedOutbox274.current.notice))return;
          if(typeof failedPending130!=='string')return;
          void Clipboard.setStringAsync(failedPending130);
        }}>
        <Text style={styles.failedSendCopyText130}>Copy unsent text</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss earlier unsent private message"
        style={styles.failedSendDismiss130} onPress={()=>{
          if(!isForeground||!canActOnFailedNotice274(
            directScope156,latestDirectScope167.current,
            committedFailedOutbox274.current.scope,
            failedPending130,committedFailedOutbox274.current.notice))return;
          setFailedPending130(null);
        }}>
        <Text style={styles.failedSendDismissText130}>✕</Text>
      </Pressable>
    </View>}
    {loading&&messages.length===0&&<ActivityIndicator size="small"/>}
    {!searchOpen&&loadedDirectDays141.length>1&&<View style={styles.dayBrowseBar141}>
      <Pressable accessibilityRole="button" accessibilityLabel="Browse loaded private message days"
        accessibilityHint="Choose a date from already loaded private messages, without fetching history"
        accessibilityState={{expanded:dayBrowseOpen141}}
        style={styles.dayBrowseToggle141}
        onPress={()=>setDayBrowseOpen141(open=>!open)}>
        <Text style={styles.dayBrowseToggleText141}>
          📅 Browse days · {loadedDirectDays141.length} {dayBrowseOpen141?'⌃':'⌄'}
        </Text>
      </Pressable>
      {dayBrowseOpen141&&<View style={styles.dayBrowsePanel141}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel="Loaded private message day choices"
          contentContainerStyle={styles.dayBrowseChips141}>
          {directDayPage141.items.map(day=><Pressable key={day.id}
            accessibilityRole="button" accessibilityLabel={`Jump to private messages on ${day.label}`}
            style={styles.dayBrowseChip141} onPress={()=>jumpToPrivateDay141(day.id)}>
            <Text style={styles.dayBrowseChipText141}>{day.label}</Text>
          </Pressable>)}
        </ScrollView>
        <View style={styles.dayBrowsePages141}>
          <Pressable accessibilityRole="button" accessibilityLabel="Earlier loaded private days"
            accessibilityState={{disabled:!directDayPage141.canOlder}}
            disabled={!directDayPage141.canOlder}
            onPress={()=>setDayPage141(directDayPage141.page+1)}
            style={[styles.dayBrowsePageButton141,!directDayPage141.canOlder&&styles.dayBrowseDisabled141]}>
            <Text style={styles.dayBrowsePageText141}>‹ Older</Text>
          </Pressable>
          <Text style={styles.dayBrowsePageCount141}>
            {directDayPage141.page+1} / {directDayPage141.pages}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Newer loaded private days"
            accessibilityState={{disabled:!directDayPage141.canNewer}}
            disabled={!directDayPage141.canNewer}
            onPress={()=>setDayPage141(directDayPage141.page-1)}
            style={[styles.dayBrowsePageButton141,!directDayPage141.canNewer&&styles.dayBrowseDisabled141]}>
            <Text style={styles.dayBrowsePageText141}>Newer ›</Text>
          </Pressable>
        </View>
      </View>}
    </View>}
    {!!canReturnReply127&&<View style={styles.replyReturnBar127}>
      <Text style={styles.replyReturnHint127} numberOfLines={1}>↳ Original message</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to replied private message"
        onPress={returnFromPrivateReply127} style={styles.replyReturnButton127}>
        <Text style={styles.replyReturnButtonText127}>↩ Back to reply</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss private reply navigation"
        onPress={()=>setReplyJourney127(null)} style={styles.replyReturnDismiss127}>
        <Text style={styles.replyReturnDismissText127}>×</Text>
      </Pressable>
    </View>}
    <FlatList<DirectMessage> ref={scroll} style={styles.list}
      contentContainerStyle={styles.listContent}
      data={messages} keyExtractor={message=>message.id}
      initialNumToRender={16} maxToRenderPerBatch={12} windowSize={7}
      removeClippedSubviews={Platform.OS==='android'}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={()=>{
        // A manual scroll takes precedence over any queued jump retry.
        pendingVirtualJump156.current=null;
        if(virtualJumpTimer156.current)clearTimeout(virtualJumpTimer156.current);
        virtualJumpTimer156.current=null;
      }}
      onScrollToIndexFailed={info=>{
        const committed=committedHistory159.current;
        if(!isForeground||latestDirectScope167.current!==directScope156||
           committed.scope!==directScope156||followLatest.current)return;
        const retry=directJumpRetry156(
          pendingVirtualJump156.current,committed.scope,committed.rows);
        if(!retry)return;
        // A late native failure from a cancelled or superseded jump must not
        // move the viewport. Never convert an invalid measurement to offset 0.
        const offset279=privateFailedScrollOffset279(
          info.index,info.averageItemLength,retry.index,committed.rows.length);
        if(offset279===null)return;
        pendingVirtualJump156.current=retry.next;
        scroll.current?.scrollToOffset({offset:offset279,animated:false});
        if(virtualJumpTimer156.current)clearTimeout(virtualJumpTimer156.current);
        const expected=retry.next;
        virtualJumpTimer156.current=setTimeout(()=>{
          const committedNow=committedHistory159.current;
          const fresh=privateVirtualReplayIndex159(
            expected,pendingVirtualJump156.current,
            committedNow.scope,committedNow.rows,followLatest.current);
          if(fresh!==null&&isForeground&&latestDirectScope167.current===directScope156)
            scroll.current?.scrollToIndex({
              index:fresh,animated:true,viewPosition:expected.viewPosition,
            });
        },120);
      }}
      keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} scrollEventThrottle={80}
      onScroll={event=>{
        const {contentOffset,layoutMeasurement,contentSize}=event.nativeEvent;
        const bottom=directNearLatest132(
          contentOffset.y,layoutMeasurement.height,contentSize.height);
        // Avoid forcing an expensive entire-chat render for every scroll frame.
        if(followLatest.current!==bottom){
          followLatest.current=bottom;setAtBottom(bottom);
          if(bottom)setNewIncoming137(0);
        }
      }}
      onContentSizeChange={(_width,height)=>{
        // v146: ignore duplicate native size events, including keyboard jitter.
        if(contentHeightChanged138(lastPrivateHeight146.current,height)){
          lastPrivateHeight146.current=height;
          if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd({animated:false});
        }
      }}
      // v135: the iPhone keyboard changes viewport height without necessarily
      // changing content size. Preserve intentional reading/search position.
      onLayout={event=>{
        const height=event.nativeEvent.layout.height;
        const update152=privateViewportUpdate152(
          lastPrivateViewport152.current,height,searchOpen,followLatest.current);
        // Record even while reading old history, so closing search or typing
        // cannot replay a no-op reanchor for the same viewport dimensions.
        if(update152.record)lastPrivateViewport152.current=height;
        if(update152.reanchor)scroll.current?.scrollToEnd({animated:false});
      }}
      ListEmptyComponent={messages.length===0&&!loading&&scopedPending275.length===0?<View style={styles.emptyChat85}>
        <Text accessibilityRole="header" style={styles.emptyChatTitle85}>No messages yet</Text>
        <Text style={styles.empty}>
          Say hello! Only you and your friend can read this conversation.
        </Text>
        <Text style={styles.emptyChatHint85}>Write a message below to get started.</Text>
      </View>:undefined}
      renderItem={renderDirectMessage161}
      ListFooterComponent={<>
        {/* Optimistic bubbles cannot be selected, searched, reacted to or forwarded. */}
        {optimisticVisible131.map(message=>{
        const pending=scopedPending275.find(row=>row.id===message.id);
        if(!pending)return null;
        return <React.Fragment key={pending.id}>
          <View style={[styles.bubble,styles.mine,styles.optimisticBubble131]}
            accessibilityLabel={pending.delivery==='sending'?'Private message sending':
              pending.delivery==='sent'?'Private message sent':'Private message not confirmed'}>
            {!!pending.reply_to_id&&messageById.has(pending.reply_to_id)&&
              <Text style={styles.pendingReply131} numberOfLines={1}>
                ↩ Reply to {messageById.get(pending.reply_to_id)?.sender_id===userId?'you':peer.display_name}
              </Text>}
            <Text style={styles.myText}>{pending.content}</Text>
            <Text style={styles.myTime}>
              {pending.delivery==='sending'?'◷ Sending…':
                pending.delivery==='failed'?'! Not confirmed':'✓ Sent'}
            </Text>
          </View>
          {pending.delivery==='failed'&&<View style={styles.failedBubbleActions131}>
            <Text style={styles.failedBubbleText131}>
              Not confirmed. Check the conversation before resending.
            </Text>
            {(()=>{
              const original272=pending.reply_to_id==null?null:
                messageById.get(pending.reply_to_id);
              const originalReady272=pending.reply_to_id==null||
                !!(original272&&!original272.deleted_at);
              const canRestore272=canRestoreFailedDraft272({
                draft,draftReady:draftReady70,draftError:!!draftLoadError70,
                editing:!!editingMessage,sending:sending||mutating,
                foreground:isForeground,writable:true,
                scopeCurrent:latestDirectScope167.current===directScope156,
                sourceAvailable:originalReady272,replyComposerFree:!replyTo,
              });
              return <Pressable accessibilityRole="button"
                accessibilityLabel="Restore failed private draft"
                accessibilityHint={!originalReady272
                  ?'Original Reply unavailable. Copy the failed text instead.'
                  :editingMessage
                    ?'Finish or cancel Edit before restoring an unsent draft.'
                    :replyTo
                      ?'Cancel your current Reply before restoring an unsent draft.'
                      :'Restores the text for review without sending'}
                accessibilityState={{disabled:!canRestore272}}
                disabled={!canRestore272}
                onPress={()=>{
                  // Ignore callbacks for a no-longer-committed failed bubble.
                  if(!isForeground||!canActOnFailedRow274({
                    scope:directScope156,id:pending.id,content:pending.content,
                  },latestDirectScope167.current,
                    committedFailedOutbox274.current.scope,
                    committedFailedOutbox274.current.rows))return;
                  // A stale row, an edited draft, or an unavailable Reply must
                  // never destroy current text or silently convert Reply to plain.
                  const currentOriginal272=pending.reply_to_id==null?null:
                    messageById.get(pending.reply_to_id);
                  const stillAvailable272=pending.reply_to_id==null||
                    !!(currentOriginal272&&!currentOriginal272.deleted_at);
                  if(!canRestoreFailedDraft272({
                    draft:latestDraft130.current,draftReady:draftReady70,
                    draftError:!!draftLoadError70,editing:!!editingMessage,
                    sending:sending||mutating,foreground:isForeground,writable:true,
                    scopeCurrent:latestDirectScope167.current===directScope156,
                    sourceAvailable:stillAvailable272,replyComposerFree:!replyTo,
                  }))return;
                  changePrivateDraft130(pending.content);
                  if(currentOriginal272)setReplyTo(currentOriginal272);
                  setPendingDirect131(rows=>rows.filter(row=>row.id!==pending.id));
                  setFailedPending130(null);
                }}
                style={[styles.failedBubbleButton131,!canRestore272&&styles.disabled]}>
                <Text style={styles.failedBubbleButtonText131}>Restore</Text>
              </Pressable>;
            })()}
            <Pressable accessibilityRole="button" accessibilityLabel="Copy failed private message"
              onPress={()=>{
                if(!isForeground||!canActOnFailedRow274({
                  scope:directScope156,id:pending.id,content:pending.content,
                },latestDirectScope167.current,
                  committedFailedOutbox274.current.scope,
                  committedFailedOutbox274.current.rows))return;
                void Clipboard.setStringAsync(pending.content);
              }}
              style={styles.failedBubbleButton131}>
              <Text style={styles.failedBubbleButtonText131}>Copy</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss failed private message"
              onPress={()=>{
                if(!isForeground||!canActOnFailedRow274({
                  scope:directScope156,id:pending.id,content:pending.content,
                },latestDirectScope167.current,
                  committedFailedOutbox274.current.scope,
                  committedFailedOutbox274.current.rows))return;
                setPendingDirect131(rows=>rows.filter(row=>row.id!==pending.id));
              }}
              style={styles.failedBubbleButton131}>
              <Text style={styles.failedBubbleButtonText131}>✕</Text>
            </Pressable>
          </View>}
        </React.Fragment>;
        })}
      </>}
    />
    <MessageActionPopover180 visible={!!selectedMessage&&!selectedMessage.deleted_at&&messageScope180===directScope156}
      anchor={messageAnchor180}
      accessibilityLabel="Private message context menu"
      onClose={()=>{setSelectedMessage(null);setMessageAnchor180(null);}}
      onDismiss={()=>{
        const pending=menuFocus269.current;
        menuFocus269.current=null;
        if(!isForeground||latestDirectScope167.current!==directScope156)return;
        const target=chatMenuFocusTarget269(pending,directScope156,0,
          isForeground,editingMessage?.id,replyTo?.id,true);
        if(target==='edit')editComposerRef181.current?.focus();
        else if(target==='reply')replyComposerRef183.current?.focus();
      }}>
      {!!selectedMessage&&!selectedMessage.deleted_at&&messageScope180===directScope156&&<>
        <Text style={styles.actionPreview129} numberOfLines={2}>
          {pinnedMessagePreview121(selectedMessage)}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel="Private message reaction choices"
          accessibilityHint="Swipe horizontally to see all six reactions"
          style={styles.reactionStrip140} contentContainerStyle={styles.reactionChoices}>
          {REACTION_EMOJIS.map(emoji=>{
            const option139=reactionChoice139(selectedMessage.reactions,emoji,'private');
            return <Pressable key={emoji}
              accessibilityRole="button" accessibilityLabel={option139.label}
              accessibilityState={{selected:option139.selected,disabled:!!reactionBusyId}}
              onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}
              disabled={!!reactionBusyId}
              style={[styles.reactionChoice,
                option139.selected&&styles.selectedReaction129,
                option139.selected&&styles.reactionPicked139]}>
              <Text style={styles.reactionChoiceText}>{emoji}</Text>
              {option139.count>0&&<Text style={styles.reactionMeta139}>
                {option139.selected?'✓ ':''}{option139.count>99?'99+':option139.count}
              </Text>}
            </Pressable>;
          })}
        </ScrollView>
        <View style={styles.actionQuickGrid129}>
          {!editingMessage&&<Pressable accessibilityRole="button" accessibilityLabel="Reply to private message"
            onPress={()=>beginDirectReply(selectedMessage,true)}
            style={[styles.actionButton,styles.actionQuick129]}>
            <Text style={styles.actionLabel}>↩ Reply</Text>
          </Pressable>}
          {copyableMessage(selectedMessage)&&<Pressable accessibilityRole="button"
            accessibilityLabel="Copy private message" onPress={()=>void copyDirectMessage(selectedMessage)}
            style={[styles.actionButton,styles.actionQuick129]}>
            <Text style={styles.actionLabel}>⧉ Copy</Text>
          </Pressable>}
          {forwardableMessage(selectedMessage)&&onForwardText&&<Pressable accessibilityRole="button"
            accessibilityLabel="Forward private message"
            onPress={()=>forwardDirectMessage284(selectedMessage)}
            style={[styles.actionButton,styles.actionQuick129]}>
            <Text style={styles.actionLabel}>↗ Forward</Text>
          </Pressable>}
          {selectedMessage.sender_id===userId&&Number.isFinite(Date.parse(selectedMessage.sent_at))&&
            Date.now()-Date.parse(selectedMessage.sent_at)<=48*60*60*1000&&
            <Pressable accessibilityRole="button" accessibilityLabel="Edit own private message"
              onPress={()=>beginDirectEdit(selectedMessage)}
              style={[styles.actionButton,styles.actionQuick129]}>
              <Text style={styles.actionLabel}>✎ Edit</Text>
            </Pressable>}
        </View>
        {(copyableMessage(selectedMessage)||selectedMessage.sender_id===userId)&&
          <View style={styles.actionExtras129}>
          {copyableMessage(selectedMessage)&&<Pressable accessibilityRole="button"
            accessibilityLabel="Save private message" disabled={savingMessageId===selectedMessage.id}
            onPress={()=>void saveDirectText(selectedMessage)}
            style={[styles.actionButton,styles.actionExtra129]}>
            <Text style={styles.actionLabel}>
              {savingMessageId===selectedMessage.id?'Saving…':'☆ Save message'}
            </Text>
          </Pressable>}
          {selectedMessage.sender_id===userId&&<Pressable accessibilityRole="button"
            accessibilityLabel="Delete own private message"
            onPress={()=>deleteOwnMessage(selectedMessage)}
            style={[styles.actionButton,styles.actionExtra129]}>
            <Text style={styles.actionDanger129}>Delete for everyone</Text>
          </Pressable>}
        </View>}
      </>}
    </MessageActionPopover180>
    {!searchOpen&&!atBottom&&messages.length>0&&
      <Pressable accessibilityRole="button" accessibilityLabel="Jump to latest private message"
        accessibilityHint={newIncoming137>0
          ?`${newIncomingLabel137(newIncoming137)} new incoming messages`
          :'Scroll to the newest private message'}
        style={styles.latestButton} onPress={()=>{
          cancelPendingVirtualJump159();
          followLatest.current=true;setAtBottom(true);setNewIncoming137(0);
          scroll.current?.scrollToEnd({animated:true});
        }}>
        <Text style={styles.latestLabel} accessibilityLiveRegion="polite">
          ↓ Latest{newIncoming137>0?` · ${newIncomingLabel137(newIncoming137)} new`:''}
        </Text>
      </Pressable>}
    {showInvite70&&!!invitationDraft70&&<View style={styles.invitePanel70}>
      <View style={styles.inviteHeader70}>
        <Text style={styles.inviteTitle70}>Activity invitation · preview only</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss activity invitation"
          onPress={()=>setShowInvite70(false)} style={styles.inviteDismiss70}>
          <Text style={styles.inviteDismissText70}>✕</Text>
        </Pressable>
      </View>
      {previewInvite73
        ? <View style={styles.invitationCard73}>
            <Text style={styles.invitationEyebrow73}>✦ ACTIVITY INVITATION</Text>
            <Text style={styles.invitationTitle73}>{previewInvite73.title}</Text>
            <View style={styles.invitationDetails73}>
              <Text style={styles.invitationDetail73}>📅 {previewInvite73.when}</Text>
              <Text style={styles.invitationDetail73}>📍 {previewInvite73.location}</Text>
            </View>
          </View>
        : <Text style={styles.invitePreview70} numberOfLines={5}>{invitationDraft70}</Text>}
      <Text style={styles.inviteHint70}>
        Nothing has been sent. Your existing private draft is never replaced automatically.
      </Text>
      <View style={styles.inviteActions70}>
        <Pressable accessibilityRole="button" accessibilityLabel="Copy activity invitation"
          onPress={()=>void Clipboard.setStringAsync(invitationDraft70)}
          style={styles.inviteSecondary70}>
          <Text style={styles.inviteSecondaryText70}>Copy invitation</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Insert activity invitation into empty draft"
          disabled={!draftReady70||!!draft.trim()||sending||invitationDraft70.length>2000}
          onPress={()=>{
            if(!draftReady70||draft.trim()||sending||invitationDraft70.length>2000)return;
            changePrivateDraft130(invitationDraft70);
            setShowInvite70(false);
          }}
          style={[styles.invitePrimary70,
            (!draftReady70||!!draft.trim()||sending)&&styles.disabled]}>
          <Text style={styles.invitePrimaryText70}>
            {draftLoadError70?'Draft unavailable':!draftReady70?'Loading draft…':draft.trim()?'Draft already exists':'Insert invitation'}
          </Text>
        </Pressable>
      </View>
    </View>}
    {!!editingMessage&&<View style={styles.replyComposer}>
      <View style={styles.replyComposerText}>
        <Text style={styles.replyComposerTitle}>✎ Edit message</Text>
        <Text numberOfLines={1} style={styles.replyComposerBody}>{editingMessage.content}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel private message edit"
        onPress={()=>{
          if(!isForeground||latestDirectScope167.current!==directScope156)return;
          editIntentRevision270.current+=1;
          cancelEditFocus268.current={
            scope:directScope156,revision:0,
            wasFocused:editComposerRef181.current?.isFocused()===true,
          };
          setEditingMessage(null);setEditingText('');
        }} style={styles.replyCancel}>
        <Text style={styles.replyCancelText}>×</Text>
      </Pressable>
    </View>}
    {!editingMessage&&!!replyTo&&<View style={styles.replyComposer}>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Jump to original private reply message"
        accessibilityHint="Shows the original loaded message without sending your reply"
        accessibilityState={{disabled:!replyPreviewTarget163}}
        disabled={!replyPreviewTarget163}
        onPress={()=>{
          // A peer or login switch must not replay a quote from the old thread.
          if(!replyPreviewTarget163||
             committedHistory159.current.scope!==directScope156||
             directVisibleIndex156(messages,replyPreviewTarget163)<0)return;
          setReplyHighlight127(replyPreviewTarget163);
          scrollToPrivateReply127(replyPreviewTarget163);
        }}
        style={[styles.replyComposerText,
          !replyPreviewTarget163&&styles.replyComposerUnavailable163]}>
        <Text style={styles.replyComposerTitle}>
          Reply to {replyTo.sender_id===userId?'yourself':peer.display_name}
          {replyPreviewTarget163?' · View original ›':''}
        </Text>
        <Text numberOfLines={2} style={styles.replyComposerBody}>
          {!replyPreviewTarget163?'Original message unavailable · Cancel Reply to send':
            messageById.get(replyTo.id)?.content??'Original message unavailable'}
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel private reply"
        onPress={()=>setReplyTo(null)} style={styles.replyCancel}>
        <Text style={styles.replyCancelText}>×</Text>
      </Pressable>
    </View>}
    {!editingMessage&&!draftReady70&&<View style={styles.draftStatus250}>
      <Text accessibilityLiveRegion="polite" style={styles.draftStatusText250}>
        {draftLoadError70?'Saved draft unavailable. Nothing has been overwritten.':'Loading saved draft…'}
      </Text>
      {draftLoadError70&&<Pressable accessibilityRole="button"
        accessibilityLabel="Retry loading saved private draft"
        style={styles.draftRetry250} onPress={retryDraft250}>
        <Text style={styles.draftRetryText250}>Retry</Text>
      </Pressable>}
    </View>}
    <View style={styles.composer}>
      {editingMessage
        ? <TextInput ref={editComposerRef181} style={[styles.input,inputFocused135&&styles.inputFocused135]}
            value={editingText} onChangeText={value=>{
              editTypingEpoch288.current+=1;setEditingText(value);
            }}
            onFocus={()=>handleDirectComposerFocus280(false)} onBlur={()=>setInputFocused135(false)}
            multiline autoFocus editable={!mutating} maxLength={CHAT_TEXT_LIMIT130}
            accessibilityLabel="Edit private message text"
            placeholder="Edit message" placeholderTextColor="#8E909C"
            textAlignVertical="center" submitBehavior="newline"/>
        : <TextInput ref={replyComposerRef183}
          style={[styles.input,inputFocused135&&styles.inputFocused135]}
        value={composerValue131} onChangeText={changePrivateDraft130}
        editable={draftReady70&&!draftLoadError70}
        onFocus={()=>handleDirectComposerFocus280(true)}
        onBlur={()=>setInputFocused135(false)}
        accessibilityLabel="Private message"
        placeholder={draftLoadError70?'Saved draft unavailable':!draftReady70?'Loading saved draft…':'Message'}
        placeholderTextColor="#8E909C"
        multiline maxLength={CHAT_TEXT_LIMIT130} returnKeyType="default"
        textAlignVertical="center" submitBehavior="newline"/>}
      {editingMessage
        ? <Pressable accessibilityRole="button" accessibilityLabel="Save private message edit"
            disabled={mutating||!editingText.trim()||
              editingText.trim().length>CHAT_TEXT_LIMIT130}
            onPress={()=>void editOwnMessage()}
            style={[styles.send,(mutating||!editingText.trim()||
              editingText.trim().length>CHAT_TEXT_LIMIT130)&&styles.disabled]}>
            <Text style={styles.sendText}>{mutating?'…':'✓'}</Text>
          </Pressable>
        : <Pressable style={[styles.send,(!draftReady70||draftLoadError70||!draft.trim()||sending||
          draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165)&&styles.disabled]}
        accessibilityRole="button" accessibilityLabel="Send private message"
        accessibilityHint={replyUnavailable165
          ?'Cancel Reply to unavailable original before sending':undefined}
        disabled={!draftReady70||draftLoadError70||!draft.trim()||sending||
          draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}
        onPress={()=>void send()}>
        <Text style={styles.sendText}>{sending?'…':'➤'}</Text>
      </Pressable>}
    </View>
    {!!composerLimitHint130(editingMessage?editingText:draft)&&
      <Text accessibilityLiveRegion="polite" style={styles.composerLimitHint130}>
        {composerLimitHint130(editingMessage?editingText:draft)}
      </Text>}
  </KeyboardAvoidingView>;
}

const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:'#121315'},
  sessionTransition276:{justifyContent:'center',alignItems:'center'},
  draftStatus250:{flexDirection:'row',alignItems:'center',gap:8,
    paddingHorizontal:12,paddingVertical:6,backgroundColor:'#17181C'},
  draftStatusText250:{color:'#C5C5D5',fontSize:12,flex:1},
  draftRetry250:{minHeight:36,paddingHorizontal:14,justifyContent:'center',
    backgroundColor:'#34385B',borderRadius:10},
  draftRetryText250:{color:'#F1F1FF',fontWeight:'700',fontSize:12},
  dayBrowseBar141:{paddingHorizontal:12,paddingVertical:4,
    backgroundColor:AM108.surface,borderBottomWidth:1,borderColor:AM108.border,gap:5},
  dayBrowseToggle141:{minHeight:44,alignSelf:'flex-start',justifyContent:'center',
    paddingHorizontal:11,borderRadius:12,backgroundColor:AM108.primarySoft},
  dayBrowseToggleText141:{fontSize:12,fontWeight:'800',color:AM108.primaryDark},
  dayBrowsePanel141:{gap:6,paddingBottom:4},
  dayBrowseChips141:{flexDirection:'row',gap:6,paddingRight:12},
  dayBrowseChip141:{minHeight:44,paddingHorizontal:12,borderRadius:12,
    justifyContent:'center',borderWidth:1,borderColor:AM108.border,backgroundColor:AM108.canvas},
  dayBrowseChipText141:{fontSize:12,fontWeight:'800',color:AM108.primaryDark},
  dayBrowsePages141:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  dayBrowsePageButton141:{minHeight:44,minWidth:80,justifyContent:'center',
    alignItems:'center',borderRadius:11,backgroundColor:AM108.primarySoft},
  dayBrowsePageText141:{fontSize:12,fontWeight:'800',color:AM108.primaryDark},
  dayBrowsePageCount141:{fontSize:11,color:AM108.muted,fontWeight:'800'},
  dayBrowseDisabled141:{opacity:0.4},
  sharedEventsToggle278:{minHeight:44,marginHorizontal:12,marginTop:7,
    marginBottom:4,paddingHorizontal:13,paddingVertical:7,
    flexDirection:'row',alignItems:'center',gap:8,borderRadius:14,
    borderWidth:1,borderColor:'#383B50',backgroundColor:'#23252F'},
  sharedEventsLabel278:{flex:1,minWidth:0,fontSize:12,fontWeight:'800',
    color:'#E8E7FF'},
  sharedEventsChevron278:{fontSize:12,fontWeight:'800',color:'#AEB0FD'},
  eventReturn88:{marginHorizontal:12,marginTop:7,marginBottom:3,
    paddingVertical:10,paddingHorizontal:11,borderRadius:16,
    borderWidth:1,borderColor:'#CEDBFF',backgroundColor:AM108.primarySoft,
    flexDirection:'row',gap:8,alignItems:'center'},
  eventReturnText88:{flex:1,minWidth:0,gap:3},
  eventReturnTitle88:{color:'#204b77',fontSize:12,fontWeight:'800'},
  eventReturnHint88:{color:'#637d99',fontSize:10},
  eventReturnButton88:{minHeight:44,minWidth:94,paddingHorizontal:8,
    borderRadius:9,alignItems:'center',justifyContent:'center',
    backgroundColor:'#dfedff'},
  eventReturnAction88:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  messageActions:{paddingHorizontal:10,paddingTop:8,paddingBottom:8,backgroundColor:'#29282F',gap:6},
  actionHeader129:{flexDirection:'row',alignItems:'center',gap:8},
  actionHeading129:{flex:1,minWidth:0,gap:3},
  actionPreview129:{fontSize:12,color:'#DFD6E7',paddingHorizontal:12,paddingVertical:5,fontWeight:'600'},
  actionDismiss129:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'},
  actionDismissLabel129:{fontSize:18,color:AM108.muted},
  actionQuickGrid129:{flexDirection:'column',gap:1},
  actionQuick129:{width:'100%',minHeight:44,justifyContent:'center',alignItems:'flex-start',backgroundColor:'transparent',borderRadius:10,paddingHorizontal:12},
  actionExtras129:{gap:1,borderTopWidth:1,borderTopColor:'#49434F',paddingTop:6},
  actionExtra129:{minHeight:44,justifyContent:'center',paddingHorizontal:12,backgroundColor:'transparent',borderRadius:10},
  actionDanger129:{fontSize:14,fontWeight:'800',color:'#FF929F'},
  reactionStrip140:{flexGrow:0,alignSelf:'stretch',backgroundColor:'#36313C',borderRadius:19},
  reactionChoices:{flexDirection:'row',alignItems:'center',gap:3,paddingVertical:2,paddingRight:14},
  gestureHint128:{fontSize:10,fontWeight:'700',color:AM108.muted,textAlign:'center'},
  reactionChoice:{minHeight:44,minWidth:44,paddingHorizontal:5,justifyContent:'center',alignItems:'center',borderRadius:14},
  selectedReaction129:{backgroundColor:'#544563'},
  reactionPicked139:{borderWidth:1.5,borderColor:'#D5B2FF',backgroundColor:'#544563'},
  reactionMeta139:{fontSize:10,fontWeight:'800',color:'#E5D3F9',lineHeight:12},
  reactionChoiceText:{fontSize:22},
  reactionBadges:{flexDirection:'row',flexWrap:'wrap',alignSelf:'flex-start',
    paddingHorizontal:10,marginTop:-5,marginBottom:3,gap:5},
  reactionBadgesMine:{alignSelf:'flex-end'},
  reactionBadge:{backgroundColor:'#34343B',paddingHorizontal:10,paddingVertical:6,borderRadius:99,borderWidth:1,borderColor:'#45454E'},
  myReactionBadge:{borderColor:'#7E6A93',backgroundColor:'#493D5A'},
  reactionBadgeText:{fontSize:12,color:'#F2F2F5'},
  actionTitle:{fontWeight:'800',color:'#1c3f64',fontSize:13},
  actionButton:{paddingVertical:8,paddingHorizontal:10},
  actionLabel:{fontSize:14,color:'#F5F1F8',fontWeight:'700'},
  editBox:{backgroundColor:'#f8fbff',padding:12,gap:9},
  editInput:{borderWidth:1,borderColor:'#c8d9eb',borderRadius:10,
    padding:10,fontSize:14,color:'#1a3654',maxHeight:140},
  editActions:{flexDirection:'row',gap:10,justifyContent:'flex-end'},
  saveAction:{padding:10,backgroundColor:'#1769c2',borderRadius:9},
  saveText:{fontWeight:'800',color:'#fff'},
  header:{paddingHorizontal:10,paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#34353B',flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'#202125',position:'relative'},
  headerRail113:{position:'absolute',bottom:0,left:0,right:0,height:1,backgroundColor:'#3A3543'},
  headerText:{flex:1,minWidth:0,gap:3},
  back:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center',borderRadius:23,backgroundColor:'#303136'},
  backText:{fontSize:29,fontWeight:'500',lineHeight:35,color:'#ECEBF0'},
  chatAvatar121:{height:39,width:39,borderRadius:20,backgroundColor:'#4B405D',alignItems:'center',justifyContent:'center'},
  chatAvatarText121:{fontSize:12,fontWeight:'900',color:'#EEDBFF'},
  title:{fontSize:17,fontWeight:'800',color:'#F4F3F7',letterSpacing:-0.2},
  subtitle:{fontSize:11,color:'#A3A4B0',fontWeight:'600'},
  optimisticBubble131:{opacity:0.87},
  pendingReply131:{fontSize:11,fontWeight:'700',color:'#DFE9FF',
    borderLeftWidth:2,borderLeftColor:'#DFE9FF',paddingLeft:7,marginBottom:4},
  failedBubbleActions131:{alignSelf:'flex-end',maxWidth:'96%',flexDirection:'row',
    flexWrap:'wrap',gap:6,alignItems:'center',paddingHorizontal:10,paddingVertical:6,
    backgroundColor:'#392A2F',borderRadius:11,marginBottom:7},
  failedBubbleText131:{flexGrow:1,flexBasis:'100%',fontSize:11,color:'#FFB4BA'},
  failedBubbleButton131:{minHeight:44,justifyContent:'center',paddingHorizontal:10,
    borderRadius:9,backgroundColor:'#543740'},
  failedBubbleButtonText131:{fontSize:11,fontWeight:'800',color:'#FFE2E4'},
  emptyChat85:{alignSelf:'center',maxWidth:290,alignItems:'center',
    gap:6,paddingHorizontal:16,paddingVertical:22},
  emptyChatTitle85:{fontSize:17,fontWeight:'800',color:'#F5F5F7'},
  emptyChatHint85:{fontSize:12,color:'#A5A5AF',textAlign:'center'},
  refresh:{minHeight:44,minWidth:44,borderRadius:22,backgroundColor:'#303136',alignItems:'center',justifyContent:'center'},
  refreshText:{fontSize:23,color:'#E0C6FF',fontWeight:'700'},
  error:{color:'#FFACB4',paddingHorizontal:14,fontSize:12},
  jumpInvitation77:{marginHorizontal:12,marginTop:7,marginBottom:3,
    borderWidth:1,borderColor:'#b8d7f4',borderRadius:12,
    backgroundColor:'#eaf4ff',paddingVertical:9,paddingHorizontal:13,minHeight:54,gap:3},
  jumpInvitationTitle77:{fontSize:13,color:'#17578c',fontWeight:'800'},
  jumpInvitationHint77:{fontSize:11,color:'#53738f'},
  inviteBrowse78:{marginHorizontal:12,marginTop:7,marginBottom:3,paddingLeft:12,
    paddingRight:6,paddingVertical:5,backgroundColor:'#f0f6ff',
    borderWidth:1,borderColor:'#d5e6f8',borderRadius:12,
    flexDirection:'row',alignItems:'center',gap:7,minHeight:58},
  inviteBrowseLabel78:{flex:1,minWidth:0,gap:3},
  inviteBrowseTitle78:{fontSize:12,color:'#19578b',fontWeight:'800'},
  inviteBrowseHint78:{fontSize:11,color:'#6a7f92'},
  inviteBrowseButton78:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:9,backgroundColor:'#fff'},
  inviteBrowseButtonText78:{fontSize:25,color:'#1769c2',fontWeight:'700'},
  inviteListToggle79:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:9,backgroundColor:'#dceafb',paddingHorizontal:6},
  inviteListToggleText79:{fontSize:12,color:'#1769c2',fontWeight:'800'},
  invitationList79:{marginHorizontal:12,marginTop:3,marginBottom:4,padding:9,gap:6,
    borderRadius:12,backgroundColor:'#f5f9ff',borderWidth:1,borderColor:'#dce7f2'},
  invitationListHeader79:{paddingHorizontal:3,gap:2,marginBottom:3},
  invitationListHeading79:{fontSize:12,color:'#174f80',fontWeight:'800'},
  invitationListNote79:{fontSize:10,color:'#688197'},
  invitationAdvancedToggle84:{minHeight:48,flexDirection:'row',alignItems:'center',
    paddingVertical:6,paddingHorizontal:11,borderRadius:10,
    borderWidth:1,borderColor:'#c9dbea',backgroundColor:'#fff',gap:8},
  invitationAdvancedToggleLabel84:{flex:1,minWidth:0,gap:3},
  invitationAdvancedToggleTitle84:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  invitationAdvancedToggleSummary84:{fontSize:11,color:'#71859a'},
  invitationAdvancedChevron84:{fontSize:19,color:'#1769c2'},
  invitationAdvancedScroll84:{maxHeight:190},
  invitationAdvancedContent84:{gap:8,paddingVertical:5},
  invitationListRow79:{minHeight:50,gap:5,
    borderRadius:9,paddingHorizontal:10,paddingVertical:8,backgroundColor:'#fff'},
  invitationListScroll81:{maxHeight:288},
  invitationListScrollCompact84:{maxHeight:204},
  invitationListScrollAdvanced84:{maxHeight:148},
  invitationMessageButton81:{minHeight:44,flexDirection:'row',alignItems:'center',gap:7},
  invitationInfo81:{gap:2,marginTop:3},
  invitationInfoText81:{fontSize:11,color:'#55748d'},
  invitationEventButton81:{minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:8,backgroundColor:'#e4f1ff'},
  invitationEventButtonText81:{color:'#1769c2',fontSize:12,fontWeight:'800'},
  invitationListSelected79:{backgroundColor:'#dcecff',borderWidth:1,borderColor:'#a6cdf1'},
  invitationListRowText79:{flex:1,gap:4,minWidth:0},
  invitationListRowTitle79:{fontSize:13,color:'#1b3753',fontWeight:'700'},
  invitationListRowMeta79:{fontSize:10,color:'#6e8194'},
  invitationListArrow79:{fontSize:18,color:'#1769c2'},
  invitationListPagination79:{flexDirection:'row',justifyContent:'space-between',
    alignItems:'center',marginTop:4},
  invitationListPageButton79:{minHeight:44,minWidth:65,alignItems:'center',
    justifyContent:'center',borderRadius:9,backgroundColor:'#e6f1ff'},
  invitationListPageText79:{color:'#1769c2',fontSize:11,fontWeight:'800'},
  invitationListPageCount79:{fontSize:11,color:'#60778d'},
  invitationSort82:{flexDirection:'row',gap:7},
  invitationSortButton82:{flex:1,minHeight:44,borderRadius:9,alignItems:'center',
    justifyContent:'center',backgroundColor:'#fff',borderWidth:1,borderColor:'#d1e0ef'},
  invitationSortSelected82:{backgroundColor:'#e2efff',borderColor:'#75b4ed'},
  invitationSortLabel82:{fontSize:11,fontWeight:'800',color:'#1769c2'},
  invitationUpcoming82:{minHeight:44,borderRadius:9,paddingHorizontal:12,
    backgroundColor:'#fff',borderWidth:1,borderColor:'#d1e0ef',justifyContent:'center'},
  invitationUpcomingSelected82:{backgroundColor:'#e2efff',borderColor:'#75b4ed'},
  invitationUpcomingText82:{fontSize:12,fontWeight:'700',color:'#1769c2'},
  invitationDateNote82:{fontSize:10,color:'#728499',paddingHorizontal:3},
  invitationStatusHint82:{fontSize:10,color:'#607f99',fontWeight:'700'},
  invitationGroupsWrap83:{gap:5,paddingTop:2},
  invitationGroupCaption83:{fontSize:11,fontWeight:'700',color:'#55748d'},
  invitationGroupScroll83:{maxHeight:48},
  invitationGroupChip83:{minHeight:44,marginRight:6,paddingHorizontal:11,
    borderRadius:12,justifyContent:'center',borderWidth:1,borderColor:'#c9dbea',
    backgroundColor:'#fff'},
  invitationGroupChipActive83:{borderColor:'#75b4ed',backgroundColor:'#dcecff'},
  invitationGroupText83:{fontSize:11,fontWeight:'700',color:'#55748d'},
  invitationGroupTextActive83:{color:'#175c9d',fontWeight:'800'},
  invitationSearchInput80:{borderRadius:10,borderWidth:1,borderColor:'#c9dbed',
    backgroundColor:'#fff',paddingHorizontal:11,paddingVertical:8,
    color:'#1b3753',fontSize:13,minHeight:44},
  invitationFilters80:{flexDirection:'row',alignItems:'center',gap:7,flexWrap:'wrap'},
  invitationFilterChip80:{flex:1,minWidth:73,minHeight:44,borderRadius:10,
    borderColor:'#d1e0ef',borderWidth:1,backgroundColor:'#fff',
    alignItems:'center',justifyContent:'center',paddingHorizontal:6},
  invitationFilterActive80:{backgroundColor:'#dcecff',borderColor:'#75b4ed'},
  invitationFilterLabel80:{fontSize:12,color:'#56728d',fontWeight:'700'},
  invitationFilterLabelActive80:{color:'#175c9d',fontWeight:'800'},
  invitationEmpty80:{alignItems:'center',paddingVertical:10,gap:8},
  invitationEmptyText80:{fontSize:12,color:'#6a7e92',textAlign:'center'},
  invitationEmptyHint85:{fontSize:11,color:'#71869b',textAlign:'center'},
  invitationAllGroups85:{minHeight:44,minWidth:125,alignItems:'center',
    justifyContent:'center',borderRadius:9,backgroundColor:'#e4f1ff'},
  invitationAllGroupsText85:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  invitationClear80:{minHeight:44,paddingHorizontal:14,justifyContent:'center',
    backgroundColor:'#e1efff',borderRadius:9},
  invitationClearText80:{fontSize:12,color:'#1769c2',fontWeight:'800'},
  searchCard:{paddingHorizontal:12,paddingVertical:9,gap:8,backgroundColor:'#24252B',borderBottomColor:'#35353F',borderBottomWidth:1},
  searchInput:{borderWidth:1,borderColor:'#45454F',backgroundColor:'#303038',paddingHorizontal:12,paddingVertical:9,borderRadius:12,color:'#F4F3F7',fontSize:13},
  searchFooter:{flexDirection:'row',alignItems:'center',gap:8},
  searchCount:{fontSize:11,color:'#B7B1C1',flex:1},
  searchAction:{backgroundColor:'#e8f2ff',borderRadius:8,minWidth:44,
    minHeight:44,alignItems:'center',justifyContent:'center',padding:7},
  searchClear85:{minHeight:44,minWidth:52,paddingHorizontal:8,
    alignItems:'center',justifyContent:'center',backgroundColor:'#e8f2ff',borderRadius:8},
  searchClearLabel85:{fontSize:12,fontWeight:'700',color:'#1769c2'},
  searchActionText:{color:'#1769c2',fontSize:17,fontWeight:'800'},
  activeMatch:{borderWidth:2,borderColor:'#f59c1b'},
  activeInvitation77:{borderWidth:3,borderColor:'#f59c1b'},
  replyTargetHighlight127:{borderWidth:3,borderColor:'#4C9CE5',
    shadowColor:'#1769c2',shadowOpacity:0.18,shadowRadius:8,elevation:3},
  replyReturnBar127:{flexDirection:'row',alignItems:'center',gap:8,
    paddingHorizontal:12,paddingVertical:5,backgroundColor:'#E5F2FF',
    borderBottomWidth:1,borderColor:'#C8DCF3'},
  replyReturnHint127:{flex:1,fontSize:12,fontWeight:'800',color:'#315575'},
  replyReturnButton127:{minHeight:44,justifyContent:'center',
    backgroundColor:'#1769C2',paddingHorizontal:11,borderRadius:12},
  replyReturnButtonText127:{fontSize:12,fontWeight:'900',color:'#fff'},
  replyReturnDismiss127:{minHeight:44,minWidth:44,justifyContent:'center',
    alignItems:'center'},
  replyReturnDismissText127:{fontSize:22,color:'#416482'},
  highlight:{backgroundColor:'#ffe08a',color:'#223c59',fontWeight:'800'},
  myHighlight:{color:'#1d3f69'},
  list:{flex:1,backgroundColor:'#101114'},
  listContent:{paddingHorizontal:12,paddingVertical:14,gap:8,flexGrow:1,justifyContent:'flex-end'},
  dayChip121:{alignSelf:'center',overflow:'hidden',fontSize:11,fontWeight:'700',color:'#E2DFE9',backgroundColor:'#292A30',borderRadius:99,paddingHorizontal:13,paddingVertical:6,marginVertical:8},
  empty:{alignSelf:'center',marginVertical:4,color:'#ADADB6',fontSize:13,textAlign:'center'},
  bubble:{maxWidth:'86%',minHeight:44,paddingVertical:8,paddingHorizontal:13,borderRadius:19,gap:4},
  mine:{alignSelf:'flex-end',backgroundColor:'#525BE7',borderBottomRightRadius:6},
  theirs:{alignSelf:'flex-start',backgroundColor:'#29292F',borderBottomLeftRadius:6},
  bubbleFollowing134:{marginTop:-5},
  mineTopJoined134:{borderTopRightRadius:7},
  theirsTopJoined134:{borderTopLeftRadius:7},
  mineTailHidden134:{borderBottomRightRadius:17},
  theirsTailHidden134:{borderBottomLeftRadius:17},
  myText:{color:'#F6F5F8',fontSize:15,lineHeight:22},
  theirText:{color:'#F6F5F8',fontSize:15,lineHeight:22},
  myTime:{color:'#E7DDF2',fontSize:10,alignSelf:'flex-end'},
  theirTime:{color:'#A9ABB5',fontSize:10,alignSelf:'flex-end'},
  latestButton:{alignSelf:'flex-end',marginHorizontal:14,marginVertical:7,backgroundColor:'#393442',borderRadius:99,paddingVertical:10,paddingHorizontal:13,minHeight:44,justifyContent:'center'},
  latestLabel:{color:'#E4D2FF',fontSize:12,fontWeight:'800'},
  replyQuote:{minHeight:44,justifyContent:'center',borderLeftWidth:3,borderLeftColor:'#C4A4FF',paddingLeft:10,paddingVertical:7,backgroundColor:'#383542',borderRadius:9,gap:3},
  replyQuoteMine:{backgroundColor:'#4147AE',borderLeftColor:'#D9C8FF'},
  replyAuthor:{fontSize:11,fontWeight:'800',color:'#E0C7FF'},
  replyBody:{fontSize:12,color:'#C4BEC9'},
  replyLight:{color:'#fff'},
  replyComposer:{paddingHorizontal:14,paddingVertical:10,backgroundColor:'#322B3C',flexDirection:'row',gap:9,alignItems:'center',borderLeftWidth:3,borderLeftColor:'#C4A4FF'},
  replyComposerText:{flex:1,minHeight:44,justifyContent:'center',gap:3},
  replyComposerUnavailable163:{opacity:0.65},
  replyComposerTitle:{fontSize:12,color:'#EDD9FF',fontWeight:'900'},
  replyComposerBody:{fontSize:12,color:'#C2B4C8'},
  replyCancel:{minWidth:44,minHeight:44,alignItems:'center',
    justifyContent:'center',borderRadius:12},
  replyCancelText:{fontSize:22,color:'#D0BDDB'},
  composer:{borderTopWidth:1,borderTopColor:'#32333B',backgroundColor:'#1D1E22',paddingHorizontal:9,paddingVertical:9,flexDirection:'row',alignItems:'flex-end',gap:8},
  invitationCard73:{backgroundColor:AM108.surface,borderRadius:17,padding:13,
    borderWidth:1,borderColor:AM108.border,gap:8,minWidth:175},
  invitationEyebrow73:{fontSize:10,fontWeight:'800',letterSpacing:.7,color:'#457aaf'},
  invitationTitle73:{color:'#183954',fontSize:16,fontWeight:'800',lineHeight:22},
  invitationDetails73:{gap:5,paddingTop:5,borderTopWidth:1,borderTopColor:'#e4edf5'},
  invitationDetail73:{color:'#365c7d',fontSize:12,lineHeight:18},
  invitationDisclaimer73:{fontSize:10,lineHeight:15,color:'#6b7e91'},
  invitationSearch72:{minHeight:44,alignItems:'center',justifyContent:'center',
    paddingHorizontal:12,backgroundColor:'#d7eafa',borderRadius:11,marginTop:3},
  invitationSearchMine72:{backgroundColor:'#fff'},
  invitationSearchText72:{color:'#175d9b',fontSize:12,fontWeight:'800'},
  invitationSearchTextMine72:{color:'#1769c2'},
  invitePanel70:{backgroundColor:'#eef5ff',borderRadius:12,marginHorizontal:12,
    marginBottom:9,padding:12,gap:9,borderWidth:1,borderColor:'#cddff2'},
  inviteHeader70:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  inviteTitle70:{color:'#1b5288',fontSize:13,fontWeight:'800'},
  inviteDismiss70:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'},
  inviteDismissText70:{color:'#56748f',fontSize:15},
  invitePreview70:{fontSize:12,lineHeight:18,color:'#2a435f'},
  inviteHint70:{fontSize:11,lineHeight:17,color:'#58728b'},
  inviteActions70:{flexDirection:'row',gap:8,flexWrap:'wrap'},
  inviteSecondary70:{minHeight:44,alignItems:'center',justifyContent:'center',
    backgroundColor:'#fff',paddingHorizontal:12,borderRadius:10},
  inviteSecondaryText70:{fontSize:12,color:'#1769c2',fontWeight:'800'},
  invitePrimary70:{minHeight:44,alignItems:'center',justifyContent:'center',
    backgroundColor:'#1769c2',paddingHorizontal:12,borderRadius:10,flexGrow:1},
  invitePrimaryText70:{fontSize:12,color:'#fff',fontWeight:'800'},
  input:{flex:1,minWidth:0,borderWidth:1,borderColor:'#3D3D46',backgroundColor:'#2B2B31',borderRadius:24,paddingHorizontal:16,paddingVertical:11,minHeight:48,maxHeight:140,fontSize:15,color:'#F7F6F9'},
  inputFocused135:{borderColor:'#7E82F1',backgroundColor:'#30313B'},
  composerLimitHint130:{fontSize:11,color:'#A5A6B1',textAlign:'right',paddingHorizontal:14,paddingBottom:5},
  failedSendNotice130:{paddingHorizontal:12,paddingVertical:8,flexDirection:'row',
    alignItems:'center',gap:8,backgroundColor:'#392A2F'},
  failedSendHint130:{flex:1,color:'#FFB4BA',fontSize:11},
  failedSendCopy130:{minHeight:44,justifyContent:'center',paddingHorizontal:10,
    backgroundColor:'#543740',borderRadius:9},
  failedSendCopyText130:{fontSize:11,fontWeight:'800',color:'#FFE2E4'},
  failedSendDismiss130:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
  failedSendDismissText130:{fontSize:16,color:'#FFE2E4'},
  send:{minHeight:48,minWidth:48,backgroundColor:'#777BFF',borderRadius:24,paddingHorizontal:10,paddingVertical:8,justifyContent:'center',alignItems:'center'},
  sendText:{color:'#FFFFFF',fontWeight:'900',fontSize:21},
  disabled:{opacity:0.5},
});
