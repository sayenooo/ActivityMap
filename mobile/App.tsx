import React, { useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { ActivityIndicator, Alert, AppState, KeyboardAvoidingView, Pressable, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { Platform } from 'react-native';
import { TILE_URL } from './mapTiles';
import OrganizerPanel from './OrganizerPanel';
import {calendarCreateDraft55} from './calendarCreate55';
import {calendarChatEligible64} from './calendarChatShortcut64';
import ChatScreen from './ChatScreen';
import {participationMethod310} from './participationIntent310';
import type {ParticipationIntent310} from './participationIntent310';
import {chatWindowOpen119} from './chatWindow119';
import {useGroupWindow309} from './useGroupWindow309';
import {uploadGroupMedia} from './groupMedia';
import type * as ImagePicker from 'expo-image-picker';
import {useChatDraft} from './useChatDraft';
import {chatDraftVault106} from './chatDraftVault106';
import type { ChatMember } from './ChatScreen';
import JoinedChatPanel from './JoinedChatPanel';
import UnifiedChatsPanel from './UnifiedChatsPanel';
import DirectChatPanel from './DirectChatPanel';
import ForwardMessagePicker from './ForwardMessagePicker';
import SavedMessagesPanel from './SavedMessagesPanel';
import {MutedChatStore,firstUnmutedGroup,firstUnmutedPrivate,unmutedGroupCount,unmutedPrivateCount,MAX_MUTED_CHATS,toggleMuted} from './muteChats';
import type {ForwardTarget} from './messageForward';
import {validForwardTarget} from './messageForward';
import { directUnreadTotal, validDirectInbox } from './directMessages';
import type { DirectInboxRow, DirectPeer, DirectMessage } from './directMessages';
import ActivityDetailsPanel from './ActivityDetailsPanel';
import {canShareActivity,buildActivityInvitation} from './activityShare';
import {findPublicInvitedActivity74} from './activityInvitation74';
import MyEventsPanel from './MyEventsPanel';
import {prepareMyEventInvite87} from './myEventsInvite87';
import {canReturnToPrivateChat88} from './eventChatNavigation88';
import {profileChatBack329} from './profileNavigation329';
import type {ProfileChatOrigin329} from './profileNavigation329';
import type {PrivateChatReturn88} from './eventChatNavigation88';
import CalendarScreen63 from './CalendarScreen63';
import { buildChatInbox } from './chatInbox';
import type { InboxRow } from './chatInbox';
import BottomTabs from './BottomTabs';
import {AM108,activityCategoryVisual108,NIGHT334} from './activityMapTheme108';
import {categoryCounts109,categoryCountText109} from './categoryCounts109';
import {availableCategories340} from './activityCategories340';
import type { MainTab } from './BottomTabs';
import ProfilePanel from './ProfilePanel';
import { profileActivitySummary } from './profileSummary';
import type { SocialProfile, SocialProfileUpdate, SharedSocialProfile } from './socialProfile';
import type { FriendAction, Friendship } from './friends';
import { incomingFriendRequestCount } from './friendRequests38';
import { displayEventTime } from './timeUI';
import { api, ApiHttpError } from './api';
import { SessionEpoch } from './sessionEpoch';
import {RefreshFlight311,validAuthSession311} from './sessionRefresh311';
import {isSessionRejected326,refreshRetryDelay326,nextRefreshDelay326} from './sessionRecovery326';
import {advanceManualInboxRefresh293} from './manualInboxRefresh293';
import type {ManualInboxRefresh293} from './manualInboxRefresh293';
import {nextGroupSendOwner202,currentGroupSend202} from './groupSendOwner202';
import {nextGroupHistoryScope221,beginGroupHistoryRead221,acceptGroupHistory221,barrierGroupHistoryWrite221,revokeGroupHistory223} from './groupHistoryClock221';
import type {GroupHistoryClock221,GroupHistoryTicket221} from './groupHistoryClock221';
import {reactionWriteAndRefresh220} from './reactionWriteAndRefresh220';
import {verifiedGroupReactionAck241,verifiedQuickHeartAck245} from './groupReactionAck241';
import {groupRefreshDenied225,readOnlyAfterGroupRefreshFailure225,pauseGroupChatUntilVerified227} from './groupRefreshRecovery225';
import {mayApplyGroupForward224} from './groupForwardSurface224';
import {mayForwardToCurrentGroup228} from './groupForwardGuard228';
import {visibleGroupForward231,needsJoinedForwardPreflight231} from './visibleGroupForward231';
import {forwardGroupWritable233} from './forwardGroupWindow233';
import {isVerifiedChatEpoch229} from './groupChatAuthEpoch229';
import {verifiedGroupMessages277} from './groupHistoryView277';
import { SessionVault } from './sessionVault';
import { QuickAccountVault } from './quickAccountVault';
import { ReadTracker, unreadByActivity, unreadCount } from './unreadTracker';
import {nextNotificationPollDelay117,verifiedIncomingNotifications117} from './notificationResilience117';
import type { IncomingChatEvent, ReadMarkers } from './unreadTracker';
import { filterDiscoverableActivities } from './discovery';
import {ExploreReadEpoch312,nextDiscoveryDelay312} from './exploreRefresh312';
import {ProfileWriteGate318} from './profileWriteGate318';
import {normalizeFavoriteIds,filterFavoriteActivities,countUnavailableFavorites,MAX_FAVORITES} from './favoriteActivities';
import { filterExploreTime, sortExploreActivities, rankExploreSearch, filterExploreJoinable, sortExploreResults } from './exploreFilters';
import type { ExploreTimeFilter, ExploreSortMode } from './exploreFilters';
import { summarizeExploreFilters } from './compactExploreFilters';
import ExploreActivityCard from './ExploreActivityCard';
import { CAMPUS_MAP_REGION, findVisibleMapFocus, hasValidActivityCoordinates, regionForActivity, viewportForVisibleActivities } from './mapNavigation';
import { mapPinPosition, relativeMapPinId } from './mapPinBrowser40';
import {mapQuickPage91} from './mapQuickPicker91';
import {mapPickerPageTarget92} from './mapPickerPage92';
import {mapListTarget93} from './mapListTarget93';
import {activityCardFacts89} from './activityCardFacts89';

type Activity = {
  id: string; organizer_id?: string; title: string; description: string; category: string; latitude: number; longitude: number;
  location_name: string; start_at: string; end_at: string; cancelled_at?: string | null; capacity: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'; attendance_enabled: boolean; registration_open: boolean;
};
type Participation = {
  activity_id: string; left_at: string | null; attendance_status: 'JOINED' | 'CHECKED_IN';
  checked_in_at: string | null; check_in_method: 'RFID' | 'MANUAL' | null; activity?: Activity | null;
};
type Chat = { chat_id: string; status: 'ACTIVE' | 'READ_ONLY'; closes_at: string; notice: string | null };
type Message = { id: string; sender_id: string; content: string; sent_at: string;
  edited_at?:string|null; deleted_at?:string|null; sender_name?: string | null; reply_to_id?: string | null; media?: {kind:'photo'|'video';status:'visible'|'pending'|'removed'}; reactions?: { emoji: string; count: number; mine: boolean }[] };
type AuthSession = { access_token: string; refresh_token: string; expires_in: number; token_type: string; email?: string };

type AppScreen63=MainTab|'calendar';

export default function App() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [registrationUsername, setRegistrationUsername] = useState('');
  const [username, setUsername] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [guestExplore298,setGuestExplore298]=useState(false);
  const [passwordVisible298,setPasswordVisible298]=useState(false);
  const [quickEmails, setQuickEmails] = useState<string[]>([]);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [token, setToken] = useState<string>();
  const [userId, setUserId] = useState<string>();
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string>();
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number>();
  const [sessionRetryAt326,setSessionRetryAt326]=useState<number>();
  const sessionFailures326=useRef(0);
  const [items, setItems] = useState<Activity[]>([]);
  const exploreRead312=useRef(new ExploreReadEpoch312());
  const [mine, setMine] = useState<Participation[]>([]);
  const [organizedChats, setOrganizedChats] = useState<Activity[]>([]);
  const [calendarOrganizedFor,setCalendarOrganizedFor]=useState<string|null>(null);
  // v63 remembers the selected day only for this signed-in session.
  const [calendarDay63,setCalendarDay63]=useState<{accountId:string;dayKey:string}|null>(null);
  // v55 navigation request is scoped to the authenticated account and consumed once.
  const [calendarCreateIntent55,setCalendarCreateIntent55]=useState<{
    accountId:string;dayKey:string;requestId:number;startMinutes?:number;durationMinutes?:number
  }|null>(null);
  const calendarCreateSequence55=useRef(0);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxError, setInboxError] = useState('');
  const [inboxRefreshTick, setInboxRefreshTick] = useState(0);
  const [directInboxRows, setDirectInboxRows] = useState<DirectInboxRow[]>([]);
  const [directInboxLoading, setDirectInboxLoading] = useState(true);
  const [directInboxError, setDirectInboxError] = useState('');
  const [directInboxRefreshTick, setDirectInboxRefreshTick] = useState(0);
  const [category, setCategoryValue] = useState('');
  const categoryFitPending = useRef(false);
  const [search, setSearch] = useState('');
  const [exploreMode, setExploreMode] = useState<'map' | 'list'>('list');
  const [mapFocusId, setMapFocusId] = useState<string | null>(null);
  const [mapIsReady, setMapIsReady] = useState(false);
  // v94: hide the large optional pin picker until explicitly requested.
  const [mapPickerExpanded94, setMapPickerExpanded94] = useState(false);
  const [timeFilter, setTimeFilter] = useState<ExploreTimeFilter>('all');
  const [registrationOpenOnly, setRegistrationOpenOnly] = useState(false);
  const [exploreSortMode, setExploreSortMode] = useState<ExploreSortMode>('relevance');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [favoritesOnly,setFavoritesOnly]=useState(false);
  const [favoriteIds,setFavoriteIds]=useState<string[]>([]);
  const [favoriteLoadedFor,setFavoriteLoadedFor]=useState<string|null>(null);
  const [favoriteError,setFavoriteError]=useState('');
  const [favoriteBusy,setFavoriteBusy]=useState(false);
  const [favoriteRefresh,setFavoriteRefresh]=useState(0);
  const favoriteLock=useRef(false);
  const [selected, setSelected] = useState<Activity | null>(null);
  const [detailsOrigin, setDetailsOrigin] = useState<AppScreen63>('explore');
  const [membershipReady, setMembershipReady] = useState(false);
  const [membership, setMembership] = useState<Participation | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft, draftReady250, draftError250, retryDraft250] =
    useChatDraft(userId ?? '', 'group', selected?.id ?? '');
  const [socialProfile, setSocialProfile] = useState<SocialProfile | null>(null);
  const socialRead318=useRef(new ExploreReadEpoch312());
  const profileWrite318=useRef(new ProfileWriteGate318());
  const [chatOpen, setChatOpen] = useState(false);
  // User-initiated retry invalidates any in-flight poll and immediately
  // starts the same authenticated access + history verification path.
  const [chatRetryTick242,setChatRetryTick242]=useState(0);
  const [chatMembersIntent67,setChatMembersIntent67]=useState(false);
  const [joinedChatActivity, setJoinedChatActivity] = useState<Activity | null>(null);
  // v99: only a user-triggered Details preview remembers its exact chat.
  // Never persist this navigation context or inherit it after account changes.
  const [groupChatReturn99,setGroupChatReturn99]=useState<
    {accountId:string;activityId:string;source:'details';origin:AppScreen63}|
    {accountId:string;activityId:string;source:'standalone';
      origin:'joined'|'chats'|'organize'|'calendar';activity:Activity}|null>(null);
  const [directPeer, setDirectPeer] = useState<DirectPeer | null>(null);
  const profileChatOrigin329=useRef<ProfileChatOrigin329|null>(null);
  const [directReturn88,setDirectReturn88]=useState<PrivateChatReturn88|null>(null);
  const eventOpenRequest88=useRef(0);
  const [inviteIntent70,setInviteIntent70]=useState<{
    accountId:string;peerId:string;activityId:string;text:string;
    origin?:'details'|'my-events'
  }|null>(null);
  const [forwardText,setForwardText]=useState<string|null>(null);
  const [savedOpen,setSavedOpen]=useState(false);
  const [mutedKeys,setMutedKeys]=useState<string[]>([]);
  const [muteLoaded,setMuteLoaded]=useState(false);
  const [muteForAccount,setMuteForAccount]=useState<string|null>(null);
  const [muteError,setMuteError]=useState('');
  const muteRef=useRef<string[]>([]);
  const muteAccountRef=useRef<string|null>(null);
  const muteStore=useRef(new MutedChatStore(SecureStore));
  const muteQueue=useRef<Promise<void>>(Promise.resolve());
  const [joinedChatOrigin, setJoinedChatOrigin] = useState<'joined' | 'chats' | 'organize' | 'calendar'>('joined');
  useEffect(() => {
    profileChatOrigin329.current=null;
    setDirectPeer(null);setForwardText(null);setSavedOpen(false);
    setInviteIntent70(null);setDirectReturn88(null);setGroupChatReturn99(null);
    eventOpenRequest88.current++;
  }, [userId]);
  const [busy, setBusy] = useState(false);
  const [restoringSession, setRestoringSession] = useState(true);
  const sessionVault = useRef(new SessionVault(SecureStore));
  const quickVault = useRef(new QuickAccountVault(SecureStore));
  const readTracker = useRef(new ReadTracker(SecureStore));
  const [readMarkers, setReadMarkers] = useState<ReadMarkers | null>(null);
  const [incomingEvents, setIncomingEvents] = useState<IncomingChatEvent[]>([]);
  const actionInFlight = useRef(false);
  const mainScrollRef = useRef<ScrollViewInstance>(null);
  const exploreMapRef = useRef<MapView>(null);
  const exploreSectionY = useRef(0);
  const pendingMapScroll = useRef(false);
  const pendingListScroll93 = useRef(false);
  const sessionEpoch = useRef(new SessionEpoch());
  const refreshFlight311=useRef(new RefreshFlight311());
  const activeRefresh311=useRef<{generation:number;refreshToken:string;email:string}|null>(null);
  const selectedEventId = useRef<string | null>(null);
  const [connection, setConnection] = useState('');
  const [screen, setScreen] = useState<AppScreen63>('explore');
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<number | null>(null);
  const [friendRequestsRefreshTick, setFriendRequestsRefreshTick] = useState(0);
  const [isForeground, setIsForeground] = useState(AppState.currentState !== 'background');
  const [manualRefresh293,setManualRefresh293]=useState<ManualInboxRefresh293|null>(null);
  const manualRefreshing293=!!manualRefresh293&&manualRefresh293.accountId===userId&&
    manualRefresh293.sessionEpoch===sessionEpoch.current.snapshot()&&
    screen==='chats'&&!!token&&isForeground&&!switchingAccount;
  // The two inbox requests are independent, so a manual indicator finishes
  // only after both have started and completed; background polls cannot open it.
  useEffect(()=>{
    setManualRefresh293(current=>advanceManualInboxRefresh293(current,
      userId??null,sessionEpoch.current.snapshot(),
      screen==='chats'&&!!token&&isForeground&&!switchingAccount,
      inboxLoading,directInboxLoading));
  },[userId,token,screen,isForeground,switchingAccount,inboxLoading,directInboxLoading]);
  // A stalled or aborted request must never leave RefreshControl spinning forever.
  useEffect(()=>{
    if(!manualRefresh293)return;
    const stale=manualRefresh293;
    const timeout=setTimeout(()=>setManualRefresh293(current=>current===stale?null:current),30000);
    return()=>clearTimeout(timeout);
  },[manualRefresh293]);
  // Native pull-to-refresh and the existing Refresh button share one authorized
  // action; each is gated against duplicate requests and prior account sessions.
  function refreshChats292(){
    if(screen!=='chats'||!token||!userId||!isForeground||switchingAccount||
       inboxLoading||directInboxLoading||manualRefreshing293)return;
    setManualRefresh293({accountId:userId,sessionEpoch:sessionEpoch.current.snapshot(),
      groupSeen:false,directSeen:false});
    setInboxRefreshTick(value => value + 1);
    setDirectInboxRefreshTick(value => value + 1);
  }
  const [discoveryNow, setDiscoveryNow] = useState(Date.now());

  // Mute is only a local preference for IN-APP unread banners. The
  // authenticated unread counters, group access and chat polling stay intact.
  useEffect(()=>{
    let active=true;
    muteAccountRef.current=userId??null;
    setMuteLoaded(false);setMuteForAccount(null);setMuteError('');muteRef.current=[];setMutedKeys([]);
    if(!userId)return()=>{active=false;};
    void muteStore.current.load(userId).then(values=>{
      if(!active)return;
      muteRef.current=values;setMutedKeys(values);setMuteForAccount(userId);
    }).catch(()=>{
      if(active){setMuteForAccount(userId);setMuteError('Mute preferences are unavailable on this device.');}
    }).finally(()=>{if(active)setMuteLoaded(true);});
    return()=>{active=false;};
  },[userId]);

  function toggleChatMute(key:string){
    if(!userId||!muteLoaded||muteForAccount!==userId)return;
    const previous=muteRef.current;
    const next=toggleMuted(previous,key);
    if(!previous.includes(key)&&next.length===previous.length){
      Alert.alert('Mute limit',`You can mute up to ${MAX_MUTED_CHATS} chats on this phone.`);
      return;
    }
    muteRef.current=next;setMutedKeys(next);setMuteError('');
    const account=userId;
    muteQueue.current=muteQueue.current.catch(()=>{}).then(()=>
      muteStore.current.save(account,next));
    void muteQueue.current.catch(() => {
      if(muteAccountRef.current===account)
        setMuteError('Mute preference could not be saved. Try the action again.');
    });
  }

  // Never poll a hidden app. Resume the selected activity on returning to it.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      setIsForeground(next === 'active');
    });
    return () => subscription.remove();
  }, []);

  // Expired activities disappear even without another network request.
  // Do not schedule a timer while the app is in the background.
  useEffect(() => {
    if (!isForeground) return;
    let timer:ReturnType<typeof setTimeout>;
    function tick(){
      const now=Date.now();setDiscoveryNow(now);
      timer=setTimeout(tick,nextDiscoveryDelay312(items,now));
    }
    tick();return()=>clearTimeout(timer);
  }, [isForeground,items]);

  // The picker reveals only saved account email labels; refresh credentials
  // are retrieved from encrypted SecureStore only on explicit user tap.
  useEffect(() => {
    let active = true;
    void quickVault.current.listEmails().then(emails => {
      if (active) setQuickEmails(emails);
    }).catch(() => { if (active) setQuickEmails([]); });
    return () => { active = false; };
  }, []);

  // Rehydrate through the server: a saved refresh token is not by itself
  // an authenticated account. Never restore a cached access token.
  useEffect(() => {
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    void (async () => {
      try {
        const saved = await sessionVault.current.load();
        if (!active || !sessionEpoch.current.isCurrent(generation) || !saved) return;
        setEmail(saved.email);
        try {
          const renewed = await api<AuthSession>('/auth/refresh', undefined, 'POST',
            { refresh_token: saved.refreshToken });
          if (!active || !sessionEpoch.current.isCurrent(generation)) return;
          setEmail(saved.email);
          acceptSession(renewed, true, saved.email);
          setConnection('');
        } catch (reason) {
          if (!active || !sessionEpoch.current.isCurrent(generation)) return;
          if (isSessionRejected326(reason)) {
            await sessionVault.current.clear();
            const emails = await quickVault.current.forget(saved.email);
            if (active && sessionEpoch.current.isCurrent(generation)) setQuickEmails(emails);
          } else {
            // Network errors must not erase a valid saved session.
            setConnection('Saved sign-in could not be restored. Connect and sign in normally.');
          }
        }
      } catch {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setConnection('Secure session storage is unavailable. Sign in normally.');
        }
      } finally {
        if (active) setRestoringSession(false);
      }
    })();
    return () => { active = false; };
  }, []);

  // A fresh login changes the account generation; routine token rotation does not.
  function acceptSession(session: AuthSession, freshLogin = false, sessionEmail = email) {
    if(!validAuthSession311(session))throw Error('Invalid sign-in response. Please try again.');
    if (freshLogin) {
      sessionEpoch.current.invalidate();
      // Login intentionally advances the generation while inside action().
      // Release its busy lock here, otherwise the old action's finally ignores it.
      actionInFlight.current = false;
      setBusy(false);
      setGuestExplore298(false);setPasswordVisible298(false);
      clearPrivateSurfaces311();
      setUserId(undefined); setDisplayName(null); setUsername(null); setSocialProfile(null); setMine([]); setSelected(null);
      setMembership(null); setChat(null); setMessages([]); setChatOpen(false);
      setJoinedChatActivity(null);setGroupChatReturn99(null);
      setDirectPeer(null);setDirectReturn88(null);
      setDirectInboxRows([]); setDirectInboxError('');
      setJoinedChatOrigin('joined');
      setOrganizedChats([]); setInboxError('');
    }
    activeRefresh311.current={generation:sessionEpoch.current.snapshot(),refreshToken:session.refresh_token,email:sessionEmail.trim()};
    if (sessionEmail.trim()) setEmail(sessionEmail.trim());
    setRefreshToken(session.refresh_token);
    sessionFailures326.current=0;setSessionRetryAt326(undefined);
    setSessionExpiresAt(Date.now() + session.expires_in * 1000);
    setToken(session.access_token);
    setConnection('');
    if (sessionEmail.trim()) {
      // Serialize writes with sign-out so a delayed token rotation cannot
      // bring back the credentials of an account that already logged out.
      const generation = sessionEpoch.current.snapshot();
      const account = { email: sessionEmail.trim(), refreshToken: session.refresh_token };
      void sessionVault.current.remember(account).catch(() => {
        if (sessionEpoch.current.isCurrent(generation)) {
          setConnection('Unable to save sign-in securely. You may need to sign in again after restarting.');
        }
      });
      void quickVault.current.remember(account).then(emails => {
        if (sessionEpoch.current.isCurrent(generation)) setQuickEmails(emails);
      }).catch(() => {
        if (sessionEpoch.current.isCurrent(generation)) {
          setConnection('Quick account switching is unavailable on this device.');
        }
      });
    }
  }
  // Timer and profile rename share one refresh request per active credential.
  function rotateActiveSession311(generation:number):Promise<void>{
    const captured=activeRefresh311.current;
    if(!captured||captured.generation!==generation||!sessionEpoch.current.isCurrent(generation))return Promise.resolve();
    return refreshFlight311.current.run(generation,captured.refreshToken,async()=>{
      const session=await api<AuthSession>('/auth/refresh', undefined, 'POST', {refresh_token:captured.refreshToken});
      if(sessionEpoch.current.isCurrent(generation)&&activeRefresh311.current===captured)
        acceptSession(session,false,captured.email);
    });
  }
  function clearPrivateSurfaces311(){
    profileChatOrigin329.current=null;
    setForwardText(null);setSavedOpen(false);setInviteIntent70(null);setDirectReturn88(null);
    setGroupChatReturn99(null);eventOpenRequest88.current++;
    setMembershipReady(false);setChatMembersIntent67(false);
    setReadMarkers(null);setIncomingEvents([]);setIncomingFriendRequests(null);
    setCalendarOrganizedFor(null);setCalendarDay63(null);setCalendarCreateIntent55(null);
    setFavoriteLoadedFor(null);setFavoriteIds([]);setFavoritesOnly(false);
    setManualRefresh293(null);
  }
  // Cloud-synced favorites. Never display saved IDs until loaded for this user.
  useEffect(()=>{
    let active=true;
    setFavoriteLoadedFor(null);setFavoriteIds([]);setFavoriteError('');
    if(!token||!userId)return()=>{active=false;};
    const account=userId;
    void api<unknown>('/me/favorite-activities',token).then(payload=>{
      if(!active)return;
      if(!Array.isArray(payload))throw Error('Favorites response was invalid.');
      const ids=normalizeFavoriteIds(payload);
      if(ids.length!==payload.length)throw Error('Favorites response was invalid.');
      setFavoriteIds(ids);setFavoriteLoadedFor(account);
    }).catch(reason=>{
      if(active)setFavoriteError(reason instanceof Error?reason.message:'Could not load favorites.');
    });
    return()=>{active=false;};
  },[token,userId,favoriteRefresh]);

  async function toggleFavorite(activityId:string){
    if(!token||!userId||favoriteLoadedFor!==userId||favoriteLock.current)return;
    const generation=sessionEpoch.current.snapshot();
    favoriteLock.current=true;setFavoriteBusy(true);
    try{
      const result=await api<{activity_id:string;favorite:boolean}>(
        `/me/favorite-activities/${encodeURIComponent(activityId)}/toggle`,token,'POST');
      if(result?.activity_id!==activityId||typeof result.favorite!=='boolean')
        throw Error('Favorite update not confirmed.');
      if(!sessionEpoch.current.isCurrent(generation))return;
      setFavoriteIds(before=>normalizeFavoriteIds(
        result.favorite?[...before,activityId]:before.filter(id=>id!==activityId)));
      setFavoriteError('');
    }catch(reason){
      if(sessionEpoch.current.isCurrent(generation))
        Alert.alert('Favorite activity',reason instanceof Error?reason.message:'Could not update favorite.');
    }finally{
      favoriteLock.current=false;
      if(sessionEpoch.current.isCurrent(generation))setFavoriteBusy(false);
    }
  }

  function clearUnavailableFavorites(){
    if(!token||!userId||favoriteLoadedFor!==userId||favoriteLock.current)return;
    Alert.alert('Remove unavailable favorites?',
      'Only ended, cancelled or hidden saved activities will be removed.',[
      {text:'Cancel',style:'cancel'},
      {text:'Remove unavailable',style:'destructive',onPress:()=>{
        if(favoriteLock.current)return;
        favoriteLock.current=true;setFavoriteBusy(true);
        const generation=sessionEpoch.current.snapshot();
        void api<{removed:number}>('/me/favorite-activities/unavailable',token,'DELETE')
          .then(result=>{
            if(!Number.isSafeInteger(result?.removed)||result.removed<0)
              throw Error('Favorites cleanup not confirmed.');
            if(sessionEpoch.current.isCurrent(generation))setFavoriteRefresh(n=>n+1);
          }).catch(reason=>{
            if(sessionEpoch.current.isCurrent(generation))
              Alert.alert('Favorite activities',
                reason instanceof Error?reason.message:'Cleanup failed.');
          }).finally(()=>{
            favoriteLock.current=false;
            if(sessionEpoch.current.isCurrent(generation))setFavoriteBusy(false);
          });
      }},
    ]);
  }
  async function loadActivities() {
    const ticket=exploreRead312.current.begin();
    const rows=await api<Activity[]>('/activities');
    if(!Array.isArray(rows))throw Error('Activities list is unavailable.');
    if(exploreRead312.current.isCurrent(ticket))setItems(rows);
  }
  async function loadMine() {
    if (!token) return;
    const generation = sessionEpoch.current.snapshot();
    const rows = await api<Participation[]>('/me/activities', token);
    if (sessionEpoch.current.isCurrent(generation)) setMine(rows);
  }
  async function action(work: () => Promise<void>) {
    // React state updates are asynchronous. A ref blocks a second tap immediately.
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    const generation = sessionEpoch.current.snapshot();
    setBusy(true);
    try { await work(); }
    catch (err) {
      if (sessionEpoch.current.isCurrent(generation)) {
        Alert.alert('ActivityMap', err instanceof Error ? err.message : 'Request failed');
      }
    } finally {
      if (sessionEpoch.current.isCurrent(generation)) {
        actionInFlight.current = false; setBusy(false);
      }
    }
  }
  // Fetch discovery again after returning from the background: other organizers
  // may have published/cancelled events while the app was suspended.
  // Ignore responses from an obsolete foreground cycle.
  useEffect(() => {
    if (!isForeground) return;
    let active = true;
    const ticket=exploreRead312.current.begin();
    void api<Activity[]>('/activities')
      .then(rows => {
        if (!active||!exploreRead312.current.isCurrent(ticket)) return;
        if(!Array.isArray(rows))throw Error('Activities list is unavailable.');
        setItems(rows);
        setConnection(previous => previous === 'Unable to load activities. Tap Refresh.' ? '' : previous);
      })
      .catch(() => {
        if (active&&exploreRead312.current.isCurrent(ticket)) setConnection('Unable to load activities. Tap Refresh.');
      });
    return () => { active = false; };
  }, [isForeground]);
  useEffect(() => {
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    if (!token) { setUserId(undefined); setDisplayName(null); setUsername(null); setSocialProfile(null); return; }
    void api<{ id: string; display_name?: string | null; username?: string | null }>('/me', token)
      .then(profile => {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setUserId(profile.id); setDisplayName(profile.display_name?.trim() || null);
          setUsername(profile.username || null);
        }
      })
      .catch(() => { if (active && sessionEpoch.current.isCurrent(generation)) setConnection('Unable to verify account profile.'); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    if (!token) { setMine([]); return; }
    void api<Participation[]>('/me/activities', token)
      .then(rows => { if (active && sessionEpoch.current.isCurrent(generation)) setMine(rows); })
      .catch(() => { if (active && sessionEpoch.current.isCurrent(generation)) setConnection('Unable to load joined activities. Tap Refresh.'); });
    return () => { active = false; };
  }, [token]);

  // Owner-private social settings: never mix old account data into a new session.
  useEffect(() => {
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    const ticket318=socialRead318.current.begin();
    if (!token || !userId) { setSocialProfile(null); return; }
    void api<SocialProfile>('/me/social-profile', token)
      .then(profile => {
        if (active && sessionEpoch.current.isCurrent(generation) && socialRead318.current.isCurrent(ticket318)) setSocialProfile(profile);
      }).catch(() => {
        if (active && sessionEpoch.current.isCurrent(generation) && socialRead318.current.isCurrent(ticket318)) {
          setConnection('Unable to load About me. Check the social profile service.');
        }
      });
    return () => { active = false; };
  }, [token, userId]);

  // Social Requests v38.0: metadata-only incoming count from authenticated
  // /me/friends. Poll only while foregrounded, never in the background.
  // Null denotes unknown after network/validation errors, never a false zero.
  useEffect(() => {
    setIncomingFriendRequests(null);
    if (!token || !userId || !isForeground) return;
    let active = true;
    let inFlight = false;
    const generation = sessionEpoch.current.snapshot();
    async function refreshFriendRequests() {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await api<unknown>('/me/friends', token);
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setIncomingFriendRequests(incomingFriendRequestCount(response));
        }
      } catch {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setIncomingFriendRequests(null);
        }
      } finally { inFlight = false; }
    }
    void refreshFriendRequests();
    const timer = setInterval(() => { void refreshFriendRequests(); }, 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [token, userId, isForeground, friendRequestsRefreshTick]);

  // Chat inbox includes both joined activities and the caller's own organized
  // events. Fetch only on its tab while foregrounded; do not enumerate other
  // users' events or download message bodies for the inbox.
  useEffect(() => {
    if (!token || !userId || !isForeground || screen !== 'chats') return;
    let active = true;
    let inFlight = false;
    const generation = sessionEpoch.current.snapshot();
    async function refreshInbox() {
      if (inFlight) return;
      inFlight = true;
      setInboxLoading(true);
      try {
        const [organized, joinedRows] = await Promise.all([
          api<Activity[]>('/me/organized', token),
          api<Participation[]>('/me/activities', token),
        ]);
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setOrganizedChats(organized);
          setMine(joinedRows);
          setInboxError('');
        }
      } catch {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setInboxError('Unable to refresh the chat list. Showing the last loaded chats.');
        }
      } finally {
        if (active) setInboxLoading(false);
        inFlight = false;
      }
    }
    void refreshInbox();
    const timer = setInterval(() => { void refreshInbox(); }, 30_000);
    return () => { active = false; clearInterval(timer); };
  }, [token, userId, screen, isForeground, inboxRefreshTick]);

  useEffect(() => {
    // Never render previously cached organizer events when switching accounts.
    setOrganizedChats([]); setCalendarOrganizedFor(null); setCalendarDay63(null);
  }, [userId]);

  // My Calendar v46.0: refresh organizer-owned rows using the existing
  // authorized endpoint when opening My Events or the dedicated Calendar tab.
  // Do not depend on visiting Chats.
  useEffect(() => {
    if (!token || !userId || !isForeground || (screen !== 'joined' && screen !== 'calendar')) return;
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    void api<Activity[]>('/me/organized', token).then(rows => {
      if (active && sessionEpoch.current.isCurrent(generation) && Array.isArray(rows)) {
        setOrganizedChats(rows); setCalendarOrganizedFor(userId);
      }
    }).catch(() => { /* Keep the last verified list; never invent activities. */ });
    return () => { active = false; };
  }, [token, userId, isForeground, screen]);

  // One authenticated inbox feed powers the Chats tab and in-app DM badges.
  // No background polling, persistent plaintext storage or cross-account cache.
  useEffect(() => {
    setDirectInboxRows([]);
    setDirectInboxError('');
    setDirectInboxLoading(true);
  }, [userId]);

  useEffect(() => {
    if (!token || !userId || !isForeground) return;
    let active = true;
    let inFlight = false;
    const generation = sessionEpoch.current.snapshot();
    async function refreshDirectInbox() {
      if (inFlight) return;
      inFlight = true;
      setDirectInboxLoading(true);
      try {
        const result = await api<unknown>('/me/direct-messages', token);
        if (!Array.isArray(result)) throw new Error('Invalid private inbox response');
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setDirectInboxRows(result.filter(validDirectInbox));
          setDirectInboxError('');
        }
      } catch {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          // Network errors must not falsely claim messages were read.
          setDirectInboxError('Unable to refresh private chats. Showing last known conversations.');
        }
      } finally {
        inFlight = false;
        if (active && sessionEpoch.current.isCurrent(generation)) setDirectInboxLoading(false);
      }
    }
    void refreshDirectInbox();
    const timer = setInterval(() => { void refreshDirectInbox(); }, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [token, userId, isForeground, directInboxRefreshTick]);

  // Read watermarks are device-local, scoped to this verified account and
  // stored separately from authentication credentials.
  useEffect(() => {
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    setReadMarkers(null); setIncomingEvents([]);
    if (!userId) return () => { active = false; };
    void readTracker.current.load(userId).then(value => {
      if (active && sessionEpoch.current.isCurrent(generation)) setReadMarkers(value);
    }).catch(() => {
      if (active && sessionEpoch.current.isCurrent(generation)) {
        // Secure storage can be unavailable in a dev environment; badges work
        // in memory for this session but cannot promise restart persistence.
        setReadMarkers({ baseline: new Date().toISOString(), reads: {} });
        setConnection('Unread markers are not available in secure storage on this device.');
      }
    });
    return () => { active = false; };
  }, [userId]);

  // Poll lightweight RLS-scoped message metadata only while the app is open.
  // No message body or sensitive account information is fetched for badges.
  useEffect(() => {
    if (!token || !userId || !readMarkers || !isForeground) return;
    let active = true;
    let failures117 = 0;
    let nextTimer117: ReturnType<typeof setTimeout> | undefined;
    const generation = sessionEpoch.current.snapshot();
    async function poll() {
      if (!active) return;
      try {
        const rows = await api<IncomingChatEvent[]>('/me/chat-notifications', token);
        const verified117 = verifiedIncomingNotifications117(rows);
        if (!active || !sessionEpoch.current.isCurrent(generation)) return;
        setIncomingEvents(verified117);
        failures117 = 0;
      } catch {
        // A temporary 503 must not erase the last verified unread counts or
        // poll repeatedly at full speed. No fake zero or user-facing secret.
        if (!active || !sessionEpoch.current.isCurrent(generation)) return;
        failures117 = Math.min(3, failures117 + 1);
      } finally {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          nextTimer117 = setTimeout(() => { void poll(); },
            nextNotificationPollDelay117(failures117));
        }
      }
    }
    void poll();
    return () => { active = false; if (nextTimer117) clearTimeout(nextTimer117); };
  }, [token, userId, readMarkers?.baseline, isForeground]);

  // Only messages ACTUALLY loaded in an open chat are marked read. Opening
  // details or browsing the map never clears someone else's unread messages.
  useEffect(() => {
    if (!chatOpen || !selected || !userId || !readMarkers || !isForeground) return;
    const latest = messages.filter(message => message.sender_id !== userId)
      .map(message => message.sent_at)
      .filter(value => Number.isFinite(Date.parse(value)))
      .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
    if (!latest) return;
    const seen = readMarkers.reads[selected.id] ?? readMarkers.baseline;
    if (Date.parse(latest) <= Date.parse(seen)) return;
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    void readTracker.current.markRead(userId, selected.id, latest).then(updated => {
      if (active && sessionEpoch.current.isCurrent(generation)) setReadMarkers(updated);
    }).catch(() => {
      if (active && sessionEpoch.current.isCurrent(generation)) {
        setConnection('Unable to save chat read position on this device.');
      }
    });
    return () => { active = false; };
  }, [chatOpen, selected?.id, userId, messages, readMarkers, isForeground]);

  // Rotate the short-lived JWT before expiry. Access tokens remain in memory;
  // each new refresh token replaces the previous one in native secure storage.
  // Offline refresh failures are retried without deleting saved credentials.
  useEffect(() => {
    if (!token || !refreshToken || !sessionExpiresAt || !isForeground) return;
    let cancelled = false;
    const generation = sessionEpoch.current.snapshot();
    const delay=nextRefreshDelay326(Date.now(),sessionExpiresAt,sessionRetryAt326);
    const captured=activeRefresh311.current;
    const timeout = setTimeout(() => {
      if(cancelled||activeRefresh311.current!==captured)return;
      void rotateActiveSession311(generation)
        .catch(reason => {
          if (cancelled || !sessionEpoch.current.isCurrent(generation) || activeRefresh311.current!==captured) return;
          if (isSessionRejected326(reason)) {
            void expireSession(captured?.email??email);
            Alert.alert('Session ended', 'Your saved login expired. Choose another saved account or sign in with your password.');
          } else {
            setConnection('Connection unavailable; retrying session refresh shortly.');
            sessionFailures326.current+=1;
            setSessionRetryAt326(Date.now()+refreshRetryDelay326(sessionFailures326.current,reason));
          }
        });
    }, delay);
    return () => { cancelled = true; clearTimeout(timeout); };
  }, [token, refreshToken, sessionExpiresAt,sessionRetryAt326,isForeground]);

  // A refreshed JWT is still the same user's session. Keep an in-progress
  // chat message through refresh and temporary navigation to Organize.
  // Clear per-activity state only when the selected event changes.
  useEffect(() => {
    setMembership(null); setMembershipReady(false); setChat(null); setMessages([]); setChatOpen(false);
  }, [selected?.id]);

  selectedEventId.current = selected?.id ?? null;
  const participationScope310=[selected?.id??'',userId??'',token??'',screen,isForeground?'foreground':'background'].join('|');
  const participationOwner310=useRef({scope:participationScope310,revision:0});
  participationOwner310.current=nextGroupSendOwner202(participationOwner310.current,participationScope310);
  const participationRevision310=participationOwner310.current.revision;
  const participationContext310=useRef({selected,membership,membershipReady,token,userId,isForeground});
  participationContext310.current={selected,membership,membershipReady,token,userId,isForeground};
  const participationPending310=useRef<{eventId:string;generation:number}|null>(null);
  const groupWindowOpen309=useGroupWindow309(selected,isForeground);
  const joinedWindowOpen309=useGroupWindow309(joinedChatActivity,isForeground);
  // Group sticker/GIF sends can resolve after closing and reopening the
  // same activity. The session revision distinguishes even A -> closed -> A.
  const chatMediaScope211=[
    selected?.id??'',userId??'',token??'',chatOpen?'open':'closed',
    isForeground?'foreground':'background',chat?.status??'',groupWindowOpen309?'live':'expired',
  ].join('|');
  const chatMediaOwner211=useRef({scope:chatMediaScope211,revision:0});
  chatMediaOwner211.current=nextGroupSendOwner202(chatMediaOwner211.current,chatMediaScope211);
  // A standalone My Events group may differ from the Explore selection.
  // An A-B-A transition or app background invalidates its preflight.
  const joinedForwardScope231=[
    joinedChatActivity?.id??'',userId??'',token??'',
    isForeground?'foreground':'background',joinedWindowOpen309?'live':'expired',
  ].join('|');
  const joinedForwardOwner231=useRef({scope:joinedForwardScope231,revision:0});
  joinedForwardOwner231.current=nextGroupSendOwner202(joinedForwardOwner231.current,joinedForwardScope231);
  // Closing and reopening the SAME activity is a new chat authorization
  // session, not a continuation of the previous history GET.
  const historyScope221=[selected?.id??'',userId??'',token??'',screen,
    chatOpen?'open':'closed',isForeground?'foreground':'background',groupWindowOpen309?'live':'expired'].join('|');
  const historyClock221=useRef<GroupHistoryClock221>({
    scope:historyScope221,revision:0,lastStarted:0,lastApplied:0,writeBarrier:0,
  });
  historyClock221.current=nextGroupHistoryScope221(historyClock221.current,historyScope221);
  // Only a fully authenticated chat-access + history response authorizes
  // writes in this precise foreground/open/account epoch. The revision
  // changes immediately on background, chat reopen and group switching.
  const verifiedGroupHistoryRevision229=useRef<number|null>(null);
  const verifiedChat229=chat&&isVerifiedChatEpoch229(
    verifiedGroupHistoryRevision229.current,historyClock221.current.revision)
    ?chat:pauseGroupChatUntilVerified227(chat);
  // Auth status and history must share the SAME verified epoch. While a
  // different account, event, token, or reopened chat awaits new permission,
  // keep old plaintext out of the rendered group history entirely.
  const verifiedGroupRows277=verifiedGroupMessages277(
    messages,verifiedGroupHistoryRevision229.current,
    historyClock221.current.revision,
    !!token&&!!userId&&!!selected&&chatOpen&&isForeground&&groupWindowOpen309);
  function canWriteCurrentGroup229():boolean{
    return !!token&&!!userId&&!!selected&&chatOpen&&isForeground&&
      chatWindowOpen119(selected,Date.now())&&chat?.status==='ACTIVE'&&isVerifiedChatEpoch229(
        verifiedGroupHistoryRevision229.current,historyClock221.current.revision);
  }
  function startHistoryRead221():GroupHistoryTicket221{
    const value=beginGroupHistoryRead221(historyClock221.current);
    historyClock221.current=value.clock;return value.ticket;
  }
  function applyHistoryRead221(ticket:GroupHistoryTicket221,rows:Message[]):boolean{
    const before=historyClock221.current;
    const after=acceptGroupHistory221(before,ticket);
    if(after===before)return false;
    historyClock221.current=after;setMessages(rows);return true;
  }
  function noteHistoryWrite221(){
    historyClock221.current=barrierGroupHistoryWrite221(historyClock221.current);
  }
  function revokeHistory223(){
    historyClock221.current=revokeGroupHistory223(historyClock221.current);
    verifiedGroupHistoryRevision229.current=null;
  }
  // Mask expired history during render; invalidate callbacks and clear the
  // in-memory timeline before returning to the activity details screen.
  useEffect(()=>{
    if(!selected||groupWindowOpen309)return;
    revokeHistory223();
    setMessages([]);setChat(null);setChatOpen(false);
    setChatMembersIntent67(false);
    if(chatOpen)setForwardText(null);
  },[selected?.id,groupWindowOpen309]);
  useEffect(()=>{
    if(joinedChatActivity&&!joinedWindowOpen309)setForwardText(null);
  },[joinedChatActivity?.id,joinedWindowOpen309]);
  function openExploreChat227(){
    if(!selected||!token||!userId||!chat||!isForeground||!chatWindowOpen119(selected,Date.now()))return;
    // A previous ACTIVE status is never authority to SEND after reopening.
    // Preserve previously verified bubbles as read-only while a fresh
    // authenticated access check is dispatched immediately.
    revokeHistory223();
    setChat(previous=>pauseGroupChatUntilVerified227(previous));
    setChatOpen(true);
  }

  // Reset the one-shot People deep link whenever the chat closes or the
  // selected activity changes. It must never follow another account or event.
  useEffect(() => {
    if(!chatOpen) setChatMembersIntent67(false);
  }, [chatOpen,selected?.id]);

  // Poll the displayed activity so hardware confirmation becomes visible in the app.
  // Cleanup prevents responses for the previous account/event from overwriting the current view.
  useEffect(() => {
    if (!token || !selected || (screen !== 'explore' && !chatOpen) || !isForeground) return;
    let active = true;
    let inFlight = false;
    const generation = sessionEpoch.current.snapshot();
    const id = selected.id;
    function handleChatRefreshFailure225(reason:unknown,historyRevision226:number) {
      // Even if the activity ID is unchanged, closing/reopening this chat,
      // leaving the event or revoking access starts a different auth epoch.
      if(historyClock221.current.revision!==historyRevision226)return;
      // A transient outage must immediately expire previous write authority,
      // even before React commits the downgraded read-only status.
      verifiedGroupHistoryRevision229.current=null;
      // Known permission denial is authoritative. A timeout/503 is not.
      // Only previously authorized messages may remain, and sending is paused.
      if(groupRefreshDenied225(reason)){
        revokeHistory223();
        setChat(null);setMessages([]);
      }else{
        setChat(previous=>
          historyClock221.current.revision===historyRevision226
            ?readOnlyAfterGroupRefreshFailure225(previous):previous);
      }
    }
    async function refresh() {
      if (inFlight || (participationPending310.current?.eventId===id && participationPending310.current.generation===generation)) return;
      inFlight = true;
      const historyRevision226=historyClock221.current.revision;
      try {
        const [p, details] = await Promise.all([
          api<Participation | null>(`/activities/${id}/participation`, token),
          api<Activity>(`/activities/${id}`, token),
        ]);
        if (!active || !sessionEpoch.current.isCurrent(generation) ||
            selectedEventId.current!==id ||
            historyClock221.current.revision!==historyRevision226) return;
        setMembership(p); setMembershipReady(true); setSelected(details); setConnection('');
        // Keep the Explore list in sync with changes observed in a selected event.
        setItems(previous => previous.map(item => item.id === details.id ? details : item));
        // Use the refreshed event, not a stale card, before requesting history.
        if(!chatWindowOpen119(details,Date.now())){
          revokeHistory223();setChat(null);setMessages([]);setChatOpen(false);
          if(chatOpen)setForwardText(null);
          return;
        }
        try {
          const access = await api<Chat>(`/activities/${id}/chat-access`, token);
          if (!active || !sessionEpoch.current.isCurrent(generation) ||
              selectedEventId.current!==id ||
              historyClock221.current.revision!==historyRevision226) return;
          if(!chatWindowOpen119(details,Date.now()))return;
          const ticket221=startHistoryRead221();
          const rows = await api<Message[]>(`/activities/${id}/messages`, token);
          if(!access||!['ACTIVE','READ_ONLY'].includes(access.status)||!Array.isArray(rows))
            throw Error('Invalid verified chat response.');
          if (active && sessionEpoch.current.isCurrent(generation) &&
              selectedEventId.current===id &&
              historyClock221.current.revision===historyRevision226 &&
              chatWindowOpen119(details,Date.now())) {
            // Mark the verified epoch only after BOTH responses were validated.
            // Message GET ordering is independent, but permission must belong
            // to the current open/foreground chat before enabling composer.
            // A GET made obsolete by a newer local write must NOT authorize
            // presentation of older rows or re-enable an ACTIVE composer.
            if(applyHistoryRead221(ticket221,rows)){
              verifiedGroupHistoryRevision229.current=historyRevision226;
              setChat(previous=>historyClock221.current.revision===historyRevision226
                ?access:previous);
            }
          }
        } catch (reason) {
          if (active && sessionEpoch.current.isCurrent(generation) &&
              selectedEventId.current===id &&
              historyClock221.current.revision===historyRevision226) {
            handleChatRefreshFailure225(reason,historyRevision226);
          }
        }
      } catch (reason) {
        if (active && sessionEpoch.current.isCurrent(generation) &&
            selectedEventId.current===id &&
            historyClock221.current.revision===historyRevision226) {
          setConnection(groupRefreshDenied225(reason)
            ? 'Activity access is unavailable.'
            : 'Connection unavailable. Status may be out of date.');
          handleChatRefreshFailure225(reason,historyRevision226);
        }
      }
      finally { inFlight = false; }
    }
    void refresh();
    const timer = setInterval(() => { void refresh(); }, 2000);
    return () => { active = false; clearInterval(timer); };
  }, [token, selected?.id, screen, chatOpen, isForeground, chatRetryTick242]);

  function clearLiveAccount() {
    sessionEpoch.current.invalidate();
    activeRefresh311.current=null;
    sessionFailures326.current=0;setSessionRetryAt326(undefined);
    clearPrivateSurfaces311();
    revokeHistory223();
    actionInFlight.current = false;
    setBusy(false);
    setConnection('');
    setToken(undefined); setUserId(undefined); setDisplayName(null); setUsername(null); setSocialProfile(null); setRefreshToken(undefined); setSessionExpiresAt(undefined);
    setFavoriteIds([]);setFavoriteLoadedFor(null);setFavoriteError('');setFavoritesOnly(false);
    setReadMarkers(null); setIncomingEvents([]);
    setEmail(''); setName(''); setPassword(''); setSelected(null); setMine([]); setMembership(null); setChat(null); setMessages([]); setChatOpen(false);
    setJoinedChatActivity(null);setGroupChatReturn99(null);
    setDirectPeer(null);setDirectReturn88(null);
    setDirectInboxRows([]); setDirectInboxError('');
    setJoinedChatOrigin('joined'); setOrganizedChats([]); setInboxError('');
    setCalendarCreateIntent55(null);
    setAuthMode('signin');
    setGuestExplore298(false);setPasswordVisible298(false);setRegistrationUsername('');
    setScreen('explore');
  }

  async function switchAccount() {
    // Explicit account switching keeps the saved refresh tokens encrypted,
    // but clears the active bearer token and all account-scoped UI immediately.
    clearLiveAccount();
    setSwitchingAccount(true);
    try {
      await sessionVault.current.clear();
      setQuickEmails(await quickVault.current.listEmails());
    } catch {
      Alert.alert('ActivityMap', 'Could not clear the active session securely. Try again.');
    } finally {
      setSwitchingAccount(false);
    }
  }

  function logout() {
    // Full sign-out is distinct from switching: remove EVERY locally saved
    // login token so the next person with the phone cannot sign in as them.
    // Clear temporary plaintext failed-draft recovery *synchronously*, before
    // React schedules the account UI teardown; late device failures cannot
    // re-create it. Encrypted persisted drafts remain scoped to the account.
    chatDraftVault106.discardVolatileDrafts259();
    clearLiveAccount();
    setQuickEmails([]);
    setSwitchingAccount(true);
    void Promise.all([sessionVault.current.clear(), quickVault.current.clear()])
      .catch(() => {
        Alert.alert('Sign-out storage warning',
          'Some saved credentials could not be erased. Retry Sign out when secure storage is available.');
      }).finally(() => setSwitchingAccount(false));
  }

  async function expireSession(expiredEmail: string) {
    // A single expired account must not delete other deliberately saved
    // testing accounts. Only explicit full Sign out forgets every account.
    // Expired credentials also revoke unsaved in-memory plaintext recovery.
    chatDraftVault106.discardVolatileDrafts259();
    clearLiveAccount();
    setSwitchingAccount(true);
    try {
      await sessionVault.current.clear();
      const emails = await quickVault.current.forget(expiredEmail);
      setQuickEmails(emails);
    } catch {
      setConnection('Saved credentials could not be cleared. Please try Sign out.');
    } finally {
      setSwitchingAccount(false);
    }
  }

  function signInWithSavedAccount(savedEmail: string) {
    const generation=sessionEpoch.current.snapshot();
    void action(async () => {
      const saved = await quickVault.current.get(savedEmail);
      if(!sessionEpoch.current.isCurrent(generation))return;
      if (!saved) throw new Error('This account is no longer saved on this device.');
      setEmail(saved.email);
      try {
        const renewed = await api<AuthSession>('/auth/refresh', undefined, 'POST',
          { refresh_token: saved.refreshToken });
        if(!sessionEpoch.current.isCurrent(generation))return;
        acceptSession(renewed, true, saved.email);
        setPassword('');
      } catch (reason) {
        if(!sessionEpoch.current.isCurrent(generation))return;
        if (isSessionRejected326(reason)) {
          const emails = await quickVault.current.forget(saved.email);
          if(!sessionEpoch.current.isCurrent(generation))return;
          setQuickEmails(emails);
          throw new Error('This saved login expired. Use your password once to sign in again.');
        }
        throw reason;
      }
    });
  }
  const favoriteReady=!!userId&&favoriteLoadedFor===userId;
  const liveDiscoverable=filterDiscoverableActivities(items,'','',discoveryNow);
  const unavailableFavorites=favoriteReady
    ?countUnavailableFavorites(favoriteIds,liveDiscoverable):0;
  const visible = filterFavoriteActivities(
    filterDiscoverableActivities(items, category, search, discoveryNow),
    favoriteReady?favoriteIds:[],favoritesOnly);
  // Search v20.0 and Explore Filters v24.0 use the same authorized, time-valid list.
  // Compact Filters v25.0 keeps selected filters visible even when controls are folded.
  const compactFilterSummary = summarizeExploreFilters(timeFilter, registrationOpenOnly, exploreSortMode);
  const chronologicalResults = sortExploreActivities(filterExploreTime(visible, timeFilter, discoveryNow));
  const exploreResults = sortExploreResults(
    rankExploreSearch(
      filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow), search),
    exploreSortMode);
  const quickMatches = search.trim().length >= 2 ? exploreResults.slice(0, 3) : [];
  // Map v21.0: never focus a hidden/expired/filtered event or invalid coordinates.
  const focusedMapActivity = findVisibleMapFocus(exploreResults, mapFocusId);
  // v93 uses the same truthful fact model as public Explore cards.
  const focusedMapFacts93 = focusedMapActivity
    ? activityCardFacts89(focusedMapActivity, discoveryNow) : null;
  // Pin Browser v40.0: only cycle through currently visible, valid map pins.
  const focusedPinPosition = mapPinPosition(exploreResults, mapFocusId);
  const quickMapPage91 = mapQuickPage91(exploreResults, mapFocusId);
  // Map v22.0: fit only pins from the same filtered, authorized Explore results.
  const visibleMapViewport = viewportForVisibleActivities(exploreResults);
  const visiblePinCount = exploreResults.filter(hasValidActivityCoordinates).length;
  const focusedMapRegion = focusedMapActivity
    ? regionForActivity(focusedMapActivity) ?? CAMPUS_MAP_REGION
    : CAMPUS_MAP_REGION;
  useEffect(() => {
    if (mapFocusId && !focusedMapActivity) {
      setMapFocusId(null);
      // Filters may remove the selected pin while the map stays mounted.
      if (exploreMode === 'map' && mapIsReady) exploreMapRef.current?.animateToRegion(CAMPUS_MAP_REGION, 350);
    }
  }, [mapFocusId, focusedMapActivity, exploreMode, mapIsReady]);
  useEffect(() => {
    if (exploreMode !== 'map' || !mapIsReady || !focusedMapActivity) return;
    const target = regionForActivity(focusedMapActivity);
    if (target) exploreMapRef.current?.animateToRegion(target, 350);
  }, [exploreMode, mapIsReady, focusedMapActivity?.id, focusedMapActivity?.latitude, focusedMapActivity?.longitude]);
  function showActivityOnMap(activity: Activity) {
    if (!findVisibleMapFocus(exploreResults, activity.id)) {
      Alert.alert('Map unavailable', 'This activity has no valid map location.');
      return;
    }
    pendingMapScroll.current = exploreMode !== 'map';
    setMapFocusId(activity.id);
    setExploreMode('map');
  }
  function browseMapPin(direction: -1 | 1) {
    // Map Quick Actions v41.0: start browsing without tapping tiny native pins.
    const id = relativeMapPinId(exploreResults, mapFocusId, direction);
    if (id) setMapFocusId(id);
  }
  function jumpMapPickerPage92(direction: -1 | 1) {
    // v92: page buttons choose the first verified pin on an adjacent page;
    // no wrap, auto-join, navigation away, or unfiltered map lookup.
    const id = mapPickerPageTarget92(exploreResults, mapFocusId, direction);
    if (id) setMapFocusId(id);
  }
  function showFocusedInList93() {
    const target=mapListTarget93(exploreResults,mapFocusId);
    if(!target)return;
    // Ensure events beyond the first 20 are in the List; the selected
    // result also receives a visible shortcut above the list cards.
    setVisibleLimit(current=>Math.max(current,target.visibleLimit));
    pendingListScroll93.current=true;
    setExploreMode('list');
  }
  function setCategory(next:string) {
    if(next!==category){
      setCategoryValue(next);
      setMapFocusId(null);
      setVisibleLimit(20);
      categoryFitPending.current=true;
    }
  }
  useEffect(()=>{
    if(!categoryFitPending.current || exploreMode!=='map' || screen!=='explore' || !mapIsReady || !exploreMapRef.current)return;
    if(focusedMapActivity){categoryFitPending.current=false;return;}
    if(mapFocusId || visibleMapViewport.kind==='empty')return;
    categoryFitPending.current=false;
    showAllVisiblePins();
  },[category,exploreMode,screen,mapIsReady,mapFocusId,focusedMapActivity,visibleMapViewport]);
  function showAllVisiblePins() {
    // A cancelled/expired/filtered activity never enters this current viewport.
    if (!mapIsReady || !exploreMapRef.current || visibleMapViewport.kind === 'empty') return;
    setMapFocusId(null); // Remove v21.0 highlight and focused-details banner.
    if (visibleMapViewport.kind === 'single') {
      exploreMapRef.current.animateToRegion(visibleMapViewport.region, 350);
    } else {
      exploreMapRef.current.fitToCoordinates(visibleMapViewport.coordinates, {
        edgePadding: { top: 48, right: 48, bottom: 48, left: 48 },
        animated: true,
      });
    }
  }
  useEffect(() => {
    if (exploreMode !== 'map' || screen !== 'explore' || selected || directPeer || joinedChatActivity || chatOpen) setMapIsReady(false);
  }, [exploreMode,screen,selected?.id,directPeer?.user_id,joinedChatActivity?.id,chatOpen]);
  const availableCategories = availableCategories340(liveDiscoverable);
  // v109 category counts are real, public discovery records (before search,
  // date and joinability filters); these are discoverable, not guaranteed spots.
  const categoryTotals109=categoryCounts109(liveDiscoverable);
  const unreadCounts = unreadByActivity(incomingEvents, readMarkers);
  const allUnread = unreadCount(unreadCounts);
  const directUnread = directUnreadTotal(directInboxRows);
  const combinedUnread = allUnread + directUnread;
  const inboxRows = buildChatInbox(mine, organizedChats, incomingEvents, unreadCounts, discoveryNow);
  const profileSummary = profileActivitySummary(mine, discoveryNow);
  const joinedIds = new Set(mine.map(row => row.activity_id));
  const joinedUnread = Object.entries(unreadCounts)
    .filter(([id]) => joinedIds.has(id)).reduce((sum, [, count]) => sum + count, 0);
  const organizerUnread = allUnread - joinedUnread;
  const muteReady=muteLoaded&&muteForAccount===userId;
  const newMessageActivity = muteReady ? firstUnmutedGroup(unreadCounts,mutedKeys) : undefined;
  const newDirectMessage = muteReady ? firstUnmutedPrivate(directInboxRows,mutedKeys) : undefined;
  const bannerGroupUnread = muteReady ? unmutedGroupCount(unreadCounts,mutedKeys) : 0;
  const bannerDirectUnread = muteReady ? unmutedPrivateCount(directInboxRows,mutedKeys) : 0;
  // The organizer callback must retain the account generation of this render,
  // not capture a newer generation after an old request eventually finishes.
  const renderedGeneration = sessionEpoch.current.snapshot();

  async function saveProfileName(value: string): Promise<void> {
    if(!sessionEpoch.current.isCurrent(renderedGeneration))throw Error('Account changed. Reopen your profile.');
    if (!token || !refreshToken || !userId) throw new Error('Sign in before updating your profile.');
    if (actionInFlight.current) throw new Error('Finish the current action and retry.');
    const generation = sessionEpoch.current.snapshot();
    actionInFlight.current = true;
    setBusy(true);
    try {
      const updated = await api<{ id: string; display_name: string }>('/me', token, 'PUT',
        { display_name: value });
      if (!sessionEpoch.current.isCurrent(generation) || updated.id !== userId) {
        throw new Error('Account changed. Reopen your profile.');
      }
      setDisplayName(updated.display_name);
      // New sender names are snapshotted from JWT user_metadata at send time.
      // Rotate after editing to update that claim without requiring re-login.
      try {
        await rotateActiveSession311(generation);
      } catch {
        if (sessionEpoch.current.isCurrent(generation)) {
          setConnection('Name saved. Sign in again if the chat still shows your previous name.');
        }
      }
    } finally {
      if (sessionEpoch.current.isCurrent(generation)) {
        actionInFlight.current = false;
        setBusy(false);
      }
    }
  }

  async function saveUsername(value: string): Promise<void> {
    if(!sessionEpoch.current.isCurrent(renderedGeneration))throw Error('Account changed. Reopen your profile.');
    if (!token || !userId) throw new Error('Sign in to set your username.');
    const generation = sessionEpoch.current.snapshot();
    const result = await api<{username: string}>('/me/username', token, 'PUT',
      { username: value });
    if (!sessionEpoch.current.isCurrent(generation)) throw new Error('Account changed. Try again.');
    setUsername(result.username);
  }

  async function saveSocialProfile(value: SocialProfileUpdate): Promise<void> {
    if(!sessionEpoch.current.isCurrent(renderedGeneration))throw Error('Account changed. Reopen your profile.');
    if (!token || !userId) throw new Error('Sign in before changing About me.');
    const generation = sessionEpoch.current.snapshot();
    const ticket=profileWrite318.current.acquire(generation);
    if(!ticket)throw Error('Finish the current profile update first.');
    try{
      const saved = await api<SocialProfile>('/me/social-profile', token, 'PUT', value);
      if (!sessionEpoch.current.isCurrent(generation)) {
        throw new Error('Account changed. Reopen your profile.');
      }
      socialRead318.current.begin();
      setSocialProfile(saved);
    }finally{profileWrite318.current.release(ticket);}
  }

  async function uploadProfilePhoto(base64: string): Promise<void> {
    if(!sessionEpoch.current.isCurrent(renderedGeneration))throw Error('Account changed. Reopen your profile.');
    if (!token || !userId) throw new Error('Sign in before uploading a photo.');
    const generation = sessionEpoch.current.snapshot();
    const ticket=profileWrite318.current.acquire(generation);
    if(!ticket)throw Error('Finish the current profile update first.');
    try{
      const saved = await api<{ avatar_version: number; avatar_is_shared: boolean }>(
        '/me/avatar', token, 'POST', { base64 });
      if (!sessionEpoch.current.isCurrent(generation)) {
        throw new Error('Account changed. Reopen your profile.');
      }
      socialRead318.current.begin();
      setSocialProfile(previous => previous ? {
        ...previous, avatar_version: saved.avatar_version,
        avatar_is_shared: saved.avatar_is_shared,
      } : null);
    }finally{profileWrite318.current.release(ticket);}
  }

  async function deleteProfilePhoto(): Promise<void> {
    if(!sessionEpoch.current.isCurrent(renderedGeneration))throw Error('Account changed. Reopen your profile.');
    if (!token || !userId) throw new Error('Sign in before removing a photo.');
    const generation = sessionEpoch.current.snapshot();
    const ticket=profileWrite318.current.acquire(generation);
    if(!ticket)throw Error('Finish the current profile update first.');
    try{
      await api('/me/avatar', token, 'DELETE');
      if (!sessionEpoch.current.isCurrent(generation)) {
        throw new Error('Account changed. Reopen your profile.');
      }
      socialRead318.current.begin();
      setSocialProfile(previous => previous ? {
        ...previous, avatar_version: 0, avatar_is_shared: false,
      } : null);
    }finally{profileWrite318.current.release(ticket);}
  }

  function openChatFromInbox(row: InboxRow) {
    const activity = organizedChats.find(item => item.id === row.activity.id) ??
      mine.find(item => item.activity_id === row.activity.id)?.activity;
    if (!activity) return;
    if (!token || !userId || !isForeground || !chatWindowOpen119(activity, Date.now())) return;
    setJoinedChatOrigin('chats');
    setJoinedChatActivity(activity);
  }

  function markJoinedChatRead(activityId: string, newestIncomingAt: string) {
    if (!userId) return;
    const generation = sessionEpoch.current.snapshot();
    void readTracker.current.markRead(userId, activityId, newestIncomingAt)
      .then(updated => {
        if (sessionEpoch.current.isCurrent(generation)) setReadMarkers(updated);
      })
      .catch(() => {
        if (sessionEpoch.current.isCurrent(generation)) {
          setConnection('Unable to save the read position for this chat.');
        }
      });
  }

  async function sendChatMessage(content: string, replyToId?: string): Promise<Message> {
    const text = content.trim();
    if (!token || !selected || chat?.status !== 'ACTIVE' || !userId || !text ||
        !canWriteCurrentGroup229()) {
      throw new Error('Chat is not currently writable.');
    }
    const eventId = selected.id;
    const generation = sessionEpoch.current.snapshot();
    const historyRevision221=historyClock221.current.revision;
    // Each request freezes its own content and reply target. No global
    // actionInFlight lock: typing a second message must never wait for GET.
    // A 422 reply error is reported as failed, never silently sent as a quote.
    const saved = await api<Message>(`/activities/${eventId}/messages`, token, 'POST',
      replyToId ? { content: text, reply_to_id: replyToId } : { content: text });
    if (!saved?.id) throw new Error('Server did not confirm your message.');
    if (sessionEpoch.current.isCurrent(generation) && selectedEventId.current === eventId &&
        historyClock221.current.revision===historyRevision221) {
      noteHistoryWrite221();
      setMessages(previous => previous.some(message => message.id === saved.id)
        ? previous : [...previous, saved]);
    }
    return saved;
  }

  async function editChatMessage(messageId:string,content:string):Promise<Message>{
    if(!token||!selected||!userId||chat?.status!=='ACTIVE'||!canWriteCurrentGroup229())throw Error('Chat is not writable.');
    const activityId=selected.id,epoch=sessionEpoch.current.snapshot();
    const historyRevision221=historyClock221.current.revision;
    const saved=await api<Message>(
      `/activities/${activityId}/messages/${encodeURIComponent(messageId)}`,
      token,'PATCH',{content});
    if(!saved?.id||saved.id!==messageId)throw Error('Edit was not confirmed.');
    if(sessionEpoch.current.isCurrent(epoch)&&selectedEventId.current===activityId&&
       historyClock221.current.revision===historyRevision221){
      noteHistoryWrite221();
      setMessages(old=>old.map(row=>row.id===messageId?{...row,...saved}:row));
    }
    return saved;
  }
  async function deleteChatMessage(messageId:string):Promise<Message>{
    if(!token||!selected||!userId||chat?.status!=='ACTIVE'||!canWriteCurrentGroup229())throw Error('Chat is not writable.');
    const activityId=selected.id,epoch=sessionEpoch.current.snapshot();
    const historyRevision221=historyClock221.current.revision;
    const saved=await api<Message>(
      `/activities/${activityId}/messages/${encodeURIComponent(messageId)}`,
      token,'DELETE');
    if(!saved?.id||saved.id!==messageId||!saved.deleted_at)throw Error('Deletion not confirmed.');
    if(sessionEpoch.current.isCurrent(epoch)&&selectedEventId.current===activityId&&
       historyClock221.current.revision===historyRevision221){
      noteHistoryWrite221();
      setMessages(old=>old.map(row=>row.id===messageId?{...row,...saved}:row));
    }
    return saved;
  }
  async function uploadChatMedia(asset: ImagePicker.ImagePickerAsset,stillAuthorized:()=>boolean): Promise<void> {
    if(!token||!userId||!selected||chat?.status!=='ACTIVE'||!canWriteCurrentGroup229())throw Error('Chat is not writable.');
    const activityId=selected.id;
    const generation=sessionEpoch.current.snapshot();
    const historyRevision221=historyClock221.current.revision;
    const revision327=chatMediaOwner211.current.revision;
    const canDispatch327=()=>stillAuthorized()&&sessionEpoch.current.isCurrent(generation)&&
      currentGroupSend202(revision327,chatMediaOwner211.current)&&selectedEventId.current===activityId&&
      historyClock221.current.revision===historyRevision221&&canWriteCurrentGroup229();
    const saved=await uploadGroupMedia<Message>(activityId,token,asset,canDispatch327);
    if(sessionEpoch.current.isCurrent(generation)&&selectedEventId.current===activityId&&
       historyClock221.current.revision===historyRevision221){
      noteHistoryWrite221();
      setMessages(previous=>previous.some(message=>message.id===saved.id)?previous:[...previous,saved]);
    }
  }

  async function sendChatMedia(content: string): Promise<boolean> {
    if(!selected||!chatOpen||!isForeground||!canWriteCurrentGroup229())return false;
    const eventId211=selected.id;
    const revision211=chatMediaOwner211.current.revision;
    const accountEpoch211=sessionEpoch.current.snapshot();
    const isCurrent211=()=>currentGroupSend202(revision211,chatMediaOwner211.current)&&
      sessionEpoch.current.isCurrent(accountEpoch211)&&
      selectedEventId.current===eventId211;
    try{
      await sendChatMessage(content);
      return isCurrent211();
    }catch(reason){
      if(isCurrent211())
        Alert.alert('ActivityMap',reason instanceof Error?reason.message:'Unable to send media.');
      return false;
    }
  }

  async function reactChatMessage(messageId: string, emoji: string, quickAdd245=false): Promise<boolean> {
    if(quickAdd245&&emoji!=='❤️')return false;
    if (!token || !selected || !userId || !isForeground || chat?.status !== 'ACTIVE' ||
        !canWriteCurrentGroup229() || actionInFlight.current) return false;
    let saved = false;
    await action(async () => {
      const eventId = selected.id;
      const generation = sessionEpoch.current.snapshot();
      const historyRevision221=historyClock221.current.revision;
      const stillCurrent=()=>sessionEpoch.current.isCurrent(generation)&&
        selectedEventId.current===eventId&&isForeground&&
        historyClock221.current.revision===historyRevision221;
      saved = await reactionWriteAndRefresh220(
        () => api(`/activities/${eventId}/messages/reactions${quickAdd245?'/quick-heart':''}`, token, 'POST',
          quickAdd245?{message_id:messageId}:{message_id:messageId,emoji}).then(result=>{
            if(!verifiedGroupReactionAck241(result,messageId,emoji)||
               (quickAdd245&&!verifiedQuickHeartAck245(result,messageId)))
              throw new Error('Reaction was not confirmed by the server.');
            if(stillCurrent())noteHistoryWrite221();
            return result;
          }),
        () => {
          const ticket=startHistoryRead221();
          return api<Message[]>(`/activities/${eventId}/messages`, token)
            .then(rows=>({ticket,rows}));
        },
        snapshot=>{applyHistoryRead221(snapshot.ticket,snapshot.rows);},
        stillCurrent,
      );
    });
    return saved;
  }

  async function sendForwardText(target:ForwardTarget,content:string):Promise<void>{
    if(!token||!userId||!isForeground||!validForwardTarget(target))throw Error('Cannot forward while signed out.');
    const verified=userId,session=sessionEpoch.current.snapshot();
    if(target.kind==='group'){
      const eligible=inboxRows.some(row=>row.activity.id===target.id&&
        forwardGroupWritable233(row.activity,Date.now()));
      if(!eligible)throw Error('This activity chat is no longer available.');
      // The visible My Events group takes priority over stale Explore state.
      const visible231=visibleGroupForward231(
        joinedChatActivity?.id??null,selectedEventId.current,chatOpen);
      if(!mayForwardToCurrentGroup228(target.id,
          visible231?.kind==='explore'?visible231.id:null,verifiedChat229?.status??null))
        throw Error('This group is read-only until access is verified.');
      if(needsJoinedForwardPreflight231(target.id,visible231)){
        // JoinedChatPanel alone owns its live access status. Confirm it with
        // the existing authenticated GET before attempting a Forward POST.
        const startedJoinedRevision231=joinedForwardOwner231.current.revision;
        const [freshAccess231,freshRows231]=await Promise.all([
          api<Chat>(`/activities/${encodeURIComponent(target.id)}/chat-access`,token),
          api<Message[]>(`/activities/${encodeURIComponent(target.id)}/messages`,token),
        ]);
        if(!currentGroupSend202(startedJoinedRevision231,joinedForwardOwner231.current)||
           !sessionEpoch.current.isCurrent(session)||userId!==verified||!isForeground)
          throw Error('Forward interrupted by a chat switch. Check the destination first.');
        if(!freshAccess231||freshAccess231.status!=='ACTIVE'||!Array.isArray(freshRows231))
          throw Error('This group is read-only until access is verified.');
      }
      // A Joined access preflight can cross the scheduled end. Recheck at
      // dispatch time, and again before applying a late ACK to visible history.
      const destinationWindowOpen330=()=>inboxRows.some(row=>row.activity.id===target.id&&
        forwardGroupWritable233(row.activity,Date.now()));
      if(!destinationWindowOpen330())throw Error('This activity chat is no longer available.');
      // Capture both view and history lifetimes BEFORE the network request.
      // A -> B -> A, closing/reopening a chat, losing access or backgrounding
      // must not re-insert an old response into a newly authorized timeline.
      const forwardStarted224={
        destinationId:target.id,visibleId:selectedEventId.current,
        chatOpen:visible231?.kind==='explore'&&chatOpen,
        chatRevision:chatMediaOwner211.current.revision,
        historyRevision:historyClock221.current.revision,
      };
      const saved=await api<Message>(
        `/activities/${encodeURIComponent(target.id)}/messages`,token,'POST',{content});
      if(!saved?.id||!sessionEpoch.current.isCurrent(session)||userId!==verified)
        throw Error('Forward status is unknown. Check the destination chat first.');
      if(destinationWindowOpen330()&&mayApplyGroupForward224(forwardStarted224,{
        destinationId:target.id,visibleId:selectedEventId.current,
        chatOpen:visibleGroupForward231(
          joinedChatActivity?.id??null,selectedEventId.current,chatOpen)?.kind==='explore'&&chatOpen,
        chatRevision:chatMediaOwner211.current.revision,
        historyRevision:historyClock221.current.revision,
      })){
        noteHistoryWrite221();
        setMessages(rows=>rows.some(row=>row.id===saved.id)?rows:[...rows,saved]);
      }
      // The destination is still refreshed even if it is not the open group.
      setInboxRefreshTick(value=>value+1);
    }else{
      const eligible=directInboxRows.some(row=>row.user_id===target.id&&validDirectInbox(row));
      if(!eligible)throw Error('This friend conversation is no longer available.');
      const saved=await api<DirectMessage>(
        `/me/direct-messages/${encodeURIComponent(target.id)}`,token,'POST',{content});
      if(!saved?.id||!sessionEpoch.current.isCurrent(session)||userId!==verified)
        throw Error('Forward status is unknown. Check the destination chat first.');
      setDirectInboxRefreshTick(value=>value+1);
    }
  }

  function openActivityDetails(activity: Activity, origin: AppScreen63) {
    revokeHistory223();
    // A new details route must never inherit another private chat's Back target.
    setDirectReturn88(null);setGroupChatReturn99(null);
    // Switching directly from event A to B must not briefly display A's
    // membership or chat access, even before React's cleanup effects run.
    setMembership(null); setMembershipReady(false); setChat(null);
    setMessages([]); setChatOpen(false);
    setMapIsReady(false); // Details unmounts the map; await native readiness on return.
    setDetailsOrigin(origin);
    setSelected(activity);
  }

  function joinLeaveSelectedActivity(intent:ParticipationIntent310,eventId:string,revision:number,generation:number) {
    // Native confirmation callbacks can outlive a render, token or event.
    if (!sessionEpoch.current.isCurrent(generation) ||
        !currentGroupSend202(revision,participationOwner310.current) ||
        actionInFlight.current) return;
    const current=participationContext310.current;
    if(!current.token||!current.userId||!current.isForeground||
       current.selected?.id!==eventId||!current.membershipReady)return;
    const method=participationMethod310(intent,current.selected,current.membership,current.userId,Date.now());
    if(!method)return;
    const requestToken=current.token;
    const pending={eventId,generation};
    void action(async () => {
      participationPending310.current=pending;
      // Old GET responses must not overwrite the result of this mutation.
      revokeHistory223();
      setMembershipReady(false);
      const sameView=()=>sessionEpoch.current.isCurrent(generation)&&
        currentGroupSend202(revision,participationOwner310.current)&&
        selectedEventId.current===eventId;
      try {
        await api(`/activities/${eventId}/join`, requestToken, method);
        if (!sessionEpoch.current.isCurrent(generation)) return;
        if (sameView() && intent==='leave') {
          revokeHistory223();
          setMembership(null);setChat(null);setMessages([]);setChatOpen(false);setForwardText(null);
        }
        // A committed mutation is not a failed mutation just because a GET
        // fails afterwards. Leave participation unverified and refresh.
        try {
          const updated=await api<Participation | null>(`/activities/${eventId}/participation`,requestToken);
          if(updated!==null&&updated.activity_id!==eventId)throw Error('Invalid participation response.');
          if(sameView()){setMembership(updated);setMembershipReady(true);}
        } catch {
          if(sameView())setConnection('Participation changed. Checking current status…');
        }
        if(sessionEpoch.current.isCurrent(generation)){
          try{await loadMine();}
          catch{if(sessionEpoch.current.isCurrent(generation))setConnection('Participation changed. Refresh My Events to update the list.');}
        }
      } finally {
        if(participationPending310.current===pending)participationPending310.current=null;
        if(sameView())setChatRetryTick242(value=>value+1);
      }
    });
  }

  // Auth and public discovery are separate journeys; a guest explicitly opts in.
  if(restoringSession||switchingAccount||(!token&&!guestExplore298))return (
    <SafeAreaView style={styles.authSafe298}>
      <KeyboardAvoidingView style={styles.scroll} behavior={Platform.OS==='ios'?'padding':undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.authContent298}>
          <View style={styles.authBrand298}>
            <View pointerEvents="none" style={styles.authOrbit305}/>
            <View pointerEvents="none" style={styles.authOrbitInner305}/>
            <View style={styles.authBrandRow305}>
              <View style={styles.authLogo298}><Text style={styles.authLogoText298}>A</Text><View style={styles.authLogoDot298}/></View>
              <Text style={styles.authWordmark298}>ActivityMap</Text>
            </View>
            <Text style={styles.authEyebrow305}>MAKE TIME FOR REAL LIFE</Text>
            <Text style={styles.authDisplay305}>Find your people.</Text>
            <Text style={styles.authTagline298}>Discover activities, make plans, and meet in person.</Text>
          </View>
        {restoringSession || switchingAccount ? <View style={styles.authLoading298}>
          <ActivityIndicator />
          <Text style={styles.muted}>Restoring your secure sign-in…</Text>
        </View> : !token ? <View style={styles.authForm298}>
          <Text style={styles.authTitle298}>{authMode === 'signin' ? 'Welcome back' : 'Create your account'}</Text>
          <Text style={styles.authIntro305}>{authMode === 'signin'
            ? 'Sign in to join activities and keep track of your plans.'
            : 'Create a profile to start exploring and joining activities.'}</Text>
          {authMode === 'register' && <TextInput style={styles.authInput298}
            placeholder="Display name" accessibilityLabel="Display name" placeholderTextColor="#66758A" value={name} onChangeText={setName}
            autoCapitalize="words" autoComplete="name" />}
          {authMode === 'register' && <TextInput style={styles.authInput298}
            placeholder="Choose a username" accessibilityLabel="Choose username" placeholderTextColor="#66758A" value={registrationUsername}
            onChangeText={setRegistrationUsername} autoCapitalize="none"
            autoCorrect={false} maxLength={30} />}
          <TextInput style={styles.authInput298}
            accessibilityLabel={authMode === 'signin' ? 'Email or username' : 'Email'} placeholderTextColor="#66758A"
            placeholder={authMode === 'signin' ? 'Email or username' : 'Email'}
            autoCapitalize="none"
            keyboardType="default" autoCorrect={false}
            autoComplete="email" textContentType="username"
            value={email} onChangeText={setEmail} />
          <View style={styles.authPasswordRow298}>
          <TextInput style={[styles.authInput298,styles.authPasswordInput298]} placeholder="Password" accessibilityLabel="Password" placeholderTextColor="#66758A" secureTextEntry={!passwordVisible298}
            autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
            textContentType={authMode === 'register' ? 'newPassword' : 'password'}
            value={password} onChangeText={setPassword} />
          <Pressable accessibilityRole="button" accessibilityLabel={passwordVisible298?'Hide password':'Show password'} onPress={()=>setPasswordVisible298(v=>!v)} style={styles.authPasswordToggle298}>
            <Text style={styles.authLinkText298}>{passwordVisible298?'Hide':'Show'}</Text>
          </Pressable></View>
          {authMode === 'signin' ? <View style={styles.authActions298}>
            <AuthButton298 title="Sign in" disabled={busy||!email.trim()||!password} onPress={() => void action(async () => {
              const normalizedEmail = email.trim();
              const generation=sessionEpoch.current.snapshot();
              const result = await api<AuthSession>('/auth/login', undefined, 'POST',
                { identifier: normalizedEmail, password });
              if(!sessionEpoch.current.isCurrent(generation))return;
              acceptSession(result, true, result.email ?? normalizedEmail); setPassword('');setPasswordVisible298(false);
            })} />
            <AuthButton298 title="Forgot password?" tone="link" disabled={busy} onPress={() => void action(async () => {
              if (!email.trim()) throw new Error('Enter your account email above first.');
              if (email.trim().startsWith('@') || !email.includes('@')) {
                throw new Error('For password recovery, enter your email address rather than username.');
              }
              const generation=sessionEpoch.current.snapshot();
              await api('/auth/forgot-password', undefined, 'POST', { email: email.trim() });
              if(!sessionEpoch.current.isCurrent(generation))return;
              Alert.alert('Check your email', 'If an account exists, you may receive a password reset link. Check spam too.');
            })} />
            <AuthButton298 title="Create account" tone="outline" disabled={busy} onPress={() => {
              setAuthMode('register'); setPassword('');setPasswordVisible298(false);
            }} />
          </View> : <View style={styles.authActions298}>
            <AuthButton298 title="Register" disabled={busy||!name.trim()||!registrationUsername.trim()||!email.trim()||!password} onPress={() => void action(async () => {
              const displayName = name.trim();
              if (Array.from(displayName).length > 80) {
                throw new Error('Display name must be at most 80 characters.');
              }
              const passwordLength = Array.from(password).length;
              if (passwordLength < 8 || passwordLength > 128) {
                throw new Error('Password must contain 8–128 characters.');
              }
              const requestedHandle = registrationUsername.trim().toLowerCase().replace(/^@/, '');
              if (!/^[a-z][a-z0-9_]{2,29}$/.test(requestedHandle)) {
                throw new Error('Username must have 3–30 letters, numbers or underscores.');
              }
              const generation=sessionEpoch.current.snapshot();
              await api('/auth/register', undefined, 'POST', {
                display_name: displayName, email: email.trim(), password, username: requestedHandle,
              });
              if(!sessionEpoch.current.isCurrent(generation))return;
              Alert.alert('Registration requested', 'Check your email if verification is enabled.');
              setAuthMode('signin'); setPassword('');setPasswordVisible298(false);
            })} />
            <AuthButton298 title="Back to sign in" tone="link" disabled={busy} onPress={() => {
              setAuthMode('signin'); setPassword('');setPasswordVisible298(false);
            }} />
          </View>}
          {authMode === 'signin' && quickEmails.length > 0 && <View style={styles.quickAccounts}>
            <Text style={styles.quickTitle}>Saved accounts on this device</Text>
            <Text style={styles.muted}>Choose an account to continue.</Text>
            {quickEmails.map(savedEmail => <Pressable key={savedEmail}
              accessibilityRole="button" accessibilityLabel={`Sign in as ${savedEmail}`}
              style={styles.quickAccount} disabled={busy}
              onPress={() => signInWithSavedAccount(savedEmail)}>
              <Text style={styles.quickAccountEmail} numberOfLines={1}>{savedEmail}</Text>
              <Text style={styles.quickAccountArrow}>›</Text>
            </Pressable>)}
          </View>}
          {authMode==='register'&&<Text style={styles.authHint298}>Your @username must be unique. Use 3–30 letters, numbers or underscores, starting with a letter.</Text>}
          {busy&&<ActivityIndicator color="#244FE8"/>}
          {!!connection&&connection!=='Unable to load activities. Tap Refresh.'&&<Text accessibilityLiveRegion="polite" style={styles.authHint298}>{connection}</Text>}
          {authMode==='signin'&&<AuthButton298 title="Explore as guest" tone="link" disabled={busy} onPress={()=>{setPassword('');setPasswordVisible298(false);setSelected(null);setScreen('explore');setGuestExplore298(true);}}/>}
        </View> : null}
          <Text style={styles.authFooter298}>Discover. Connect. Belong.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={[styles.container,screen==='chats'&&styles.chatsSafe178,(screen==='explore'||screen==='joined'||screen==='calendar'||screen==='organize'||screen==='profile')&&styles.exploreSafe334]}>
      {directPeer && token && userId
        ? <DirectChatPanel key={userId + ':' + directPeer.user_id}
            token={token} userId={userId} peer={directPeer}
            isForeground={isForeground}
            onForwardText={setForwardText}
            invitationDraft70={inviteIntent70?.accountId===userId &&
              inviteIntent70.peerId===directPeer.user_id?inviteIntent70.text:undefined}
            onBack={() => {
              const returningInvite=inviteIntent70?.accountId===userId &&
                inviteIntent70.peerId===directPeer.user_id;
              const returnToDetails=returningInvite&&inviteIntent70?.origin!=='my-events'&&
                inviteIntent70?.activityId===selected?.id;
              const returnToMyEvents=returningInvite&&inviteIntent70?.origin==='my-events';
              setInviteIntent70(null);
              eventOpenRequest88.current++;
              setDirectPeer(null);
              const profileBack=profileChatBack329(profileChatOrigin329.current,userId,directPeer.user_id);
              profileChatOrigin329.current=null;
              setScreen(returnToMyEvents?'joined':returnToDetails?'explore':profileBack);
              setDirectInboxRefreshTick(value => value + 1);
            }}
            onFindActivity72={title=>{
              profileChatOrigin329.current=null;
              // Invitations contain only public search text, never a trusted event ID.
              // Explore still verifies its own visible active events and Join policy.
              if(typeof title!=='string'||!title.trim()||title.length>120)return;
              eventOpenRequest88.current++;
              setInviteIntent70(null);
              setDirectPeer(null);
              setSelected(null);
              setChatOpen(false);
              setJoinedChatActivity(null);
              setScreen('explore');
              setFavoritesOnly(false);
              setCategory('');
              setTimeFilter('all');
              setRegistrationOpenOnly(false);
              setExploreSortMode('relevance');
              setExploreMode('list');
              setVisibleLimit(20);
              setFiltersExpanded(false);
              setSearch(title);
            }}
            onOpenActivity74={invitation=>{
              if(!token||!userId||!directPeer||!invitation.activityId)return;
              const originPeer88=directPeer;
              const originAccount88=userId;
              const requestId88=++eventOpenRequest88.current;
              const generation=sessionEpoch.current.snapshot();
              // A chat message is untrusted. Resolve a public UUID from a FRESH
              // discoverable list, not from a private endpoint or cached invite.
              const exploreTicket312=exploreRead312.current.begin();
              void api<Activity[]>('/activities').then(rows=>{
                if(!sessionEpoch.current.isCurrent(generation)||
                  eventOpenRequest88.current!==requestId88)return;
                if(!Array.isArray(rows))throw Error('Activities list is unavailable.');
                if(!exploreRead312.current.isCurrent(exploreTicket312))throw Error('Activities changed. Open the invitation again.');
                const now=Date.now();
                const publicEvents=filterDiscoverableActivities(rows,'','',now);
                const found=findPublicInvitedActivity74(publicEvents,invitation.activityId,now);
                if(!found){
                  Alert.alert('Activity unavailable',
                    'This event is no longer discoverable. Ask your friend for an updated invitation.');
                  return;
                }
                setItems(rows);
                setInviteIntent70(null);
                setDirectPeer(null);
                setJoinedChatActivity(null);
                setFavoritesOnly(false);
                setCategory('');
                setSearch('');
                setTimeFilter('all');
                setRegistrationOpenOnly(false);
                setExploreSortMode('relevance');
                setExploreMode('list');
                setVisibleLimit(20);
                setFiltersExpanded(false);
                setScreen('explore');
                openActivityDetails(found,'explore');
                // Back from these details returns to the exact verified DM peer.
                setDirectReturn88({accountId:originAccount88,
                  activityId:found.id,peer:originPeer88});
              }).catch(reason=>{
                if(sessionEpoch.current.isCurrent(generation)&&
                  eventOpenRequest88.current===requestId88)
                  Alert.alert('Unable to open activity',
                    reason instanceof Error?reason.message:'Please try again.');
              });
            }}
            onRead={() => setDirectInboxRefreshTick(value => value + 1)} />
        : joinedChatActivity && token && userId
        ? <JoinedChatPanel key={userId + ':' + joinedChatActivity.id}
            activity={joinedChatActivity} token={token} userId={userId}
            isForeground={isForeground} request={api}
            onIncomingRead={markJoinedChatRead}
            onForwardText={setForwardText}
            backAccessibilityLabel={joinedChatOrigin === 'chats' ? 'Back to Chats' :
              joinedChatOrigin === 'organize' ? 'Back to Organize' :
              joinedChatOrigin === 'calendar' ? 'Back to Calendar' : 'Back to My Events'}
            onBack={() => setJoinedChatActivity(null)}
            onOpenActivityDetails99={activityId=>{
              // No new read permissions: this chat already passed the
              // existing chat-access check in JoinedChatPanel.
              if(!token||!userId||!joinedChatActivity||
                 joinedChatActivity.id!==activityId)return;
              const activity=joinedChatActivity;
              const origin=joinedChatOrigin;
              openActivityDetails(activity,origin);
              setGroupChatReturn99({accountId:userId,activityId,source:'standalone',
                origin,activity});
              setJoinedChatActivity(null);
              setScreen('explore');
            }}
            onOpenDirectMessage={peer => {
              profileChatOrigin329.current=null;
              setJoinedChatActivity(null); setDirectPeer(peer); setScreen('chats');
            }} />
        : chatOpen && selected && verifiedChat229 && token && groupWindowOpen309
        ? <ChatScreen title={selected.title} userId={userId} isForeground={isForeground} chat={verifiedChat229} messages={verifiedGroupRows277}
            historyReadSeq248={historyClock221.current.lastApplied}
            historyWriteBarrier248={()=>historyClock221.current.writeBarrier}
            activity99={selected}
            onOpenActivityDetails99={()=>{
              if(!token||!userId||!selected||!chat||!chatOpen)return;
              setGroupChatReturn99({accountId:userId,activityId:selected.id,source:'details',
                origin:screen});
              setChatOpen(false);
              // Activity Details renders on the Explore surface regardless of
              // which tab originally opened this authorized group chat.
              setScreen('explore');
            }}
            draft={draft} busy={busy} onDraftChange={setDraft}
            draftReady250={draftReady250} draftError250={draftError250}
            onRetryDraft250={retryDraft250}
            onSend={sendChatMessage} onReact={reactChatMessage}
            onEditMessage={editChatMessage} onDeleteMessage={deleteChatMessage}
            onForwardText={setForwardText}
            onSendMedia={sendChatMedia} onUploadMedia={uploadChatMedia}
            onOpenDirectMessage={peer => {
              profileChatOrigin329.current=null;
              setChatOpen(false); setDirectPeer(peer); setScreen('chats');
            }}
            onBack={() => setChatOpen(false)}
            onRetryChat={()=>{
              if(!token||!userId||!selected||!chatOpen||!isForeground||
                 selectedEventId.current!==selected.id)return;
              // This does NOT grant authorization. The prior ACTIVE snapshot
              // is masked until the existing verified refresh succeeds.
              verifiedGroupHistoryRevision229.current=null;
              setChat(previous=>pauseGroupChatUntilVerified227(previous));
              setChatRetryTick242(value=>value+1);
            }}
            initialMembersOpen67={chatMembersIntent67}
            onLoadMembers={() => api<ChatMember[]>(`/activities/${selected.id}/members`, token)}
            activityId={selected.id} authToken={token}
            onLoadFriendStatus={memberId => api<Friendship>(
              `/me/friends/${encodeURIComponent(memberId)}`, token)}
            onFriendAction={(memberId: string, action: FriendAction) => api<Friendship>(
              '/me/friends/action', token, 'POST',
              { target_id: memberId, action, activity_id: selected.id })}
            onLoadSocialProfile={memberId => api<SharedSocialProfile>(
              `/activities/${selected.id}/members/${encodeURIComponent(memberId)}/social-profile`, token)} />
        : selected && (!token || screen === 'explore')
        ? <ActivityDetailsPanel activity={selected} membership={membership}
            membershipReady={membershipReady} token={token} userId={userId} chat={verifiedChat229}
            unreadCount={unreadCounts[selected.id] ?? 0} busy={busy}
            connectionError={connection}
            backLabel={groupChatReturn99?.accountId===userId&&
              groupChatReturn99?.activityId===selected.id?'Back to group chat'
              :canReturnToPrivateChat88(directReturn88,userId,selected.id)
              ?'Back to private chat'
              :detailsOrigin === 'joined' ? 'Back to My Events'
              :detailsOrigin === 'organize' ? 'Back to Organize'
              :detailsOrigin === 'calendar' ? 'Back to Calendar' : 'Back to Explore'}
            onBack={() => {
              const returning99=groupChatReturn99?.accountId===userId&&
                groupChatReturn99?.activityId===selected.id?groupChatReturn99:null;
              setGroupChatReturn99(null);
              if(returning99?.source==='details'&&token&&chat&&isForeground&&chatWindowOpen119(selected,Date.now())){
                setScreen(returning99.origin);
                openExploreChat227();
                return;
              }
              if(returning99?.source==='standalone'&&token&&isForeground&&chatWindowOpen119(returning99.activity,Date.now())){
                setSelected(null);
                setJoinedChatOrigin(returning99.origin);
                setJoinedChatActivity(returning99.activity);
                setScreen(returning99.origin);
                return;
              }
              const returning88=canReturnToPrivateChat88(directReturn88,userId,selected.id)
                ?directReturn88:null;
              setDirectReturn88(null);
              setSelected(null);
              if(returning88){setDirectPeer(returning88.peer);setScreen('chats');}
              else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}
            }}
            onJoinLeave={()=>joinLeaveSelectedActivity('join',selected.id,participationRevision310,renderedGeneration)}
            onLeaveConfirmed={eventId => joinLeaveSelectedActivity('leave',eventId,participationRevision310,renderedGeneration)}
            isFavorite={favoriteReady&&favoriteIds.includes(selected.id)}
            favoriteBusy={favoriteBusy||!favoriteReady}
            onToggleFavorite={() => { if (selected) void toggleFavorite(selected.id); }}
            onOpenChat={openExploreChat227}
            onOpenMyEvents97={() => {
              // v97: only the currently authenticated, verified member can
              // navigate to their own private My Events account section.
              if(!token||!userId||!selected||!membershipReady||busy)return;
              if(!membership||membership.activity_id!==selected.id||membership.left_at!==null||
                 !['JOINED','CHECKED_IN'].includes(membership.attendance_status))return;
              setSelected(null);
              setScreen('joined');
            }}
            onOpenMembers67={() => {
              // A People shortcut must never grant membership, discover a
              // private roster or bypass the authenticated chat-access guard.
              if(!selected||!token||!userId||busy||!membershipReady||!chat||!isForeground||!chatWindowOpen119(selected,Date.now()))return;
              const isMember=membership!==null&&membership.activity_id===selected.id&&membership.left_at===null;
              const isOrganizer=selected.organizer_id===userId;
              if(!isMember&&!isOrganizer)return;
              setChatMembersIntent67(true);
              openExploreChat227();
            }}
            onInviteFriend70={peer=>{
              if(!selected||!token||!userId||!canShareActivity(selected,Date.now()))
                return;
              // Public invitation metadata only; no fabricated event URL
              // and no direct-message POST until the user taps Send in DM.
              let text:string;
              try{text=buildActivityInvitation(selected,Date.now());}
              catch{return;}
              if(!text||text.length>2000)return;
              profileChatOrigin329.current=null;
              setInviteIntent70({accountId:userId,peerId:peer.user_id,
                activityId:selected.id,text,origin:'details'});
              setDirectPeer(peer);
              setScreen('chats');
            }} />
        : <>
        <ScrollView ref={mainScrollRef} style={[styles.scroll,screen==='chats'&&styles.chatsScroll178,(screen==='explore'||screen==='joined'||screen==='calendar'||screen==='organize'||screen==='profile')&&styles.exploreSafe334]}
          contentContainerStyle={[styles.content,screen==='chats'&&styles.chatsContent178,(screen==='explore'||screen==='joined'||screen==='calendar'||screen==='organize'||screen==='profile')&&styles.exploreContent334]}
          refreshControl={screen==='chats'&&!!token&&!!userId
            ?<RefreshControl refreshing={manualRefreshing293}
                onRefresh={refreshChats292} tintColor="#C9B5FA" colors={['#8D76DF']}/>
            :undefined}
          keyboardShouldPersistTaps="handled">
        {screen!=='chats'&&screen!=='explore'&&screen!=='joined'&&screen!=='calendar'&&screen!=='organize'&&screen!=='profile'&&<Text style={styles.heading}>ActivityMap</Text>}
        {!token&&guestExplore298&&<Pressable accessibilityRole="button" accessibilityLabel="Sign in from guest Explore" style={styles.guestSignIn298} onPress={()=>{setSelected(null);setGuestExplore298(false);}}><Text style={[styles.authLinkText298,{color:NIGHT334.accent}]}>Sign in →</Text></Pressable>}
        {token && userId && newDirectMessage && screen !== 'chats' &&
          <Pressable accessibilityRole="button"
            accessibilityLabel="View new private messages" style={styles.unreadBanner}
            onPress={() => {
              profileChatOrigin329.current=null;
              setDirectPeer({user_id: newDirectMessage.user_id,
                display_name: newDirectMessage.display_name});
              setScreen('chats');
            }}>
            <Text style={styles.unreadBannerText}>
              🔔 {bannerDirectUnread > 99 ? '99+' : bannerDirectUnread} new private messages ·
              {' '}{newDirectMessage.display_name} · Open
            </Text>
          </Pressable>}
        {token && newMessageActivity && <Pressable accessibilityRole="button"
          accessibilityLabel="View new group messages" style={styles.unreadBanner}
          onPress={() => void action(async () => {
            const id = newMessageActivity;
            const generation = sessionEpoch.current.snapshot();
            const known = organizedChats.find(row => row.id === id) ??
              mine.find(row => row.activity_id === id)?.activity ??
              items.find(row => row.id === id);
            const activity = known ?? await api<Activity>(`/activities/${id}`, token);
            if (!sessionEpoch.current.isCurrent(generation) || !chatWindowOpen119(activity, Date.now())) return;
            setJoinedChatOrigin('chats');
            setScreen('chats');
            setJoinedChatActivity(activity);
          })}>
          <Text style={styles.unreadBannerText}>🔔 {bannerGroupUnread > 99 ? '99+' : bannerGroupUnread} new group messages · View</Text>
        </Pressable>}
        {busy && <ActivityIndicator color={NIGHT334.accent} />}

        {(!token || screen === 'explore') && <View style={styles.exploreSection}
          onLayout={event => { exploreSectionY.current = event.nativeEvent.layout.y; }}>
          <View style={styles.exploreHeader}>
            <View style={styles.exploreIntro}>
              <Text style={styles.exploreEyebrow305}>ACTIVITYMAP / DISCOVER</Text>
              <Text style={styles.exploreHeading}>Explore</Text>
              {/* Launcher compatibility markers belong in source, not on a small phone screen:
                  Explore v18.0 · Search v20.0 · Map v21.0 · Map v22.0 · Cards v23.0 · Filters v24.0 · Compact Filters v25.0 */}
              <Text style={styles.exploreSubheading}>Find your next plan.</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Refresh activities" disabled={busy}
              onPress={() => void action(async () => { await loadActivities(); await loadMine(); setConnection(''); })}
              style={[styles.refreshButton, busy && styles.refreshDisabled]}>
              <Text style={styles.refreshText}>↻</Text>
            </Pressable>
          </View>

          <View style={styles.exploreSearchRow}>
            <Text style={styles.searchGlyph}>⌕</Text>
            <TextInput style={styles.exploreSearchInput} placeholder="Search activities or places" placeholderTextColor={NIGHT334.muted}
              accessibilityLabel="Search activities or places" value={search}
              onChangeText={value => { setSearch(value); setVisibleLimit(20); }}
              autoCapitalize="none" autoCorrect={false} returnKeyType="search" maxLength={120} />
            {!!search && <Pressable accessibilityRole="button" accessibilityLabel="Clear search"
              onPress={() => { setSearch(''); setVisibleLimit(20); }} style={styles.clearSearch}>
              <Text style={styles.clearSearchText}>✕</Text>
            </Pressable>}
          </View>

          {token&&userId&&<View style={styles.favoriteTabs} accessibilityRole="tablist">
            <Pressable accessibilityRole="tab" accessibilityLabel="All explore activities"
              accessibilityState={{selected:!favoritesOnly}}
              onPress={()=>{setFavoritesOnly(false);setCategory('');setSearch('');setTimeFilter('all');setRegistrationOpenOnly(false);setExploreSortMode('relevance');setVisibleLimit(20);setFiltersExpanded(false);}}
              style={[styles.favoriteTab,!favoritesOnly&&styles.favoriteTabActive]}>
              <Text style={[styles.favoriteTabText,!favoritesOnly&&styles.favoriteTabTextActive]}>All activities</Text>
            </Pressable>
            <Pressable accessibilityRole="tab" accessibilityLabel="Favorite activities"
              accessibilityState={{selected:favoritesOnly}}
              onPress={()=>{setFavoritesOnly(true);setExploreMode('list');setCategory('');setSearch('');setTimeFilter('all');setRegistrationOpenOnly(false);setExploreSortMode('relevance');setVisibleLimit(20);setFiltersExpanded(false);}}
              style={[styles.favoriteTab,favoritesOnly&&styles.favoriteTabActive]}>
              <Text style={[styles.favoriteTabText,favoritesOnly&&styles.favoriteTabTextActive]}>⭐ Favorites {favoriteReady?favoriteIds.length:''}</Text>
            </Pressable>
          </View>}
          {favoritesOnly&&!favoriteReady&&<View style={styles.favoritesNotice}>
            <Text style={styles.favoritesNoticeText}>{favoriteError||'Loading your favorites…'}</Text>
            {!!favoriteError&&<Pressable accessibilityRole="button" accessibilityLabel="Retry loading favorites"
              onPress={()=>setFavoriteRefresh(n=>n+1)}><Text style={styles.favoriteNoticeAction}>Retry</Text></Pressable>}
          </View>}
          {favoritesOnly&&favoriteReady&&unavailableFavorites>0&&<View style={styles.favoritesNotice}>
            <Text style={styles.favoritesNoticeText}>
              {unavailableFavorites} saved {unavailableFavorites===1?'activity is':'activities are'} no longer available.
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Clear unavailable favorite activities"
              disabled={favoriteBusy} onPress={clearUnavailableFavorites}>
              <Text style={styles.favoriteNoticeAction}>Clear unavailable</Text>
            </Pressable>
          </View>}

          {/* v90 Quick Discover: one-tap local filters, backed by the SAME public list. */}
          <View style={styles.quickDiscover90}>
            <View style={styles.quickDiscoverHeading90}>
              <Text style={styles.quickDiscoverTitle90}>Quick discover</Text>
              <Text style={styles.quickDiscoverCount90}>
                {exploreResults.length} matching {exploreResults.length===1?'activity':'activities'}
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickDiscoverChips90}>
              {([
                ['now','⚡ Happening now'],
                ['today','☀ Today'],
                ['week','🗓 Next 7 days'],
              ] as const).map(([value,label])=><Pressable key={value}
                accessibilityRole="button"
                accessibilityLabel={`Quick filter: ${label}`}
                accessibilityHint="Tap again to clear this time filter"
                accessibilityState={{selected:timeFilter===value}}
                onPress={()=>{
                  setTimeFilter(current=>current===value?'all':value);
                  setVisibleLimit(20);setMapFocusId(null);
                }}
                style={[styles.quickDiscoverChip90,
                  timeFilter===value&&styles.quickDiscoverChipActive90]}>
                <Text style={[styles.quickDiscoverChipText90,
                  timeFilter===value&&styles.quickDiscoverChipTextActive90]}>{label}</Text>
              </Pressable>)}
              <Pressable accessibilityRole="switch"
                accessibilityLabel="Quick filter: Registration open only"
                accessibilityHint="Registration does not guarantee a free place"
                accessibilityState={{checked:registrationOpenOnly}}
                onPress={()=>{
                  setRegistrationOpenOnly(current=>!current);
                  setVisibleLimit(20);setMapFocusId(null);
                }}
                style={[styles.quickDiscoverChip90,
                  registrationOpenOnly&&styles.quickDiscoverChipActive90]}>
                <Text style={[styles.quickDiscoverChipText90,
                  registrationOpenOnly&&styles.quickDiscoverChipTextActive90]}>
                  {registrationOpenOnly?'✓ Open registration':'○ Open registration'}
                </Text>
              </Pressable>
            </ScrollView>
            {exploreMode==='map'&&exploreResults.length>0&&
              <Pressable accessibilityRole="button"
                accessibilityLabel={`View ${exploreResults.length} matching activities in list`}
                onPress={()=>{setExploreMode('list');setVisibleLimit(20);}}
                style={styles.quickDiscoverList90}>
                <Text style={styles.quickDiscoverListText90}>See matching events in List ›</Text>
              </Pressable>}
          </View>

          {quickMatches.length > 0 && <View style={styles.quickMatches}>
            <Text style={styles.quickMatchesLabel}>Quick matches</Text>
            {quickMatches.map(activity => <Pressable key={activity.id}
              accessibilityRole="button"
              accessibilityLabel={`Open matching activity: ${activity.title}`}
              onPress={() => openActivityDetails(activity, 'explore')}
              style={styles.quickMatchRow}>
              <View style={styles.quickMatchCopy}>
                <Text style={styles.quickMatchTitle} numberOfLines={1}>{activity.title}</Text>
                <Text style={styles.quickMatchLocation} numberOfLines={1}>📍 {activity.location_name}</Text>
              </View>
              <Text style={styles.quickMatchArrow}>›</Text>
            </Pressable>)}
          </View>}

          {availableCategories.length > 0 && <View style={styles.categoryShowcase109}>
            <View style={styles.categoryHeadingRow109}>
              <View style={styles.categoryHeadingCopy109}>
                <Text accessibilityRole="header" style={styles.categoryHeading109}>Find your vibe</Text>
                <Text style={styles.categorySubheading109}>Explore activities by interest</Text>
              </View>
              {!!category && <Pressable accessibilityRole="button"
                accessibilityLabel="Clear selected activity category"
                onPress={() => setCategory('')} style={styles.categoryClear109}>
                <Text style={styles.categoryClearText109}>Clear ✕</Text>
              </Pressable>}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              style={styles.chips} contentContainerStyle={styles.chipContent}
              keyboardShouldPersistTaps="handled">
              <Pressable accessibilityRole="button" accessibilityLabel="All categories"
                accessibilityState={{selected:!category}}
                onPress={() => setCategory('')}
                style={[styles.chip,styles.categoryTile109,!category&&styles.activeChip]}>
                <View style={[styles.categoryIcon109,
                  !category&&styles.categoryIconSelected109]}>
                  <Text style={styles.categoryEmoji109}>✦</Text>
                </View>
                <Text style={[styles.chipLabel,!category&&styles.activeChipLabel]}
                  numberOfLines={2}>All activities</Text>
                <Text style={[styles.categoryCount109,
                  !category&&styles.categoryCountSelected109]}
                  numberOfLines={1}>{categoryCountText109(liveDiscoverable.length)}</Text>
              </Pressable>
              {availableCategories.map(option => {
                const selectedChip = option.toLocaleLowerCase() === category.trim().toLocaleLowerCase();
                const visual=activityCategoryVisual108(option);
                const count=categoryTotals109.get(option.toLocaleLowerCase())||0;
                return <Pressable key={option} accessibilityRole="button"
                  accessibilityLabel={`Filter by ${option}`}
                  accessibilityState={{selected:selectedChip}}
                  onPress={() => setCategory(option)}
                  style={[styles.chip,styles.categoryTile109,selectedChip&&styles.activeChip]}>
                  <View style={[styles.categoryIcon109,{backgroundColor:visual.tint}]}>
                    <Text style={styles.categoryEmoji109}>{visual.symbol}</Text>
                  </View>
                  <Text style={[styles.chipLabel,selectedChip&&styles.activeChipLabel]}
                    numberOfLines={2}>{option}</Text>
                  <Text style={[styles.categoryCount109,
                    selectedChip&&styles.categoryCountSelected109]}
                    numberOfLines={1}>{categoryCountText109(count)}</Text>
                </Pressable>;
              })}
            </ScrollView>
            {!!category && <View style={styles.categorySelectedNote109}>
              <Text style={styles.categorySelectedText109} numberOfLines={2}>
                Showing {category} · {exploreResults.length} matching {exploreResults.length===1?'activity':'activities'}
              </Text>
            </View>}
          </View>}

          <View style={styles.compactFiltersHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Filters and sort: ${compactFilterSummary.text}`}
              accessibilityHint="Expand or collapse date, registration and sorting options"
              accessibilityState={{ expanded: filtersExpanded }}
              onPress={() => setFiltersExpanded(expanded => !expanded)}
              style={styles.compactFiltersToggle}>
              <View style={styles.compactFiltersCopy}>
                <Text style={styles.compactFiltersTitle}>
                  ⚙ Filters & sort{compactFilterSummary.activeCount > 0 ? ` · ${compactFilterSummary.activeCount} active` : ''}
                </Text>
                <Text numberOfLines={1} style={styles.compactFiltersSummary}>
                  {compactFilterSummary.text}
                </Text>
              </View>
              <Text style={styles.compactFiltersChevron}>{filtersExpanded ? '⌃' : '⌄'}</Text>
            </Pressable>
            {compactFilterSummary.activeCount > 0 &&
              <Pressable accessibilityRole="button" accessibilityLabel="Reset date, registration and sorting"
                onPress={() => { setTimeFilter('all'); setRegistrationOpenOnly(false);
                  setExploreSortMode('relevance'); setVisibleLimit(20); setFiltersExpanded(false); }}
                style={styles.compactFiltersClear}>
                <Text style={styles.compactFiltersClearText}>Reset</Text>
              </Pressable>}
          </View>
          {filtersExpanded && <View style={styles.compactFiltersPanel}>
            <View style={styles.timeFilterRow}>
              {([
                ['all', 'Any time'], ['today', 'Today'], ['week', 'Next 7 days'], ['now','Happening now'],
              ] as const).map(([value, label]) => (
                <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Show ${label.toLowerCase()} activities`}
                  accessibilityState={{ selected: timeFilter === value }}
                  onPress={() => { setTimeFilter(value); setVisibleLimit(20); }}
                  style={[styles.timeFilter, timeFilter === value && styles.timeFilterActive]}>
                  <Text style={[styles.timeFilterText, timeFilter === value && styles.timeFilterTextActive]}>{label}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.refineControls}>
              <Pressable accessibilityRole="switch" accessibilityLabel="Registration open only"
                accessibilityState={{ checked: registrationOpenOnly }}
                onPress={() => { setRegistrationOpenOnly(current => !current); setVisibleLimit(20); }}
                style={[styles.registrationToggle,
                  registrationOpenOnly && styles.registrationToggleActive]}>
                <Text style={[styles.registrationToggleText,
                  registrationOpenOnly && styles.registrationToggleTextActive]}>
                  {registrationOpenOnly ? '✓ ' : '○ '}Registration open only
                </Text>
              </Pressable>
              <Text style={styles.registrationHint}>Open sign-ups; available places are not guaranteed.</Text>
            </View>
            <View style={styles.sortControls}>
              <Text style={styles.sortLabel}>Sort</Text>
              {([
                ['relevance', 'Best match'],
                ['soonest', 'Soonest'],
                ['title', 'A–Z'],
              ] as const).map(([mode, label]) => (
                <Pressable key={mode} accessibilityRole="button"
                  accessibilityLabel={`Sort activities by ${label}`}
                  accessibilityState={{ selected: exploreSortMode === mode }}
                  onPress={() => { setExploreSortMode(mode); setVisibleLimit(20); }}
                  style={[styles.sortChip, exploreSortMode === mode && styles.sortChipActive]}>
                  <Text style={[styles.sortChipText,
                    exploreSortMode === mode && styles.sortChipTextActive]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>}

          <View style={styles.resultsHeader}>
            <Text style={styles.resultsLabel}>{exploreResults.length} {exploreResults.length === 1 ? 'activity' : 'activities'} found</Text>
            <View style={styles.modeToggle} accessibilityRole="tablist">
              <Pressable accessibilityRole="tab" accessibilityLabel="Map view"
                accessibilityState={{ selected: exploreMode === 'map' }}
                onPress={() => setExploreMode('map')}
                style={[styles.modeButton, exploreMode === 'map' && styles.modeButtonActive]}>
                <Text style={[styles.modeText, exploreMode === 'map' && styles.modeTextActive]}>⌖ Map</Text>
              </Pressable>
              <Pressable accessibilityRole="tab" accessibilityLabel="List view"
                accessibilityState={{ selected: exploreMode === 'list' }}
                onPress={() => setExploreMode('list')}
                style={[styles.modeButton, exploreMode === 'list' && styles.modeButtonActive]}>
                <Text style={[styles.modeText, exploreMode === 'list' && styles.modeTextActive]}>☷ List</Text>
              </Pressable>
            </View>
          </View>

          {exploreMode === 'map' && <View style={styles.mapToolbar}>
            <Text style={styles.mapToolbarSummary}>{visiblePinCount} {visiblePinCount === 1 ? 'pin' : 'pins'} in results</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Browse visible map activities"
              accessibilityState={{ disabled: !mapIsReady || visiblePinCount === 0 }}
              disabled={!mapIsReady || visiblePinCount === 0}
              onPress={() => browseMapPin(1)}
              style={[styles.mapBrowseStartButton,
                (!mapIsReady || visiblePinCount === 0) && styles.mapShowAllDisabled]}>
              <Text style={styles.mapBrowseStartText}>Browse ›</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Show all visible map pins"
              accessibilityState={{ disabled: !mapIsReady || visibleMapViewport.kind === 'empty' }}
              disabled={!mapIsReady || visibleMapViewport.kind === 'empty'}
              onPress={showAllVisiblePins}
              style={[styles.mapShowAllButton,
                (!mapIsReady || visibleMapViewport.kind === 'empty') && styles.mapShowAllDisabled]}>
              <Text style={styles.mapShowAllText}>⊞ Show all pins</Text>
            </Pressable>
          </View>}

          {exploreMode === 'map' && <View style={styles.mapContainer}
            onLayout={event => {
              if (pendingMapScroll.current) {
                pendingMapScroll.current = false;
                const y = Math.max(0, exploreSectionY.current + event.nativeEvent.layout.y - 12);
                mainScrollRef.current?.scrollTo({ y, animated: true });
              }
            }}>
            <View style={styles.mapHeader307}>
              <View style={styles.mapHeaderCopy307}>
                <Text style={styles.mapHeaderTitle307}>Explore the map</Text>
                <Text style={styles.mapHeaderHint307}>Select a pin to view the activity.</Text>
              </View>
              <Text style={styles.mapPinCount307}>{quickMapPage91.total} pins</Text>
            </View>
            <MapView ref={exploreMapRef} provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
              style={styles.exploreMap}
              mapType={Platform.OS === 'android' && TILE_URL ? 'none' : 'standard'}
              onMapReady={() => setMapIsReady(true)}
              initialRegion={focusedMapRegion}>
              {TILE_URL && <UrlTile urlTemplate={TILE_URL} tileSize={256} />}
              {exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker key={a.id}
                coordinate={{ latitude: a.latitude, longitude: a.longitude }}
                pinColor={focusedMapActivity?.id === a.id ? AM108.primary : activityCategoryVisual108(a.category).accent}
                title={a.title} description={a.location_name}
                onPress={() => setMapFocusId(a.id)} />)}
            </MapView>
            {TILE_URL && <Text style={styles.mapAttribution}>© OpenStreetMap contributors · Map tiles by configured provider</Text>}
            {mapIsReady && quickMapPage91.total > 0 && <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle map event strip"
              accessibilityHint="Expand the optional event picker; the map and Browse remain usable when collapsed"
              accessibilityState={{expanded:mapPickerExpanded94}}
              onPress={()=>setMapPickerExpanded94(expanded=>!expanded)}
              style={styles.mapPickerToggle94}>
              <Text style={styles.mapPickerToggleTitle94}>☷ Event strip</Text>
              <Text style={styles.mapPickerToggleSummary94}>
                {quickMapPage91.total} {quickMapPage91.total===1?'pin':'pins'} · {mapPickerExpanded94?'Hide':'Show'}
              </Text>
              <Text style={styles.mapPickerToggleArrow94}>{mapPickerExpanded94?'⌃':'⌄'}</Text>
            </Pressable>}
            {mapPickerExpanded94 && <>
            {mapIsReady && quickMapPage91.total > 0 && <View style={styles.mapQuickPicker91}>
              <View style={styles.mapQuickPickerHeader91}>
                <Text style={styles.mapQuickPickerTitle91}>Choose an event on the map</Text>
                <Text style={styles.mapQuickPickerCount91}>
                  {quickMapPage91.startIndex + 1}–{quickMapPage91.startIndex + quickMapPage91.items.length}
                  {' of '}{quickMapPage91.total} pins
                </Text>
              </View>
              <ScrollView key={quickMapPage91.page} horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.mapQuickPickerRow91}>
                {quickMapPage91.items.map(pin => <Pressable key={pin.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Focus map event: ${pin.title}`}
                  accessibilityHint="Selects this visible event pin and updates its map preview"
                  accessibilityState={{selected:mapFocusId===pin.id}}
                  onPress={()=>setMapFocusId(pin.id)}
                  style={[styles.mapQuickPickerChip91,
                    mapFocusId===pin.id&&styles.mapQuickPickerSelected91]}>
                  <Text style={[styles.mapQuickPickerName91,
                    mapFocusId===pin.id&&styles.mapQuickPickerNameSelected91]}
                    numberOfLines={1}>{pin.title}</Text>
                  <Text style={styles.mapQuickPickerPlace91} numberOfLines={1}>
                    📍 {pin.location_name}
                  </Text>
                </Pressable>)}
              </ScrollView>
              {quickMapPage91.pages>1&&<View style={styles.mapQuickPageNav92}>
                <Pressable accessibilityRole="button"
                  accessibilityLabel="Previous five map events"
                  accessibilityHint="Focus the first event on the previous page"
                  accessibilityState={{disabled:quickMapPage91.page<=1}}
                  disabled={quickMapPage91.page<=1}
                  onPress={()=>jumpMapPickerPage92(-1)}
                  style={[styles.mapQuickPageButton92,
                    quickMapPage91.page<=1&&styles.mapQuickPageDisabled92]}>
                  <Text style={styles.mapQuickPageText92}>‹ Previous 5</Text>
                </Pressable>
                <Text accessibilityLabel={`Map events page ${quickMapPage91.page} of ${quickMapPage91.pages}`}
                  style={styles.mapQuickPickerHint91}>
                  Page {quickMapPage91.page} of {quickMapPage91.pages}
                </Text>
                <Pressable accessibilityRole="button"
                  accessibilityLabel="Next five map events"
                  accessibilityHint="Focus the first event on the next page"
                  accessibilityState={{disabled:quickMapPage91.page>=quickMapPage91.pages}}
                  disabled={quickMapPage91.page>=quickMapPage91.pages}
                  onPress={()=>jumpMapPickerPage92(1)}
                  style={[styles.mapQuickPageButton92,
                    quickMapPage91.page>=quickMapPage91.pages&&styles.mapQuickPageDisabled92]}>
                  <Text style={styles.mapQuickPageText92}>Next 5 ›</Text>
                </Pressable>
              </View>}
            </View>}
            </>}
            {focusedMapActivity && <View style={styles.mapFocusBanner}>
              <View style={styles.mapFocusCopy}>
                <Text style={styles.mapFocusCounter}>
                  Pin {focusedPinPosition.index + 1} of {focusedPinPosition.total}
                  {' · '}{focusedMapFacts93?.statusLabel ?? 'Registration unavailable'}
                </Text>
                <Text style={styles.mapFocusCategory307}>{focusedMapActivity.category}</Text>
                <Text style={styles.mapFocusTitle} numberOfLines={2}>{focusedMapActivity.title}</Text>
                <Text style={styles.mapFocusLocation} numberOfLines={1}>{focusedMapActivity.location_name}</Text>
                <Text style={styles.mapFocusLocation} numberOfLines={1}>
                  📅 {displayEventTime(focusedMapActivity.start_at)}
                </Text>
                <Text style={styles.mapFocusLocation93} numberOfLines={1}>
                  ⏱ {focusedMapFacts93?.durationLabel ?? 'Duration unavailable'}
                </Text>
              </View>
              <View style={styles.mapFocusActions}>
                <Pressable accessibilityRole="button" accessibilityLabel="Open focused activity details"
                  style={styles.mapFocusOpen}
                  onPress={() => openActivityDetails(focusedMapActivity, 'explore')}>
                  <Text style={styles.mapFocusOpenText}>Details ›</Text>
                </Pressable>
                {!!token && !!userId && <Pressable accessibilityRole="button"
                  accessibilityLabel={!favoriteReady
                    ? (favoriteError ? 'Retry loading saved activities' : 'Loading saved activities')
                    : (favoriteIds.includes(focusedMapActivity.id)
                      ? 'Remove focused activity from favorites' : 'Save focused activity to favorites')}
                  accessibilityState={{ disabled: favoriteBusy || (!favoriteReady && !favoriteError) }}
                  disabled={favoriteBusy || (!favoriteReady && !favoriteError)}
                  onPress={() => {
                    if (!favoriteReady) {
                      if (favoriteError) setFavoriteRefresh(value => value + 1);
                      return;
                    }
                    void toggleFavorite(focusedMapActivity.id);
                  }}
                  style={[styles.mapFocusSave,
                    (favoriteBusy || (!favoriteReady && !favoriteError)) && styles.mapShowAllDisabled]}>
                  <Text style={styles.mapFocusSaveText}>
                    {!favoriteReady ? (favoriteError ? 'Retry saved' : 'Loading saves…') :
                      favoriteBusy ? 'Saving…' :
                      favoriteIds.includes(focusedMapActivity.id) ? '★ Saved' : '☆ Save'}
                  </Text>
                </Pressable>}
              </View>
            </View>}
            {focusedMapActivity && <View style={styles.mapFocusShortcuts93}>
              <Pressable accessibilityRole="button"
                accessibilityLabel="Show selected map activity in list"
                onPress={showFocusedInList93}
                style={styles.mapFocusShortcutButton93}>
                <Text style={styles.mapFocusShortcutText93}>☷ Show in List</Text>
              </Pressable>
              <Pressable accessibilityRole="button"
                accessibilityLabel="Close selected map preview"
                onPress={()=>{setMapFocusId(null);if(mapIsReady)showAllVisiblePins();}}
                style={styles.mapFocusShortcutButton93}>
                <Text style={styles.mapFocusShortcutText93}>✕ Close preview</Text>
              </Pressable>
            </View>}
            {focusedMapActivity && focusedPinPosition.total > 1 && <View style={styles.mapPinBrowseRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous map activity"
                style={styles.mapPinBrowseButton} onPress={() => browseMapPin(-1)}>
                <Text style={styles.mapPinBrowseText}>‹ Previous</Text>
              </Pressable>
              <Text style={styles.mapPinBrowseHint}>Browse filtered map pins</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Next map activity"
                style={styles.mapPinBrowseButton} onPress={() => browseMapPin(1)}>
                <Text style={styles.mapPinBrowseText}>Next ›</Text>
              </Pressable>
            </View>}

          </View>}

          {exploreMode === 'list' && focusedMapActivity && <View style={styles.mapListReturn93}
            onLayout={event=>{
              if(pendingListScroll93.current){
                pendingListScroll93.current=false;
                const y=Math.max(0,exploreSectionY.current+event.nativeEvent.layout.y-12);
                mainScrollRef.current?.scrollTo({y,animated:true});
              }
            }}>
            <View style={styles.mapListReturnCopy93}>
              <Text style={styles.mapListReturnOverline93}>Selected from map</Text>
              <Text style={styles.mapListReturnTitle93} numberOfLines={2}>
                {focusedMapActivity.title}
              </Text>
              <Text style={styles.mapListReturnMeta93} numberOfLines={1}>
                📍 {focusedMapActivity.location_name}
              </Text>
            </View>
            <View style={styles.mapListReturnActions93}>
              <Pressable accessibilityRole="button"
                accessibilityLabel="Open selected list activity details"
                onPress={()=>openActivityDetails(focusedMapActivity,'explore')}
                style={styles.mapListReturnButton93}>
                <Text style={styles.mapListReturnButtonText93}>Details</Text>
              </Pressable>
              <Pressable accessibilityRole="button"
                accessibilityLabel="Return to selected event on map"
                onPress={()=>showActivityOnMap(focusedMapActivity)}
                style={styles.mapListReturnButton93}>
                <Text style={styles.mapListReturnButtonText93}>⌖ Map</Text>
              </Pressable>
              <Pressable accessibilityRole="button"
                accessibilityLabel="Dismiss selected event from list"
                onPress={()=>setMapFocusId(null)}
                style={styles.mapListReturnDismiss93}>
                <Text style={styles.mapListReturnButtonText93}>✕</Text>
              </Pressable>
            </View>
          </View>}

          {!exploreResults.length ? <View style={styles.exploreEmpty}>
            <Text style={styles.emptyEmoji}>🧭</Text>
            <Text style={styles.emptyTitle}>{favoritesOnly?'No available favorites':connection==='Unable to load activities. Tap Refresh.'?'Could not load activities':category&&!(categoryTotals109.get(category.trim().toLocaleLowerCase())||0)?`No ${category} activities yet`:liveDiscoverable.length===0?'No upcoming activities yet':'No activities match these filters'}</Text>
            <Text style={styles.emptyDescription}>{favoritesOnly
              ?'Tap ⭐ on an activity to save it. Only discoverable active activities appear here.'
              :connection==='Unable to load activities. Tap Refresh.'?'Check your connection and tap Refresh.':liveDiscoverable.length===0?'Check back later or refresh for new activities.':'Try a different category, date or search phrase.'}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Clear Explore filters"
              onPress={() => { setCategory(''); setSearch(''); setTimeFilter('all'); setRegistrationOpenOnly(false); setExploreSortMode('relevance'); setVisibleLimit(20); setFiltersExpanded(false); }}
              style={styles.resetFilters}>
              <Text style={styles.resetFiltersText}>Clear filters</Text>
            </Pressable>
          </View> : <>
            {exploreMode === 'map' && <Text style={styles.previewLabel}>{search.trim() ? 'Best matches' : 'Coming up soon'}</Text>}
            {(exploreMode === 'map' ? exploreResults.slice(0, 3) : exploreResults.slice(0, visibleLimit))
              .map(activity => <ExploreActivityCard key={activity.id}
                activity={activity} compact={exploreMode === 'map'} now={discoveryNow} night334
                onOpen={() => openActivityDetails(activity, 'explore')}
                onShowOnMap={exploreMode === 'list' && hasValidActivityCoordinates(activity)
                  ? () => showActivityOnMap(activity) : undefined} />)}
            {exploreMode === 'map' && exploreResults.length > 3 &&
              <Pressable accessibilityRole="button" accessibilityLabel="See all activities in list view"
                onPress={() => { setExploreMode('list'); setVisibleLimit(20); }}
                style={styles.moreButton}>
                <Text style={styles.moreButtonText}>See all {exploreResults.length} activities in List →</Text>
              </Pressable>}
            {exploreMode === 'list' && exploreResults.length > visibleLimit &&
              <Pressable accessibilityRole="button" accessibilityLabel="Load more activities"
                onPress={() => setVisibleLimit(count => count + 20)} style={styles.moreButton}>
                <Text style={styles.moreButtonText}>Show more ({exploreResults.length - visibleLimit} remaining)</Text>
              </Pressable>}
          </>}
        </View>}
        {token && screen === 'joined' && <MyEventsPanel key={userId}
          accountId={userId??''}
          participations={mine} unreadCounts={unreadCounts} now={discoveryNow}
          calendarOrganized={calendarOrganizedFor === userId ? organizedChats : []}
          calendarSaved={favoriteReady ? items.filter(a => favoriteIds.includes(a.id)) : []}
          calendarSchedulesReady={calendarOrganizedFor===userId}
          onCreateCalendarEvent={(dayKey,startMinutes) => {
            const prepared=startMinutes===undefined?
              calendarCreateDraft55(dayKey,Date.now()):
              calendarCreateDraft55(dayKey,Date.now(),startMinutes);
            if(!userId || !prepared){
              Alert.alert('Cannot create on this day',
                'Choose an upcoming day within the next 14 days.');
              return;
            }
            setCalendarCreateIntent55({
              accountId:userId,dayKey,requestId:++calendarCreateSequence55.current,
              ...(startMinutes===undefined?{}:{startMinutes}),
            });
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('organize');
          }}
          onCreateCalendarDuration59={(dayKey,startMinutes,durationMinutes)=>{
            // v59 uses a separately validated, account-bound duration intent.
            // The existing two-hour shortcut above remains backward compatible.
            const prepared=calendarCreateDraft55(
              dayKey,Date.now(),startMinutes,durationMinutes);
            if(!userId||calendarOrganizedFor!==userId||!prepared){
              Alert.alert('Cannot create in this time window',
                'Choose a valid free time within the next 14 days.');
              return;
            }
            setCalendarCreateIntent55({
              accountId:userId,dayKey,requestId:++calendarCreateSequence55.current,
              startMinutes,durationMinutes,
            });
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('organize');
          }}
          onOpenCalendarEvent={activityId => {
            const activity = mine.find(p => p.activity_id === activityId && p.left_at === null)?.activity
              ?? organizedChats.find(a => a.id === activityId)
              ?? (favoriteReady && favoriteIds.includes(activityId)
                ? items.find(a => a.id === activityId) : undefined);
            if (!activity) return;
            openActivityDetails(activity, 'joined'); setScreen('explore');
          }}
          busy={busy} chatEnabled={!!userId}
          onRefresh={() => void action(async () => { await loadMine(); })}
          onBrowse={() => { setSelected(null); setScreen('explore'); }}
          onOpenFullCalendar={()=>{
            setSelected(null);
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('calendar');
          }}
          onOpenCalendarDate65={dayKey=>{
            if(!userId)return;
            setCalendarDay63({accountId:userId,dayKey});
            setSelected(null);
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('calendar');
          }}
          onOpenChat={p => {
            if (!userId || busy || p.left_at !== null) return;
             if (!token || !isForeground || !chatWindowOpen119(p.activity, Date.now())) return;
            setJoinedChatOrigin('joined'); setJoinedChatActivity(p.activity);
          }}
          onOpenDetails={p => {
            openActivityDetails(p.activity, 'joined'); setScreen('explore');
          }}
          inviteToken87={token}
          onInviteFriend87={(row,peer)=>{
            if(!userId||!token||busy||
              !mine.some(p=>p.activity_id===row.activity_id&&p.left_at===null))return;
            const prepared=prepareMyEventInvite87(row,peer,userId,Date.now());
            if(!prepared){
              Alert.alert('Invitation unavailable',
                'This activity cannot be shared right now. Refresh My Events.');
              return;
            }
            // Only a local unsent composer preview. Sender still taps Send.
            profileChatOrigin329.current=null;
            setInviteIntent70(prepared);
            setSelected(null);
            setDirectPeer(peer);
            setScreen('chats');
          }} />}
        {token && userId && screen === 'calendar' && <CalendarScreen63
          key={userId} accountId={userId} participations={mine}
          initialSelectedDay63={calendarDay63?.accountId===userId?calendarDay63.dayKey:null}
          onSelectedDayChange63={dayKey=>setCalendarDay63({accountId:userId,dayKey})}
          organized={calendarOrganizedFor===userId?organizedChats:[]}
          saved={favoriteReady?items.filter(a=>favoriteIds.includes(a.id)):[]}
          now={discoveryNow} schedulesReady={calendarOrganizedFor===userId}
          refreshing={busy}
          onBack={()=>{
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('joined');
          }}
          onRefresh={()=>void action(async()=>{
            const generation=sessionEpoch.current.snapshot();
            const account=userId;
            const [rows]=await Promise.all([
              api<Activity[]>('/me/organized',token),loadMine(),
            ]);
            if(!sessionEpoch.current.isCurrent(generation)||!Array.isArray(rows))return;
            setOrganizedChats(rows);
            setCalendarOrganizedFor(account);
          })}
          onOpen={activityId=>{
            const activity=mine.find(p=>p.activity_id===activityId&&p.left_at===null)?.activity
              ?? (calendarOrganizedFor===userId?organizedChats.find(a=>a.id===activityId):undefined)
              ?? (favoriteReady&&favoriteIds.includes(activityId)
                ?items.find(a=>a.id===activityId):undefined);
            if(!activity)return;
            openActivityDetails(activity,'calendar');
            setScreen('explore');
          }}
          onOpenChats64={()=>{
            setSelected(null);
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('chats');
          }}
          onOpenChat64={activityId=>{
            if(busy||!userId)return;
            // Only the currently signed-in user's membership or verified
            // organizer feed can authorize presenting this shortcut. Never
            // turn a Saved ★ favorite into membership.
            const membership=mine.find(row=>
              row.activity_id===activityId&&row.left_at===null);
            const joined=membership?.activity;
            const organized=calendarOrganizedFor===userId?
              organizedChats.find(row=>row.id===activityId):undefined;
            const activity=joined??organized;
            const kind=joined?'joined':organized?'organized':null;
            if(!activity||!kind||
              !calendarChatEligible64(kind,activity,Date.now())){
              Alert.alert('Chat unavailable',
                'Join an active event or check its chat closing time.');
              return;
            }
            setJoinedChatOrigin('calendar');
            setJoinedChatActivity(activity);
          }}
          onCreateOnDay={(dayKey,startMinutes)=>{
            const prepared=startMinutes===undefined?
              calendarCreateDraft55(dayKey,Date.now()):
              calendarCreateDraft55(dayKey,Date.now(),startMinutes);
            if(calendarOrganizedFor!==userId||!prepared){
              Alert.alert('Cannot create on this day',
                'Choose a future time within 14 days once your calendar is ready.');
              return;
            }
            setCalendarCreateIntent55({
              accountId:userId,dayKey,requestId:++calendarCreateSequence55.current,
              ...(startMinutes===undefined?{}:{startMinutes}),
            });
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('organize');
          }}
          onCreateWithDuration59={(dayKey,startMinutes,durationMinutes)=>{
            const prepared=calendarCreateDraft55(dayKey,Date.now(),startMinutes,durationMinutes);
            if(calendarOrganizedFor!==userId||!prepared){
              Alert.alert('Cannot create in this time window',
                'Choose a valid free time within the next 14 days.');
              return;
            }
            setCalendarCreateIntent55({
              accountId:userId,dayKey,requestId:++calendarCreateSequence55.current,
              startMinutes,durationMinutes,
            });
            mainScrollRef.current?.scrollTo({y:0,animated:false});
            setScreen('organize');
          }} />}
        {token && screen === 'chats' && userId && <UnifiedChatsPanel key={userId}
          accountId={userId} authToken={token} groups={inboxRows} directs={directInboxRows}
          loading={inboxLoading || directInboxLoading}
          error={[inboxError, directInboxError].filter(Boolean).join(' ')}
          isForeground={isForeground}
          onRefresh={refreshChats292}
          onOpenGroup={openChatFromInbox}
          onOpenPrivate={peer => {profileChatOrigin329.current=null;setDirectPeer(peer);}}
          onOpenSaved={()=>setSavedOpen(true)}
          onScrollToTop170={()=>mainScrollRef.current?.scrollTo({y:0,animated:true})}
          mutedKeys={muteReady?mutedKeys:[]} mutedLoaded={muteReady}
          muteError={muteError} onToggleMute={toggleChatMute} />}
        {token && screen === 'profile' && <ProfilePanel key={userId??'unverified'} email={email} displayName={displayName} userId={userId}
          incomingRequests={incomingFriendRequests}
          onFriendsChanged={() => setFriendRequestsRefreshTick(current => current + 1)}
          onScrollToRequests={sectionY => mainScrollRef.current?.scrollTo({
            y: Math.max(0, sectionY - 8), animated: true,
          })}
          activeEvents={mine.filter(event => event.left_at === null).length}
          checkedInEvents={mine.filter(event => event.left_at === null && event.attendance_status === 'CHECKED_IN').length}
          upcomingEvents={profileSummary.upcoming} nextEvent={profileSummary.nextEvent}
          onOpenMyEvents={() => {
            mainScrollRef.current?.scrollTo({ y: 0, animated: false });
            setScreen('joined');
          }}
          onExplore={() => {
            // Explore always opens discovery, never an old selected detail.
            setSelected(null);
            mainScrollRef.current?.scrollTo({ y: 0, animated: false });
            setScreen('explore');
          }}
          onSaveName={saveProfileName} onSaveUsername={saveUsername} username={username}
          socialProfile={socialProfile} onSaveSocial={saveSocialProfile} authToken={token}
          onUploadAvatar={uploadProfilePhoto} onDeleteAvatar={deleteProfilePhoto}
          onOpenDirectMessage={peer => {
            if(!userId||!token||!sessionEpoch.current.isCurrent(renderedGeneration))return;
            profileChatOrigin329.current={accountId:userId,peerId:peer.user_id};
            setInviteIntent70(null);setDirectPeer(peer);setScreen('chats');
          }}
          onSignOut={logout}
          onSwitchAccount={() => { void switchAccount(); }} />}
        {token && userId && screen === 'organize' && <OrganizerPanel key={userId} token={token} accountId={userId}
          calendarCreateIntent={calendarCreateIntent55?.accountId===userId?calendarCreateIntent55:null}
          onCalendarCreateHandled={()=>setCalendarCreateIntent55(null)}
          onEditorStepChange={() => mainScrollRef.current?.scrollTo({ y: 0, animated: true })}
          onManagementOpen={() => mainScrollRef.current?.scrollTo({ y: 0, animated: true })}
          isForeground={isForeground} request={api} unreadByActivity={unreadCounts}
          onOpenMessages={activity => {
             if (!isForeground || !chatWindowOpen119(activity, Date.now())) return;
            setJoinedChatOrigin('organize'); setJoinedChatActivity(activity);
          }}
          onSaved={async (activity, openAfterSave = true) => {
            if (!sessionEpoch.current.isCurrent(renderedGeneration)) return;
            const generation = renderedGeneration;
            // Confirmed terminal state must hide the event even if refresh fails.
            if(activity.status==='CANCELLED'||activity.status==='COMPLETED'){
              exploreRead312.current.begin();
              setItems(previous=>previous.filter(item=>item.id!==activity.id));
              setOrganizedChats(previous=>previous.map(item=>item.id===activity.id?{...item,status:activity.status,registration_open:false}:item));
              setMine(previous=>previous.map(row=>row.activity?.id===activity.id?{...row,activity:{...row.activity,status:activity.status,registration_open:false}}:row));
            }
            const refreshes = await Promise.allSettled([loadActivities(), loadMine()]);
            if (!sessionEpoch.current.isCurrent(generation)) return;
            if (refreshes.some(result => result.status === 'rejected')) {
              setConnection('Activity saved. Some lists could not refresh; try Refresh later.');
            }
            if (openAfterSave) {
              openActivityDetails(activity, 'organize'); setScreen('explore');
            } else {
              setSelected(previous => previous?.id === activity.id ? activity : previous);
            }
          }} />}
        {!!connection && <Text style={[styles.error,{color:NIGHT334.dangerText}]}>{connection}</Text>}
      </ScrollView>
      {token && <BottomTabs active={screen==='calendar'?'joined':screen} onSelect={next=>{profileChatOrigin329.current=null;setScreen(next);}}
        dark178={screen==='chats'||screen==='explore'||screen==='joined'||screen==='calendar'||screen==='organize'||screen==='profile'}
        joinedUnread={joinedUnread} organizerUnread={organizerUnread} totalUnread={combinedUnread}
        profileRequests={incomingFriendRequests} />}
      </>}
      {token&&userId&&savedOpen&&<SavedMessagesPanel
        key={userId} token={token} accountId={userId}
        onClose={()=>setSavedOpen(false)}/>}
      {token&&userId&&forwardText!==null&&(!chatOpen||groupWindowOpen309)&&(!joinedChatActivity||joinedWindowOpen309)&&<ForwardMessagePicker
        key={userId} text={forwardText} groups={inboxRows} directs={directInboxRows}
        onClose={()=>setForwardText(null)} onSend={sendForwardText}/>}
    </SafeAreaView>
  );
}

function AuthButton298({title,onPress,disabled=false,tone='primary'}:{title:string;onPress:()=>void;disabled?:boolean;tone?:'primary'|'outline'|'link'}){
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={[tone==='primary'?styles.authPrimary298:tone==='outline'?styles.authOutline298:styles.authLink298,disabled&&styles.authDisabled298]}>
    <Text style={tone==='primary'?styles.authPrimaryText298:styles.authLinkText298}>{title}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  authSafe298:{flex:1,backgroundColor:AM108.canvas},
  authContent298:{flexGrow:1,justifyContent:'center',paddingHorizontal:AM108.spacing.lg,paddingVertical:AM108.spacing.xl,gap:AM108.spacing.lg},
  authBrand298:{position:'relative',overflow:'hidden',alignItems:'flex-start',gap:10,
    backgroundColor:AM108.ink,borderRadius:AM108.radius.card,padding:AM108.spacing.xl},
  authOrbit305:{position:'absolute',width:210,height:210,borderRadius:105,
    right:-105,top:-105,backgroundColor:AM108.primary,opacity:0.65},
  authOrbitInner305:{position:'absolute',width:92,height:92,borderRadius:46,
    right:-36,top:11,borderWidth:1,borderColor:AM108.lime,opacity:0.5},
  authBrandRow305:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:10},
  authLogo298:{width:42,height:42,borderRadius:13,backgroundColor:AM108.primary,
    alignItems:'center',justifyContent:'center'},
  authLogoText298:{fontSize:25,fontWeight:'900',color:AM108.surface},
  authLogoDot298:{position:'absolute',right:5,bottom:6,width:8,height:8,borderRadius:4,backgroundColor:AM108.lime},
  authWordmark298:{fontSize:20,fontWeight:'800',letterSpacing:-0.6,color:AM108.surface,flexShrink:1},
  authEyebrow305:{fontSize:10,fontWeight:'800',letterSpacing:1.5,color:AM108.lime},
  authDisplay305:{fontSize:AM108.type.display,lineHeight:40,fontWeight:'800',letterSpacing:-1.2,color:AM108.surface},
  authTagline298:{fontSize:AM108.type.body,lineHeight:22,color:'#D6E0F6',maxWidth:'95%'},
  authForm298:{gap:12,backgroundColor:AM108.surface,borderRadius:AM108.radius.card,
    borderWidth:1,borderColor:AM108.border,padding:AM108.spacing.lg},
  authLoading298:{alignItems:'center',gap:12,padding:20},
  authTitle298:{fontSize:25,fontWeight:'800',color:AM108.ink,letterSpacing:-0.7},
  authIntro305:{fontSize:14,lineHeight:20,color:AM108.textSecondary,marginBottom:4},
  authInput298:{minHeight:56,borderWidth:1,borderColor:AM108.line,backgroundColor:AM108.canvas,
    borderRadius:AM108.radius.button,paddingHorizontal:15,paddingVertical:12,fontSize:16,color:AM108.ink},
  authPasswordRow298:{flexDirection:'row',alignItems:'center',backgroundColor:AM108.canvas,
    borderRadius:AM108.radius.button,borderWidth:1,borderColor:AM108.line},
  authPasswordInput298:{flex:1,borderWidth:0,backgroundColor:'transparent'},
  authPasswordToggle298:{minHeight:48,minWidth:64,justifyContent:'center',alignItems:'center'},
  authActions298:{gap:8,marginTop:4},
  authPrimary298:{minHeight:54,borderRadius:AM108.radius.button,alignItems:'center',justifyContent:'center',
    backgroundColor:AM108.primary,paddingHorizontal:18},
  authOutline298:{minHeight:50,borderRadius:AM108.radius.button,borderWidth:1,borderColor:AM108.primary,
    alignItems:'center',justifyContent:'center',paddingHorizontal:18},
  authLink298:{minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:10},
  authPrimaryText298:{color:AM108.surface,fontSize:16,fontWeight:'800',textAlign:'center'},
  authLinkText298:{color:AM108.primaryDark,fontSize:15,fontWeight:'700',textAlign:'center'},
  authDisabled298:{opacity:0.45},
  authHint298:{color:AM108.textSecondary,fontSize:13,lineHeight:19},
  authFooter298:{color:AM108.textSecondary,fontSize:12,textAlign:'center',marginTop:4},
  guestSignIn298:{alignSelf:'flex-end',minHeight:44,justifyContent:'center',paddingHorizontal:12},
  container: {flex:1,backgroundColor:AM108.canvas}, scroll:{flex:1},
  chatsSafe178:{backgroundColor:'#141518'},
  chatsScroll178:{backgroundColor:'#141518'},
  chatsContent178:{backgroundColor:'#141518',padding:0,gap:0,paddingBottom:14},
  exploreSafe334:{backgroundColor:NIGHT334.canvas},
  exploreContent334:{backgroundColor:NIGHT334.canvas,padding:14,gap:12,paddingBottom:24},
  exploreSection: { gap:7,paddingHorizontal:2,paddingVertical:4 },
  favoriteTabs:{flexDirection:'row',gap:7,marginVertical:0},
  favoriteTab:{backgroundColor:NIGHT334.control,paddingVertical:11,
    paddingHorizontal:16,borderRadius:22,minHeight:44,justifyContent:'center'},
  favoriteTabActive:{backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent,borderWidth:1},
  favoriteTabText:{color:NIGHT334.muted,fontSize:12,fontWeight:'700'},
  favoriteTabTextActive:{color:NIGHT334.onAccent,fontWeight:'800'},
  favoritesNotice:{flexDirection:'row',gap:9,padding:11,backgroundColor:NIGHT334.notice,borderRadius:10,alignItems:'center'},
  favoritesNoticeText:{flex:1,color:NIGHT334.noticeText,fontSize:12},
  favoriteNoticeAction:{color:NIGHT334.accent,fontSize:12,fontWeight:'800'},
  exploreHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  exploreIntro: { flex: 1, gap: 3 },
  exploreEyebrow305:{fontSize:9,fontWeight:'800',letterSpacing:1.2,color:NIGHT334.muted},
  exploreHeading: {fontSize:AM108.type.display,fontWeight:'800',color:NIGHT334.text,letterSpacing:-1.2},
  exploreSubheading: {fontSize:14,color:NIGHT334.muted,lineHeight:20},
  refreshButton: { width: 44, height: 44, backgroundColor:NIGHT334.control,
    alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  refreshDisabled: { opacity: 0.45 },
  refreshText: { fontSize: 27, color:NIGHT334.accent, lineHeight: 30 },
  mapPickerToggle94:{minHeight:44,flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',paddingHorizontal:12,paddingVertical:7,
    backgroundColor:NIGHT334.control,borderBottomWidth:1,borderColor:NIGHT334.border,gap:8},
  mapPickerToggleTitle94:{fontSize:12,fontWeight:'800',color:NIGHT334.text,flex:1},
  mapPickerToggleSummary94:{fontSize:11,color:NIGHT334.accent,fontWeight:'700'},
  mapPickerToggleArrow94:{fontSize:20,color:NIGHT334.accent,minWidth:18,textAlign:'center'},
  mapQuickPicker91:{padding:10,borderRadius:13,borderColor:NIGHT334.border,
    borderWidth:1,backgroundColor:NIGHT334.surface,gap:8},
  mapQuickPickerHeader91:{flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',gap:8},
  mapQuickPickerTitle91:{fontSize:12,fontWeight:'800',color:NIGHT334.text,flexShrink:1},
  mapQuickPickerCount91:{fontSize:11,fontWeight:'700',color:NIGHT334.muted},
  mapQuickPickerRow91:{gap:8,paddingVertical:2,paddingRight:5},
  mapQuickPickerChip91:{minWidth:142,maxWidth:172,minHeight:58,
    paddingHorizontal:11,paddingVertical:9,borderRadius:11,justifyContent:'center',
    backgroundColor:NIGHT334.control,borderWidth:1,borderColor:NIGHT334.border,gap:4},
  mapQuickPickerSelected91:{backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  mapQuickPickerName91:{fontSize:12,color:NIGHT334.text,fontWeight:'800'},
  mapQuickPickerNameSelected91:{color:NIGHT334.onAccent},
  mapQuickPickerPlace91:{fontSize:10,color:NIGHT334.muted},
  mapQuickPickerHint91:{fontSize:10,color:NIGHT334.muted,textAlign:'center'},
  mapFocusLocation93:{fontSize:11,color:NIGHT334.muted,fontWeight:'700'},
  mapFocusShortcuts93:{flexDirection:'row',alignItems:'center',gap:8,
    paddingHorizontal:10,paddingVertical:8,backgroundColor:NIGHT334.surface},
  mapFocusShortcutButton93:{flex:1,minHeight:44,alignItems:'center',
    justifyContent:'center',backgroundColor:NIGHT334.control,borderRadius:10,
    paddingHorizontal:6},
  mapFocusShortcutText93:{color:NIGHT334.accent,fontWeight:'800',fontSize:12},
  mapListReturn93:{backgroundColor:NIGHT334.surface,borderRadius:13,
    padding:12,borderWidth:1,borderColor:NIGHT334.border,gap:8},
  mapListReturnCopy93:{gap:3},
  mapListReturnOverline93:{fontSize:10,color:NIGHT334.muted,fontWeight:'800'},
  mapListReturnTitle93:{fontSize:14,color:NIGHT334.text,fontWeight:'800'},
  mapListReturnMeta93:{fontSize:11,color:NIGHT334.muted},
  mapListReturnActions93:{flexDirection:'row',alignItems:'center',gap:8},
  mapListReturnButton93:{flex:1,minHeight:44,justifyContent:'center',
    alignItems:'center',backgroundColor:NIGHT334.control,borderRadius:10},
  mapListReturnDismiss93:{minWidth:44,minHeight:44,justifyContent:'center',
    alignItems:'center',backgroundColor:NIGHT334.control,borderRadius:10},
  mapListReturnButtonText93:{fontWeight:'800',fontSize:12,color:NIGHT334.accent},
  mapQuickPageNav92:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:5},
  mapQuickPageButton92:{minHeight:44,justifyContent:'center',alignItems:'center',
    paddingHorizontal:10,backgroundColor:NIGHT334.control,borderRadius:10},
  mapQuickPageDisabled92:{opacity:0.4},
  mapQuickPageText92:{fontSize:11,fontWeight:'800',color:NIGHT334.accent},
  exploreSearchRow: { flexDirection:'row',alignItems:'center',
    backgroundColor:NIGHT334.search,borderRadius:19,borderWidth:1,
    borderColor:NIGHT334.border,minHeight:50,paddingHorizontal:14,gap:8 },
  searchGlyph: { fontSize: 25, color:NIGHT334.muted },
  exploreSearchInput: { flex: 1, fontSize: 16, color:NIGHT334.text, paddingVertical: 12 },
  clearSearch: { padding: 7 }, clearSearchText: { color:NIGHT334.accent, fontSize: 13 },
  quickDiscover90:{gap:4,paddingVertical:0},
  quickDiscoverHeading90:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  quickDiscoverTitle90:{fontSize:12,fontWeight:'800',color:NIGHT334.text},
  quickDiscoverCount90:{fontSize:11,color:NIGHT334.muted,flexShrink:1},
  quickDiscoverChips90:{gap:7,alignItems:'center',paddingVertical:2,paddingRight:4},
  quickDiscoverChip90:{minHeight:44,justifyContent:'center',paddingHorizontal:12,
    borderRadius:22,borderWidth:1,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  quickDiscoverChipActive90:{backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  quickDiscoverChipText90:{fontSize:12,color:NIGHT334.muted,fontWeight:'700'},
  quickDiscoverChipTextActive90:{color:NIGHT334.onAccent,fontWeight:'800'},
  quickDiscoverList90:{minHeight:44,alignItems:'center',justifyContent:'center',
    borderRadius:10,backgroundColor:NIGHT334.control,paddingHorizontal:12},
  quickDiscoverListText90:{fontSize:12,fontWeight:'800',color:NIGHT334.accent},
  quickMatches: { backgroundColor:NIGHT334.surface, borderRadius: 13, padding: 10,
    borderWidth: 1, borderColor:NIGHT334.border, gap: 5 },
  quickMatchesLabel: { color:NIGHT334.text, fontWeight: '700', fontSize: 12, padding: 3 },
  quickMatchRow: { flexDirection: 'row', alignItems: 'center', gap: 9,
    minHeight: 49, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 9,
    backgroundColor:NIGHT334.control },
  quickMatchCopy: { flex: 1, gap: 3 },
  quickMatchTitle: { color:NIGHT334.text, fontWeight: '700', fontSize: 13 },
  quickMatchLocation: { color:NIGHT334.muted, fontSize: 11 },
  quickMatchArrow: { color:NIGHT334.accent, fontSize: 22 },
  compactFiltersHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  compactFiltersToggle: { flex: 1, minHeight: 48, borderRadius: 16,
    backgroundColor:NIGHT334.control, borderColor:NIGHT334.border, borderWidth: 1,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  compactFiltersCopy: { flex: 1, gap: 2 },
  compactFiltersTitle: { color:NIGHT334.text, fontSize: 13, fontWeight: '800' },
  compactFiltersSummary: { color:NIGHT334.muted, fontSize: 11 },
  compactFiltersChevron: { color:NIGHT334.accent, fontSize: 23, paddingLeft: 8 },
  compactFiltersClear: { minHeight: 44, paddingHorizontal: 11,
    borderRadius: 11, backgroundColor:NIGHT334.control, justifyContent: 'center' },
  compactFiltersClearText: { color:NIGHT334.accent, fontSize: 12, fontWeight: '800' },
  compactFiltersPanel: { backgroundColor:NIGHT334.surface, borderColor:NIGHT334.border,
    borderWidth: 1, borderRadius: 13, padding: 11, gap: 12 },
  timeFilterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeFilter: { paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor:NIGHT334.control, borderRadius: 11, borderWidth: 1, borderColor:NIGHT334.border },
  timeFilterActive: { backgroundColor:NIGHT334.accent, borderColor:NIGHT334.accent },
  timeFilterText: { color:NIGHT334.muted, fontWeight: '600', fontSize: 12 },
  timeFilterTextActive: { color:NIGHT334.onAccent, fontWeight: '800' },
  refineControls: { gap: 4 },
  registrationToggle: { alignSelf: 'flex-start', minHeight: 43, justifyContent: 'center',
    backgroundColor:NIGHT334.control, borderRadius: 12, borderWidth: 1,
    borderColor:NIGHT334.border, paddingVertical: 10, paddingHorizontal: 13 },
  registrationToggleActive: { backgroundColor:NIGHT334.greenSurface, borderColor:NIGHT334.greenText },
  registrationToggleText: { color:NIGHT334.muted, fontSize: 13, fontWeight: '700' },
  registrationToggleTextActive: { color:NIGHT334.greenText },
  registrationHint: { color:NIGHT334.muted, fontSize: 11 },
  sortControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  sortLabel: { fontSize: 12, color:NIGHT334.muted, fontWeight: '700', marginRight: 3 },
  sortChip: { backgroundColor:NIGHT334.control, borderRadius: 11,
    paddingHorizontal: 11, paddingVertical: 9, borderWidth: 1, borderColor:NIGHT334.border },
  sortChipActive: { backgroundColor:NIGHT334.accent, borderColor:NIGHT334.accent },
  sortChipText: { fontSize: 12, color:NIGHT334.muted, fontWeight: '700' },
  sortChipTextActive: { color:NIGHT334.onAccent, fontWeight: '800' },
  resultsHeader: { flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 10 },
  resultsLabel:{color:NIGHT334.text,fontSize:14,fontWeight:'900',flex:1},
  modeToggle:{flexDirection:'row',padding:4,gap:3,
    backgroundColor:NIGHT334.control,borderRadius:18},
  modeButton:{paddingHorizontal:13,paddingVertical:8,minHeight:44,
    justifyContent:'center',borderRadius:14},
  modeButtonActive:{backgroundColor:NIGHT334.accent},
  modeText: { color:NIGHT334.muted, fontSize: 12, fontWeight: '700' },
  modeTextActive: { color:NIGHT334.onAccent },
  mapToolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 9, paddingHorizontal: 3 },
  mapToolbarSummary: { color:NIGHT334.muted, fontSize: 12, fontWeight: '700', flex: 1 },
  mapBrowseStartButton: { backgroundColor:NIGHT334.control, borderRadius: 11,
    paddingHorizontal: 10, minHeight: 41, justifyContent: 'center' },
  mapBrowseStartText: { color:NIGHT334.accent, fontSize: 12, fontWeight: '800' },
  mapShowAllButton: { backgroundColor:NIGHT334.control, borderRadius: 11,
    paddingHorizontal: 12, paddingVertical: 10, minHeight: 41, justifyContent: 'center' },
  mapShowAllDisabled: { opacity: 0.45 },
  mapShowAllText: { color:NIGHT334.accent, fontSize: 12, fontWeight: '800' },
  mapContainer:{backgroundColor:NIGHT334.surface,borderRadius:18,overflow:'hidden',
    borderWidth:1,borderColor:NIGHT334.border},
  mapHeader307:{padding:AM108.spacing.md,flexDirection:'row',alignItems:'center',gap:8},
  mapHeaderCopy307:{flex:1,gap:3},
  mapHeaderTitle307:{fontSize:AM108.type.title,fontWeight:'800',color:NIGHT334.text},
  mapHeaderHint307:{fontSize:12,lineHeight:18,color:NIGHT334.muted},
  mapPinCount307:{color:NIGHT334.accent,fontSize:12,fontWeight:'700',backgroundColor:NIGHT334.control,
    borderRadius:12,paddingHorizontal:10,paddingVertical:7,flexShrink:1},
  exploreMap: { height: 315, width: '100%' },
  mapFocusBanner: { padding: AM108.spacing.lg, flexDirection: 'row', flexWrap:'wrap',alignItems: 'center', gap: 12,
    backgroundColor:NIGHT334.surface, borderTopWidth:1,borderBottomWidth: 1, borderColor:NIGHT334.border },
  mapFocusCounter: { fontSize: 11, fontWeight: '700', color:NIGHT334.accent },
  mapPinBrowseRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor:NIGHT334.surface, paddingHorizontal: 10, paddingVertical: 5, gap: 6 },
  mapPinBrowseButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10,
    borderRadius: 9, backgroundColor:NIGHT334.control },
  mapPinBrowseText: { fontSize: 12, fontWeight: '800', color:NIGHT334.accent },
  mapPinBrowseHint: { flex: 1, textAlign: 'center', fontSize: 10, color:NIGHT334.muted },
  mapFocusCopy: { flex: 1,minWidth:120,gap: 4 },
  mapFocusCategory307:{fontSize:11,fontWeight:'700',color:NIGHT334.accent},
  mapFocusTitle: { fontSize: 17,lineHeight:23,fontWeight: '800', color:NIGHT334.text },
  mapFocusLocation: { fontSize: 11, color:NIGHT334.muted },
  mapFocusActions: { gap: 7, alignItems: 'stretch' },
  mapFocusOpen: { backgroundColor:NIGHT334.accent, borderRadius: 12,minHeight:44,
    paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center',justifyContent:'center' },
  mapFocusSave: { backgroundColor:NIGHT334.control, borderRadius: 9,
    borderWidth: 1, borderColor:NIGHT334.border, minHeight: 44,
    paddingHorizontal: 9, paddingVertical: 8, justifyContent: 'center', alignItems: 'center' },
  mapFocusSaveText: { color:NIGHT334.accent, fontSize: 12, fontWeight: '800' },
  mapFocusOpenText: { color:NIGHT334.onAccent, fontSize: 12, fontWeight: '700' },
  mapAttribution: { fontSize: 10, padding: 6, color:NIGHT334.muted },
  previewLabel: { fontSize: 16, fontWeight: '800', color:NIGHT334.text, marginTop: 2 },
  exploreEmpty: { backgroundColor:NIGHT334.canvas, alignItems: 'center', gap: 9,
    padding: 25, borderRadius: 16 },
  emptyEmoji: { fontSize: 34 },
  emptyTitle: { color:NIGHT334.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  emptyDescription: { color:NIGHT334.muted, textAlign: 'center', fontSize: 13 },
  resetFilters: { marginTop: 7, backgroundColor:NIGHT334.control, borderRadius: 12,
    paddingVertical: 11, paddingHorizontal: 17 },
  resetFiltersText: { color:NIGHT334.accent, fontWeight: '700' },
  moreButton: { backgroundColor:NIGHT334.control, padding: 14, borderRadius: 13, alignItems: 'center' },
  moreButtonText: { color:NIGHT334.accent, fontSize: 13, fontWeight: '800' },
  content: { padding: 16, gap: 16, paddingBottom: 28 },
  quickAccounts: { gap: 9, backgroundColor: '#eef5ff', padding: 13,
    borderRadius: 12, borderWidth: 1, borderColor: '#d0e1f5' },
  quickTitle: { color: '#19395e', fontSize: 15, fontWeight: '700' },
  quickAccount: { backgroundColor: '#fff', borderRadius: 10,
    paddingHorizontal: 13, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', gap: 8 },
  quickAccountEmail: { flex: 1, color: '#1769c2', fontSize: 14, fontWeight: '600' },
  quickAccountArrow: { color: '#1769c2', fontSize: 22, fontWeight: '600' },
  unreadBanner: { backgroundColor: '#eef4ff', borderColor: '#c7d9f8', borderWidth: 1,
    padding: 12, borderRadius: 10 },
  unreadBannerText: { color: '#1258a4', fontWeight: '700', fontSize: 13 },
  activityTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  unreadInline: { color: '#fff', backgroundColor: '#c63b57',
    overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12,
    fontSize: 11, fontWeight: '700' },
  categoryShowcase109:{gap:5,paddingTop:0},
  categoryHeadingRow109:{flexDirection:'row',alignItems:'center',gap:9},
  categoryHeadingCopy109:{flex:1,gap:3},
  categoryHeading109:{fontSize:15,fontWeight:'800',color:NIGHT334.text,letterSpacing:-0.4},
  categorySubheading109:{fontSize:11,color:NIGHT334.muted,fontWeight:'500'},
  categoryClear109:{minHeight:44,minWidth:64,borderRadius:16,
    paddingHorizontal:11,backgroundColor:NIGHT334.control,
    justifyContent:'center',alignItems:'center'},
  categoryClearText109:{color:NIGHT334.accent,fontSize:12,fontWeight:'800'},
  chips:{flexGrow:0},
  chipContent:{gap:7,paddingRight:8,paddingVertical:2},
  chip:{backgroundColor:NIGHT334.surface,paddingHorizontal:9,paddingVertical:7,
    borderRadius:20,borderWidth:1,borderColor:NIGHT334.border},
  categoryTile109:{width:116,minHeight:84,justifyContent:'center',gap:3,
    shadowColor:'#1A3155',shadowOpacity:0.045,shadowRadius:7,
    shadowOffset:{width:0,height:3},elevation:1},
  activeChip:{backgroundColor:NIGHT334.accent,borderRadius:20,borderColor:NIGHT334.accent},
  categoryIcon109:{width:28,height:28,borderRadius:9,
    backgroundColor:NIGHT334.control,justifyContent:'center',alignItems:'center'},
  categoryIconSelected109:{backgroundColor:NIGHT334.accent},
  categoryEmoji109:{fontSize:17},
  chipLabel:{fontSize:13,fontWeight:'900',color:NIGHT334.text,minHeight:17},
  activeChipLabel:{color:NIGHT334.onAccent},
  categoryCount109:{color:NIGHT334.muted,fontSize:10,fontWeight:'800'},
  categoryCountSelected109:{color:NIGHT334.onAccent},
  categorySelectedNote109:{backgroundColor:NIGHT334.control,
    borderRadius:12,paddingVertical:10,paddingHorizontal:13},
  categorySelectedText109:{fontSize:12,fontWeight:'800',color:NIGHT334.accent},
  heading: { fontWeight: '700', fontSize: 28 }, subtitle: { fontWeight: '600', fontSize: 18 },
  section: { gap:10,padding:14,borderWidth:1,borderColor:'#e0e9f3',borderRadius:18,
    backgroundColor:'#fff' },
  input: { padding: 10, borderWidth: 1, borderColor: '#ccd6e0', borderRadius: 8 },
  buttons: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 },
  muted: { color: '#586574', fontSize: 12 }, error: { color: '#9f2d2d' }, confirmed: { color: '#17653d', fontWeight: '600' },
  map: { height: 300, width: '100%' }, message: { padding: 10, backgroundColor: '#f1f5f9', borderRadius: 8 },
  chatEntry: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#eef4fc', gap: 8 },
  chatEntryText: { flex: 1, gap: 4 },
});
