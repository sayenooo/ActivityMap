import React, { useEffect, useMemo, useRef, useState } from 'react';
import {AM108} from './activityMapTheme108';
import MessageActionPopover180 from './MessageActionPopover180';
import {
  ActivityIndicator, Alert, FlatList, Image, Keyboard, Linking, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import type { ViewInstance } from 'react-native';
import { displayEventTime, displayMessageTime } from './timeUI';
import { ApiHttpError, BASE_URL, api } from './api';
import { chatKeyboardOverlap } from './chatKeyboardLayout';
import { visibleChatMessages, pruneConfirmedOutbox } from './chatOutbox';
import MemberProfileCard from './MemberProfileCard';
import { memberAvatarInitial, verifiedMemberFromDirectory } from './memberProfile';
import {filterActivityPeople68} from './activityPeopleSearch68';
import {groupChatHeader98} from './groupChatHeader98';
import {chatAvatarInitials121,pinnedMessagePreview121} from './chatChrome121';
import {groupMessageChrome136} from './groupMessageChrome136';
import {shouldFollowComposer135,shouldUpdateLatestIndicator135} from './chatComposerViewport135';
import {composerFocusOwnsJump280} from './chatComposerFocus280';
import {shouldRestoreCancelEditFocus268} from './chatEditCancelFocus268';
import type {CancelEditFocusTicket268} from './chatEditCancelFocus268';
import {allowSavedEditReturn270} from './chatSavedEditFocus270';
import type {SavedEditTicket270} from './chatSavedEditFocus270';
import {chatMenuFocusTarget269} from './chatMenuFocus269';
import type {ChatMenuFocusTicket269} from './chatMenuFocus269';
import {groupFailedScrollOffset266} from './groupFailedScrollOffset266';
import {contentHeightChanged138} from './chatScrollStability138';
import {nextGroupSearchRetry145} from './chatSearchJump145';
import type {PendingGroupSearch145} from './chatSearchJump145';
import {loadedDayChoices141,loadedDayPage141} from './chatDayNavigator141';
import {chatBubbleGrouping134} from './chatBubbleGrouping134';
import {showGroupBubbleFooter198} from './groupBubbleFooter198';
import {groupDoubleTap199} from './groupDoubleTap199';
import {groupTapInterrupted239} from './groupTapInterruption239';
import {groupReplyState200} from './groupReplyState200';
import {groupComposerOriginal264} from './groupComposerOriginal264';
import {canReturnToGroupComposer265} from './groupComposerReturn265';
import type {GroupComposerReturn265} from './groupComposerReturn265';
import {visibleGroupReply217} from './groupReplyScope217';
import {currentLoadedMenu281} from './currentLoadedMenu281';
import {currentGroupMenuAction285} from './currentGroupMenuAction285';
import {currentGroupReply286} from './currentGroupReply286';
import {chatEditConflict287} from './chatEditConflict287';
import {chatEditAck288} from './chatEditAck288';
import type {GroupReplyOwner286} from './currentGroupReply286';
import type {GroupMenuTicket285,CommittedGroupMenu285} from './currentGroupMenuAction285';
import {failedGroupAction201} from './failedGroupAction201';
import {canRestoreFailedDraft272} from './failedDraftRestore272';
import {canActOnFailedRow274} from './chatFailedActionScope274';
import {groupVisibleDraft243,groupRecoverableDraft243} from './groupDraftEscrow243';
import {chatDraftVault106} from './chatDraftVault106';
import {groupDraftIntentCurrent244} from './groupDraftIntent244';
import {nextGroupSendOwner202,currentGroupSend202,activeGroupPending202} from './groupSendOwner202';
import {scopedGroupViewport237} from './groupViewportScope237';
import {memberActionLocked213,releaseMemberAction213} from './memberActionLock213';
import {groupSaveLocked215,releaseGroupSave215} from './groupSaveLock215';
import {groupMutationLocked216,releaseGroupMutation216,visibleGroupEdit216} from './groupMutationScope216';
import type {GroupMutationLock216} from './groupMutationScope216';
import type {GroupSaveLock215} from './groupSaveLock215';
import {visibleMemberView214} from './memberViewScope214';
import {visibleMemberProfile219,profileActionLocked219,releaseProfileAction219,profileStatusFresh219} from './memberProfileScope219';
import type {ProfileActionLock219} from './memberProfileScope219';
import {nextSettingsIO210,canApplySettingsRead210} from './settingsReadEpoch210';
import {scopedMediaValue211} from './scopedMediaComposer211';
import type {SettingsIO210} from './settingsReadEpoch210';
import {groupQuickHeartAllowed203} from './groupQuickHeart203';
import {groupReadOnlyComposer242} from './groupReadOnlyComposer242';
import {quickHeartAcknowledged240,acknowledgeQuickHeart240,clearQuickHeartReceipt240} from './groupQuickHeartReceipt240';
import type {QuickHeartReceipt240} from './groupQuickHeartReceipt240';
import {showAcknowledgedHeartSync247} from './groupHeartSync247';
import {rememberHeartReadMark248,clearHeartReadMark248,
  heartAwaitingFreshHistory248} from './groupHeartReadMark248';
import type {HeartReadMark248} from './groupHeartReadMark248';
import {groupReactionLocked218,releaseGroupReaction218,visibleReactionBusy218,visibleGroupMenu218} from './groupReactionSession218';
import type {GroupReactionLock218,GroupMenuState218} from './groupReactionSession218';
import {groupReactionEnabled206} from './groupReactionEnabled206';
import {canModerateGroupMedia208} from './groupMediaPermissions208';
import {dispatchGroupSend204} from './dispatchGroupSend204';
import type {GroupTextTap199} from './groupDoubleTap199';
import {countNewIncoming137,newIncomingLabel137} from './newIncomingHint137';
import {attachmentOptions122,pinnedStrip122} from './chatSurface122';
import {galleryPilotPreflight123} from './galleryPilot123';
import {galleryPreviewDetails182} from './galleryPreview182';
import {gallerySelection184,GALLERY_BATCH_LIMIT184,removeStagedGallery184} from './gallerySelection184';
import {isActiveGroupGalleryScope185} from './groupGalleryLifetime185';
import type {GalleryItem184} from './gallerySelection184';
import {visibleGroupPhotos124,photoPosition124,privateGroupPhotoSource124} from './groupPhotoViewer124';
import {photoFilmstrip187} from './photoFilmstrip187';
import {groupPhotoGrid189} from './groupPhotoGrid189';
import {photoLoadIsCurrent191} from './photoLoadSession191';
import type {PhotoLoadSession191} from './photoLoadSession191';
import {photoSwipeTarget125} from './photoSwipe125';
import {replyJump127,replyReturnIndex127} from './replyNavigation127';
import {photoZoomScale126,photoTouchDistance126,photoPinchZoom126,photoClampPan126,photoIsDoubleTap126} from './photoZoom126';
import type {PhotoPan126} from './photoZoom126';
import {memberProfilePager100} from './memberProfilePager100';
import {chatEventPreview99} from './chatEventPreview99';
import type {ChatEvent99} from './chatEventPreview99';
import type {PeopleRole68} from './activityPeopleSearch68';
import { hasAvatar } from './socialProfile';
import type { SharedSocialProfile } from './socialProfile';
import type { FriendAction, Friendship } from './friends';
import type { ReportReason } from './reporting';
import type { DirectPeer } from './directMessages';
import { findMessageMatches, highlightSegments, navigateMatchIndex, normalizedSearch } from './messageSearch';
import { REACTION_EMOJIS, STICKER_PACK, isSafeGifUrl } from './chatMedia';
import {reactionChoice139} from './reactionChoice139';
import {messageSwipe128,quickHeartAllowed128} from './messageGestures128';
import {CHAT_TEXT_LIMIT130,composerLimitHint130,shouldClearConfirmedDraft130} from './messageComposer130';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import {copyableMessage,forwardableMessage} from './messageForward';
import {isValidGroupMedia} from './groupMediaValidation';
import GroupMediaBubble186 from './GroupMediaBubble186';
import {photoAlbumPositions188} from './photoAlbum188';
import type {GroupSettings} from './groupMediaValidation';
import {canAssignGroupAdmin107,canRemoveGroupMember107,groupRoleLabel107} from './groupAdmin107';

// The gallery uploader is paused after repeated iOS failures. Leave the
// code intact for later native-device diagnosis, but don't show a broken action.
const MEDIA_UPLOADS_PAUSED = true;

export type ChatMessage = {
  id: string; sender_id: string; content: string; sent_at: string;
  sender_name?: string | null; reply_to_id?: string | null;
  media?: {kind:'photo'|'video';status:'visible'|'pending'|'removed'};
  edited_at?:string|null;
  deleted_at?:string|null;
  reactions?: { emoji: string; count: number; mine: boolean }[];
};
type ChatViewMessage = ChatMessage & {
  ownerRevision202?:number;
  delivery?: 'sending' | 'sent' | 'failed';
  savedId?: string;
  deliveryError?: string;
  draftIntentEpoch244?: number;
};
export type ChatAccess = { status: 'ACTIVE' | 'READ_ONLY'; closes_at: string; notice: string | null };
export type ChatMember = {
  user_id: string;
  display_name: string;
  role: 'Organizer' | 'Admin' | 'Participant';
};

type Props = {
  title: string;
  userId?: string;
  isForeground: boolean;
  chat: ChatAccess;
  messages: ChatMessage[];
  historyReadSeq248: number; // Advanced ONLY by an accepted server-history GET.
  historyWriteBarrier248: () => number; // Sample after confirmed POST.
  draft: string;
  draftReady250:boolean;
  draftError250:boolean;
  onRetryDraft250:()=>void;
  busy: boolean;
  onDraftChange: (value: string) => void;
  onSend: (content: string, replyToId?: string) => Promise<ChatMessage>;
  onReact?: (messageId: string, emoji: string, quickAdd?: boolean) => Promise<boolean>;
  onEditMessage?: (messageId:string,content:string)=>Promise<ChatMessage>;
  onDeleteMessage?: (messageId:string)=>Promise<ChatMessage>;
  onForwardText?: (text:string)=>void;
  onSendMedia?: (content: string) => Promise<boolean>;
  onUploadMedia?: (asset: ImagePicker.ImagePickerAsset, stillAuthorized:()=>boolean) => Promise<void>;
  onBack: () => void;
  onRetryChat?: () => void;
  backAccessibilityLabel?: string;
  onLoadMembers?: () => Promise<ChatMember[]>;
  initialMembersOpen67?: boolean;
  onLoadSocialProfile?: (memberId: string) => Promise<SharedSocialProfile>;
  onLoadFriendStatus?: (memberId: string) => Promise<Friendship>;
  onFriendAction?: (memberId: string, action: FriendAction) => Promise<Friendship>;
  onOpenDirectMessage?: (peer: DirectPeer) => void;
  activityId?: string;
  authToken?: string;
  activity99?: ChatEvent99;
  onOpenActivityDetails99?: () => void;
};

export default function ChatScreen({
  title, userId, isForeground, chat, messages, historyReadSeq248, historyWriteBarrier248, draft,
  draftReady250,draftError250,onRetryDraft250,busy,onDraftChange,onSend, onReact, onEditMessage, onDeleteMessage, onForwardText, onSendMedia, onUploadMedia, onBack, onRetryChat,
  backAccessibilityLabel = 'Back to activity', onLoadMembers, onLoadSocialProfile,
  initialMembersOpen67 = false,
  onLoadFriendStatus, onFriendAction, onOpenDirectMessage,
  activityId, authToken, activity99, onOpenActivityDetails99,
}: Props) {
  const {height:galleryWindowHeight182}=useWindowDimensions();

  // A -> B -> A can reuse the same activity ID while retaining React state.
  // Scope loaded settings to a monotonically increasing render session; never
  // display a previous group's organizer rights even for the first frame.
  const settingsScope209=[activityId??'',userId??'',authToken??''].join('|');
  const settingsOwner209=useRef({scope:settingsScope209,revision:0});
  settingsOwner209.current=nextGroupSendOwner202(settingsOwner209.current,settingsScope209);
  // A slow polling GET must not undo a newer Settings or Pin POST.
  // Foreground transitions expire even same-group pending requests.
  const settingsIOscope210=settingsScope209+'|'+(isForeground?'foreground':'background');
  const settingsIO210=useRef<SettingsIO210>({
    scope:settingsIOscope210,serial:0,writeSerial:null,
  });
  settingsIO210.current=nextSettingsIO210(settingsIO210.current,settingsIOscope210);
  const [settingsLoadedRevision209,setSettingsLoadedRevision209]=useState(-1);
  const [settingsLoadedIO210,setSettingsLoadedIO210]=useState<SettingsIO210|null>(null);
  const [groupSettingsValue209,setGroupSettings]=useState<GroupSettings|null>(null);
  // Returning from background requires a fresh authorized settings snapshot.
  const settingsCurrent209=settingsLoadedRevision209===settingsOwner209.current.revision&&
    settingsLoadedIO210===settingsIO210.current;
  const groupSettings=settingsCurrent209?groupSettingsValue209:null;
  const [settingsOpenValue209,setSettingsOpen]=useState(false);
  const settingsOpen=settingsCurrent209&&settingsOpenValue209;
  const [editingSettingsValue209,setEditingSettings]=useState<GroupSettings|null>(null);
  const editingSettings=settingsCurrent209?editingSettingsValue209:null;
  const [groupBusy,setGroupBusy]=useState(false);
  // Group settings / pin / moderation from a former chat must not hold the
  // next group's controls disabled after navigation or app backgrounding.
  useEffect(()=>{setGroupBusy(false);},[activityId,userId,authToken,isForeground]);
  const gallerySessionScope212=[
    activityId??'',userId??'',authToken??'',
    isForeground?'foreground':'background',chat.status,
  ].join('|');
  const gallerySession212=useRef({scope:gallerySessionScope212,revision:0});
  gallerySession212.current=nextGroupSendOwner202(gallerySession212.current,gallerySessionScope212);
  const uploadInFlight123=useRef<{revision:number;active:boolean}>({
    revision:-1,active:false,
  });
  const uploadLockedNow212=()=>uploadInFlight123.current.active&&
    uploadInFlight123.current.revision===gallerySession212.current.revision;
  const galleryUploadLocked212=uploadLockedNow212();
  const [uploadBusyRevision212,setUploadBusyRevision212]=useState<number|null>(null);
  const uploadBusy=uploadBusyRevision212===gallerySession212.current.revision||galleryUploadLocked212;
  const galleryMounted185=useRef(false);
  useEffect(()=>{
    galleryMounted185.current=true;
    return ()=>{
      galleryMounted185.current=false;
      gallerySession212.current={...gallerySession212.current,
        revision:gallerySession212.current.revision+1};
    };
  },[]);
  const [stagedGallery182,setStagedGallery182]=useState<{
    asset:ImagePicker.ImagePickerAsset;
    kind:'photo'|'video';
    items:GalleryItem184<ImagePicker.ImagePickerAsset>[];
    activityId:string;
    authToken:string;
    sessionRevision212:number;
  }|null>(null);
  const [galleryActiveIndex184,setGalleryActiveIndex184]=useState(0);
  const [galleryProgress184,setGalleryProgress184]=useState(0);
  const [galleryNoticeState212,setGalleryNoticeState212]=useState({
    revision:gallerySession212.current.revision,value:'',
  });
  const galleryNotice182=galleryNoticeState212.revision===gallerySession212.current.revision
    ?galleryNoticeState212.value:'';
  const setGalleryNotice182=(value:string)=>setGalleryNoticeState212({
    revision:gallerySession212.current.revision,value,
  });
  const [galleryImageFailed182,setGalleryImageFailed182]=useState(false);
  useEffect(()=>{setStagedGallery182(null);setGalleryNotice182('');},
    [activityId,userId,authToken,isForeground,chat.status]);
  useEffect(()=>{if(chat.status!=='ACTIVE')setStagedGallery182(null);},[chat.status]);
  useEffect(()=>{if(!isForeground)setStagedGallery182(null);},[isForeground]);
  const galleryOwner123=useRef({activityId,authToken});
  galleryOwner123.current={activityId,authToken};
  const galleryRuntime184=useRef({status:chat.status,foreground:isForeground,
    allowPhotos:groupSettings?.allow_photos===true,
    allowVideos:groupSettings?.allow_videos===true});
  galleryRuntime184.current={status:chat.status,foreground:isForeground,
    allowPhotos:groupSettings?.allow_photos===true,
    allowVideos:groupSettings?.allow_videos===true};
  // Busy state is scoped to the current activity/account/foreground epoch.
  // A stale member mutation cannot block buttons in another group.
  const [memberActionBusyRevision213,setMemberActionBusyRevision213]=useState<number|null>(null);
  const [removedOpen107,setRemovedOpen107]=useState(false);
  const [removedLoading107,setRemovedLoading107]=useState(false);
  const [removedMembers107,setRemovedMembers107]=useState<{user_id:string;display_name:string}[]>([]);
  const [removedError107,setRemovedError107]=useState('');
  const moderationScope107=useRef('');
  moderationScope107.current=(activityId||'')+':'+(authToken||'');
  useEffect(()=>{
    setGroupSettings(null);setEditingSettings(null);setSettingsOpen(false);
    setRemovedMembers107([]);setRemovedOpen107(false);setRemovedError107('');
    setRemovedLoading107(false);
    if(!activityId||!authToken||!userId||!isForeground)return;
    let active=true;
    const startedRevision209=settingsOwner209.current.revision;
    async function fetchSettings(){
      // Never fetch an old snapshot during a local write.
      const requestOwner210=settingsIO210.current;
      if(requestOwner210.writeSerial!==null)return;
      const requestSerial210=++requestOwner210.serial;
      try{
        const value=await api<GroupSettings>(
          `/activities/${activityId}/group-settings`,authToken);
        if(active&&currentGroupSend202(startedRevision209,settingsOwner209.current)&&
            canApplySettingsRead210(settingsIO210.current,requestOwner210,requestSerial210)){
          setGroupSettings(value);
          setSettingsLoadedRevision209(startedRevision209);
          setSettingsLoadedIO210(requestOwner210);
          setEditingSettings(current=>current===null?value:current);
        }
      }catch{/* Preserve existing settings if network briefly fails. */}
    }
    void fetchSettings();
    const timer=setInterval(()=>{void fetchSettings()},15000);
    return()=>{active=false;clearInterval(timer);};
  },[activityId,userId,authToken,isForeground]);
  async function updateGroupSettings(){
    if(!editingSettings||!activityId||!authToken||groupBusy||!isForeground||
        settingsIO210.current.writeSerial!==null)return;
    const revision208=mutationOwner207.current.revision;
    const writeOwner210=settingsIO210.current;
    const writeSerial210=++writeOwner210.serial;
    writeOwner210.writeSerial=writeSerial210;
    setGroupBusy(true);
    try{
      const updated=await api<GroupSettings>(`/activities/${activityId}/group-settings`,
        authToken,'PUT',{
          allow_photos:editingSettings.allow_photos,
          allow_videos:editingSettings.allow_videos,
          review_media:editingSettings.review_media,
        });
      if(!currentGroupSend202(revision208,mutationOwner207.current))return;
      setGroupSettings(updated);setEditingSettings(updated);setSettingsOpen(false);
    }catch(error){
      if(currentGroupSend202(revision208,mutationOwner207.current))
        Alert.alert('Group settings',
          error instanceof Error?error.message:'Settings unavailable.');
    }finally{
      if(settingsIO210.current===writeOwner210&&writeOwner210.writeSerial===writeSerial210)
        writeOwner210.writeSerial=null;
      if(currentGroupSend202(revision208,mutationOwner207.current))setGroupBusy(false);
    }
  }
  async function changePin(messageId:string|null){
    if(!activityId||!authToken||!groupSettings?.can_manage||groupBusy||!isForeground||
        settingsIO210.current.writeSerial!==null)return;
    const revision208=mutationOwner207.current.revision;
    const selectedMenuId208=actionMessage?.id;
    const writeOwner210=settingsIO210.current;
    const writeSerial210=++writeOwner210.serial;
    writeOwner210.writeSerial=writeSerial210;
    setGroupBusy(true);
    try{
      const result=await api<{message_id:string|null}>(
        `/activities/${activityId}/pinned`,authToken,'POST',{message_id:messageId});
      if(!currentGroupSend202(revision208,mutationOwner207.current))return;
      setGroupSettings(previous=>previous?{...previous,pinned_message_id:result.message_id}:previous);
      setEditingSettings(previous=>previous?{...previous,pinned_message_id:result.message_id}:previous);
      setActionMessage(current=>current?.id===selectedMenuId208?null:current);
    }catch(error){
      if(currentGroupSend202(revision208,mutationOwner207.current))
        Alert.alert('Pin message',error instanceof Error?error.message:'Pin failed.');
    }finally{
      if(settingsIO210.current===writeOwner210&&writeOwner210.writeSerial===writeSerial210)
        writeOwner210.writeSerial=null;
      if(currentGroupSend202(revision208,mutationOwner207.current))setGroupBusy(false);
    }
  }
  async function changeAdmin107(memberId:string,admin:boolean){
    const target=members.find(row=>row.user_id===memberId);
    if(!activityId||!authToken||!isForeground||memberActionBusy107||
       mutationOwner207.current.scope!==mutationScope207||
       !target||!canAssignGroupAdmin107(!!groupSettings?.is_organizer,userId,target))return;
    const startedRevision213=beginMemberAction213();
    if(startedRevision213===null)return;
    try{
      await api('/activities/'+activityId+'/members/'+encodeURIComponent(memberId)+'/admin',
        authToken,'PUT',{admin});
      if(!currentGroupSend202(startedRevision213,mutationOwner207.current))return;
      const fresh=await onLoadMembers?.();
      if(!currentGroupSend202(startedRevision213,mutationOwner207.current))return;
      if(fresh)setMembers(fresh);
      setMembersError('');
    }catch(error){
      if(currentGroupSend202(startedRevision213,mutationOwner207.current))
        Alert.alert('Admin permissions',
          error instanceof Error?error.message:'Could not update role.');
    }finally{
      finishMemberAction213(startedRevision213);
    }
  }
  function confirmRemove107(member:ChatMember){
    if(!activityId||!authToken||!isForeground||memberActionBusy107||
       mutationOwner207.current.scope!==mutationScope207||
       !canRemoveGroupMember107(!!groupSettings?.can_manage,!!groupSettings?.is_organizer,
         userId,member))return;
    // A native confirmation may remain open after A -> B -> A or unmount.
    const alertRevision213=mutationOwner207.current.revision;
    Alert.alert('Remove member?',member.display_name+
      ' will lose access and cannot rejoin until the organizer allows it.',[
      {text:'Cancel',style:'cancel'},
      {text:'Remove member',style:'destructive',onPress:()=>{
        if(!currentGroupSend202(alertRevision213,mutationOwner207.current))return;
        const startedRevision213=beginMemberAction213();
        if(startedRevision213===null)return;
        void api('/activities/'+activityId+'/members/'+encodeURIComponent(member.user_id),
          authToken,'DELETE').then(()=>{
          if(!currentGroupSend202(startedRevision213,mutationOwner207.current))return;
          setMembers(old=>old.filter(row=>row.user_id!==member.user_id));
          if(selectedMemberRef213.current===member.user_id){
            setSelectedMemberId(null);
            setProfileFromMessage(false);
          }
        }).catch(error=>{
          if(currentGroupSend202(startedRevision213,mutationOwner207.current))
            Alert.alert('Remove member',
              error instanceof Error?error.message:'Unable to remove member.');
        }).finally(()=>finishMemberAction213(startedRevision213));
      }},
    ]);
  }
  async function loadRemoved107(){
    if(!activityId||!authToken||!isForeground||!groupSettings?.can_manage||
       mutationOwner207.current.scope!==mutationScope207)return;
    const startedRevision213=mutationOwner207.current.revision;
    const readSerial213=++removedReadSerial213.current;
    const isCurrent213=()=>currentGroupSend202(startedRevision213,mutationOwner207.current)&&
      readSerial213===removedReadSerial213.current;
    setRemovedOpen107(true);setRemovedLoading107(true);setRemovedError107('');
    try{
      const rows=await api<{user_id:string;display_name:string}[]>(
        '/activities/'+activityId+'/removed-members',authToken);
      if(isCurrent213())setRemovedMembers107(rows);
    }catch(error){
      if(isCurrent213())setRemovedError107(
        error instanceof Error?error.message:'Could not load removed members.');
    }finally{
      if(isCurrent213())setRemovedLoading107(false);
    }
  }
  async function allowRejoin107(memberId:string){
    if(!activityId||!authToken||!isForeground||!groupSettings?.is_organizer||
       memberActionBusy107||mutationOwner207.current.scope!==mutationScope207||
       !removedMembers107.some(row=>row.user_id===memberId))return;
    const startedRevision213=beginMemberAction213();
    if(startedRevision213===null)return;
    try{
      await api('/activities/'+activityId+'/members/'+encodeURIComponent(memberId)+
        '/allow-rejoin',authToken,'POST');
      if(currentGroupSend202(startedRevision213,mutationOwner207.current)){
        // Invalidate an older "removed members" GET that began before rejoin.
        ++removedReadSerial213.current;
        setRemovedLoading107(false);
        setRemovedMembers107(old=>old.filter(row=>row.user_id!==memberId));
      }
    }catch(error){
      if(currentGroupSend202(startedRevision213,mutationOwner207.current))
        Alert.alert('Allow rejoin',
          error instanceof Error?error.message:'Unable to restore join permission.');
    }finally{
      finishMemberAction213(startedRevision213);
    }
  }
  async function chooseGroupUpload(){
    if(!onUploadMedia||!activityId||!authToken||!userId||
       gallerySession212.current.scope!==gallerySessionScope212||
       chat.status!=='ACTIVE'||!isForeground||
       uploadLockedNow212()||uploadBusy||busy||
       (stagedGallery182&&stagedGallery182.sessionRevision212===
         gallerySession212.current.revision))return;
    const startedRevision212=gallerySession212.current.revision;
    uploadInFlight123.current={revision:startedRevision212,active:true};
    setUploadBusyRevision212(startedRevision212);
    const owner123={activityId,authToken};
    try{
      if(!groupSettings)throw Error('Group permissions are still loading. Try again.');
      const picked=await ImagePicker.launchImageLibraryAsync({
        mediaTypes:['images','videos'],allowsEditing:false,quality:0.8,
        allowsMultipleSelection:true,selectionLimit:GALLERY_BATCH_LIMIT184,
        orderedSelection:true,
        preferredAssetRepresentationMode:ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
        videoExportPreset:ImagePicker.VideoExportPreset.MediumQuality,
      });
      if(picked.canceled||!picked.assets?.[0])return;
      if(!galleryMounted185.current||
         !currentGroupSend202(startedRevision212,gallerySession212.current)||
         !galleryRuntime184.current.foreground||
         galleryOwner123.current.activityId!==owner123.activityId||
         galleryOwner123.current.authToken!==owner123.authToken)
        throw Error('The chat changed while choosing media. Choose the file again.');
      if(galleryRuntime184.current.status!=='ACTIVE')
        throw Error('This group became read-only while choosing files.');
      // Moderator permissions may change while the native picker is open.
      const preflight184=gallerySelection184(picked.assets,
        galleryRuntime184.current.allowPhotos,galleryRuntime184.current.allowVideos);
      if(!preflight184.ok)throw Error(preflight184.reason);
      const first=preflight184.items[0];
      setGalleryNotice182('');setGalleryImageFailed182(false);
      setGalleryActiveIndex184(0);setGalleryProgress184(0);
      // Native picker never sends; all selections require explicit review and Send.
      setStagedGallery182({...owner123,sessionRevision212:startedRevision212,
        asset:first.asset,kind:first.kind,items:preflight184.items});
    }catch(error){
      if(galleryMounted185.current&&
         currentGroupSend202(startedRevision212,gallerySession212.current)&&
         galleryRuntime184.current.foreground&&
         galleryOwner123.current.activityId===owner123.activityId&&
         galleryOwner123.current.authToken===owner123.authToken)
        Alert.alert('Choose photo or video',
          error instanceof Error?error.message:'Could not open Photos.');
    }finally{
      if(uploadInFlight123.current.revision===startedRevision212)
        uploadInFlight123.current={revision:startedRevision212,active:false};
      if(currentGroupSend202(startedRevision212,gallerySession212.current))
        setUploadBusyRevision212(null);
    }
  }
  const stagedGalleryVisible182=isForeground&&!!stagedGallery182&&
    stagedGallery182.sessionRevision212===gallerySession212.current.revision&&
    stagedGallery182.activityId===activityId&&
    stagedGallery182.authToken===authToken&&chat.status==='ACTIVE';
  const selectedGalleryItem184=stagedGallery182?.items[galleryActiveIndex184]||
    stagedGallery182?.items[0]||null;
  const stagedGalleryInfo182=selectedGalleryItem184
    ?galleryPreviewDetails182(selectedGalleryItem184.asset,selectedGalleryItem184.kind):null;
  function selectStagedGallery184(index:number){
    if(uploadBusy||uploadLockedNow212()||!stagedGalleryVisible182||
       !stagedGallery182?.items[index])return;
    setGalleryActiveIndex184(index);setGalleryImageFailed182(false);
  }
  function removeSelectedGallery184(index:number){
    if(uploadBusy||uploadLockedNow212()||!stagedGalleryVisible182||!stagedGallery182)return;
    const items=removeStagedGallery184(stagedGallery182.items,index);
    if(items.length===0){setStagedGallery182(null);return;}
    const first=items[0];
    setStagedGallery182({...stagedGallery182,items,asset:first.asset,kind:first.kind});
    setGalleryActiveIndex184(Math.min(galleryActiveIndex184>=index
      ?Math.max(0,galleryActiveIndex184-1):galleryActiveIndex184,items.length-1));
    setGalleryImageFailed182(false);
  }
  function cancelStagedGallery182(){
    if(uploadBusy||uploadLockedNow212()||!stagedGalleryVisible182)return;
    setStagedGallery182(null);
  }
  async function sendStagedGallery182(){
    const selection=stagedGallery182;
    if(!selection||!onUploadMedia||!activityId||!authToken||
       uploadLockedNow212()||uploadBusy||busy||chat.status!=='ACTIVE'||!isForeground||
       selection.sessionRevision212!==gallerySession212.current.revision)return;
    if(selection.activityId!==activityId||selection.authToken!==authToken){
      setStagedGallery182(null);return;
    }
    // The picker is a beta. Never start with a partially valid selection.
    const checkBatch=gallerySelection184(selection.items.map(item=>item.asset),
      groupSettings?.allow_photos===true,groupSettings?.allow_videos===true);
    if(!checkBatch.ok){
      setStagedGallery182(null);Alert.alert('Cannot send media',checkBatch.reason);return;
    }
    const startedRevision212=gallerySession212.current.revision;
    uploadInFlight123.current={revision:startedRevision212,active:true};
    setUploadBusyRevision212(startedRevision212);setGalleryProgress184(0);
    let confirmed184=0;
    const total184=selection.items.length;
    const isCurrent184=()=>
      currentGroupSend202(startedRevision212,gallerySession212.current)&&
      isActiveGroupGalleryScope185({
      mounted:galleryMounted185.current,
      foreground:galleryRuntime184.current.foreground,
      expectedActivityId:selection.activityId,
      expectedAuthToken:selection.authToken,
      currentActivityId:galleryOwner123.current.activityId,
      currentAuthToken:galleryOwner123.current.authToken,
    });
    try{
      // Each authenticated POST returns a confirmed message or throws.
      // Stop at the first ambiguous failure; do NOT auto-retry or resend items.
      for(const item of selection.items){
        if(!isCurrent184())return;
        if(galleryRuntime184.current.status!=='ACTIVE')
          throw Error('This group became read-only. Remaining attachments were not sent.');
        const check=galleryPilotPreflight123(item.asset,
          galleryRuntime184.current.allowPhotos,galleryRuntime184.current.allowVideos);
        if(!check.ok||check.kind!==item.kind)
          throw Error(check.ok?'The selection changed.':check.reason);
        // Recheck after native file conversion, immediately before the POST.
        const stillAuthorized327=()=>isCurrent184()&&galleryRuntime184.current.status==='ACTIVE'&&
          (item.kind==='photo'?galleryRuntime184.current.allowPhotos:galleryRuntime184.current.allowVideos);
        await onUploadMedia(item.asset,stillAuthorized327);
        confirmed184+=1;
        if(isCurrent184())setGalleryProgress184(confirmed184);
      }
      if(!isCurrent184())return;
      setStagedGallery182(null);setMediaPanel(null);setMediaToolsOpen121(false);
      setGalleryNotice182(confirmed184===1
        ?'Upload confirmed. Media may be waiting for group review.'
        :`${confirmed184} attachments confirmed. Media may be waiting for group review.`);
    }catch(error){
      if(isCurrent184()){
        setStagedGallery182(null);
        const reason=error instanceof Error?error.message:
          'Upload status unknown. Check the chat before trying again.';
        Alert.alert('Media upload',confirmed184>0
          ?`${confirmed184} of ${total184} confirmed. Remaining attachments were not sent. Check the chat before trying again. ${reason}`
          :reason);
      }
    }finally{
      if(uploadInFlight123.current.revision===startedRevision212)
        uploadInFlight123.current={revision:startedRevision212,active:false};
      if(galleryMounted185.current&&
          currentGroupSend202(startedRevision212,gallerySession212.current)){
        setUploadBusyRevision212(null);setGalleryProgress184(0);
      }
    }
  }
  function confirmGalleryPilot123(){
    if(!onUploadMedia||chat.status!=='ACTIVE'||!isForeground||uploadBusy||busy||
      !groupSettings||gallerySession212.current.scope!==gallerySessionScope212)return;
    const alertRevision212=gallerySession212.current.revision;
    Alert.alert('Try photo/video upload · beta',
      'Gallery uploads are being tested on iPhone. Choose up to 4 photos or videos, review them, and explicitly tap Send to share with this private group. If transfer fails, check the chat before retrying.',
      [{text:'Cancel',style:'cancel'},
       {text:'Choose file',onPress:()=>{
          if(!currentGroupSend202(alertRevision212,gallerySession212.current))return;
          setMediaToolsOpen121(false);
          void chooseGroupUpload();
       }}]);
  }
  async function openGroupVideo(messageId:string){
    if(!activityId||!authToken||!isForeground)return;
    const revision208=mutationOwner207.current.revision;
    try{
      const result=await api<{url:string}>(
        `/activities/${activityId}/media/${messageId}/video-link`,authToken,'POST');
      if(!currentGroupSend202(revision208,mutationOwner207.current))return;
      if(!result.url.startsWith('https://'))throw Error('Invalid video link.');
      await Linking.openURL(result.url);
    }catch(error){
      if(currentGroupSend202(revision208,mutationOwner207.current))
        Alert.alert('Open video',
          error instanceof Error?error.message:'Video unavailable.');
    }
  }
  async function moderateMedia(messageId:string,action:'approve'|'remove'){
    if(!activityId||!authToken||groupBusy||!isForeground||
      !canModerateGroupMedia208(messages.find(row=>row.id===messageId),
        userId,groupSettings?.can_manage===true,action))return;
    const revision208=mutationOwner207.current.revision;
    setGroupBusy(true);
    try{
      await api(`/activities/${activityId}/media/${messageId}/moderate?action=${action}`,
        authToken,'POST');
      if(!currentGroupSend202(revision208,mutationOwner207.current))return;
      setActionMessage(current=>current?.id===messageId?null:current);
    }catch(error){
      if(currentGroupSend202(revision208,mutationOwner207.current))
        Alert.alert('Moderate media',
          error instanceof Error?error.message:'Unable to update attachment.');
    }finally{
      if(currentGroupSend202(revision208,mutationOwner207.current))setGroupBusy(false);
    }
  }
  function confirmRemoveMedia208(messageId:string){
    if(!activityId||!authToken||groupBusy||!isForeground||
      !canModerateGroupMedia208(messages.find(row=>row.id===messageId),
        userId,groupSettings?.can_manage===true,'remove'))return;
    const revision208=mutationOwner207.current.revision;
    Alert.alert('Remove attachment?','This cannot be undone.',[
      {text:'Cancel',style:'cancel'},
      {text:'Remove',style:'destructive',onPress:()=>{
        if(!currentGroupSend202(revision208,mutationOwner207.current))return;
        void moderateMedia(messageId,'remove');
      }},
    ]);
  }
  const pinnedMessage=groupSettings?.pinned_message_id
    ?messages.find(message=>message.id===groupSettings.pinned_message_id):null;
  const pin122=pinnedStrip122(groupSettings?.pinned_message_id,pinnedMessage);

  const list = useRef<FlatList<ChatViewMessage>>(null);
  // React Native 0.88 uses native *Instance types for function-component refs.
  const chatRootRef = useRef<ViewInstance>(null);
  const keyboardTopRef = useRef<number | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  // iPhone/Expo Go may leave the KAV composer behind the software keyboard.
  // Measure the actual on-screen overlap instead of blindly adding keyboard height.
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let active = true;
    function measureKeyboardOverlap() {
      const top = keyboardTopRef.current;
      if (top === null) return;
      chatRootRef.current?.measureInWindow((_x, y, _width, height) => {
        if (active && keyboardTopRef.current === top) {
          setKeyboardInset(chatKeyboardOverlap(y, height, top));
        }
      });
    }
    function clearKeyboardOverlap() {
      keyboardTopRef.current = null;
      if (active) setKeyboardInset(0);
    }
    const changed = Keyboard.addListener('keyboardWillChangeFrame', event => {
      keyboardTopRef.current = event.endCoordinates.screenY;
      Keyboard.scheduleLayoutAnimation(event);
      measureKeyboardOverlap();
    });
    const shown = Keyboard.addListener('keyboardDidShow', event => {
      keyboardTopRef.current = event.endCoordinates.screenY;
      measureKeyboardOverlap();
    });
    const hiding = Keyboard.addListener('keyboardWillHide', clearKeyboardOverlap);
    const hidden = Keyboard.addListener('keyboardDidHide', clearKeyboardOverlap);
    return () => {
      active = false;
      changed.remove(); shown.remove(); hiding.remove(); hidden.remove();
    };
  }, []);
  function remeasureKeyboardOnLayout() {
    const top = keyboardTopRef.current;
    if (Platform.OS !== 'ios' || top === null) return;
    chatRootRef.current?.measureInWindow((_x, y, _width, height) => {
      if (keyboardTopRef.current === top) {
        setKeyboardInset(chatKeyboardOverlap(y, height, top));
      }
    });
  }
  const nearBottom = useRef(true);
  const lastContentHeight138=useRef<number|null>(null);
  // React may reuse this screen while the selected authorized event changes.
  // Reset native scroll tracking DURING render, not in an effect after an old
  // FlatList has already positioned the new conversation.
  const viewportScope237=[activityId??'',userId??'',authToken??''].join('|');
  const viewportOwner237=useRef({scope:viewportScope237,revision:0});
  const nextViewport237=nextGroupSendOwner202(viewportOwner237.current,viewportScope237);
  if(nextViewport237!==viewportOwner237.current){
    viewportOwner237.current=nextViewport237;
    nearBottom.current=true;
    lastContentHeight138.current=null;
  }
  const viewportRevision237=viewportOwner237.current.revision;
  const [searchOpen, setSearchOpen] = useState(false);
  const [dayBrowseOpen141,setDayBrowseOpen141]=useState(false);
  const [dayPage141,setDayPage141]=useState(0);
  useEffect(()=>{setDayBrowseOpen141(false);setDayPage141(0);},[activityId,userId,authToken]);
  useEffect(()=>{if(searchOpen)setDayBrowseOpen141(false);},[searchOpen]);
  // A stale Latest button or unread count from group A must be invisible in
  // group B on its very first render, including an A -> B -> A return.
  const [latestState237,setLatestState237]=useState({revision:viewportRevision237,value:false});
  const showJumpToLatest=scopedGroupViewport237(latestState237,viewportRevision237,false);
  function setShowJumpToLatest(value:boolean){
    if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;
    setLatestState237({revision:viewportRevision237,value});
  }
  const [incomingState237,setIncomingState237]=useState({revision:viewportRevision237,value:0});
  const newIncoming137=scopedGroupViewport237(incomingState237,viewportRevision237,0);
  function setNewIncoming137(update:number|((value:number)=>number)){
    if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;
    setIncomingState237(previous=>{
      const current=scopedGroupViewport237(previous,viewportRevision237,0);
      return {revision:viewportRevision237,
        value:typeof update==='function'?update(current):update};
    });
  }
  const seenGroup137=useRef<{scope:string;rows:ChatMessage[]}>({scope:'',rows:[]});
  const groupScope137=[activityId??'',userId??'',title,chat.closes_at].join('|');
  // Notice only NEW server-confirmed incoming messages after the last known
  // message while reading older history. Initial loads and account switches
  // baseline silently; editing/reactions cannot increment the counter.
  useEffect(()=>{
    const previous=seenGroup137.current;
    seenGroup137.current={scope:groupScope137,rows:messages};
    if(previous.scope!==groupScope137){
      setNewIncoming137(0);return;
    }
    const incoming=countNewIncoming137(previous.rows,messages,userId,!nearBottom.current);
    if(incoming>0)setNewIncoming137(count=>Math.min(100,count+incoming));
  },[messages,groupScope137,userId]);
  const [inputFocused135,setInputFocused135]=useState(false);
  const memberScope214=[
    activityId??'',userId??'',authToken??'',
    isForeground?'foreground':'background',
  ].join('|');
  const memberOwner214=useRef({scope:memberScope214,revision:0});
  memberOwner214.current=nextGroupSendOwner202(memberOwner214.current,memberScope214);
  useEffect(()=>()=>{memberOwner214.current={
    scope:memberOwner214.current.scope,
    revision:memberOwner214.current.revision+1,
  };},[]);
  const [membersOpenState214,setMembersOpenState214]=useState({
    revision:memberOwner214.current.revision,value:false,
  });
  const membersOpen=visibleMemberView214(
    membersOpenState214,memberOwner214.current.revision,false);
  const setMembersOpen=(value:boolean)=>setMembersOpenState214({
    revision:memberOwner214.current.revision,value,
  });
  // v195: extra group tools are available without occupying the chat header.
  const [groupOptionsOpen195,setGroupOptionsOpen195]=useState(false);
  useEffect(()=>{setGroupOptionsOpen195(false);},[activityId,userId,authToken]);
  const [eventCardOpen99,setEventCardOpen99]=useState(false);
  const eventPreview99=activity99&&activityId===activity99.id
    ? chatEventPreview99(activity99):null;
  useEffect(()=>{setEventCardOpen99(false);},[activityId]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [membersState214,setMembersState214]=useState({
    revision:memberOwner214.current.revision, value:[] as ChatMember[],
  });
  const members=visibleMemberView214(
    membersState214,memberOwner214.current.revision,[] as ChatMember[]);
  function setMembers(value:ChatMember[]|((previous:ChatMember[])=>ChatMember[])){
    const revision=memberOwner214.current.revision;
    setMembersState214(previous=>({
      revision,
      value:typeof value==='function'
        ?value(visibleMemberView214(previous,revision,[] as ChatMember[])):value,
    }));
  }
  const [memberQuery68,setMemberQuery68]=useState('');
  const [memberRole68,setMemberRole68]=useState<PeopleRole68>('all');
  const filteredMembers68=useMemo(()=>
    filterActivityPeople68(members,memberQuery68,memberRole68),
    [members,memberQuery68,memberRole68]);
  const [selectedMemberState214,setSelectedMemberState214]=useState({
    revision:memberOwner214.current.revision,value:null as string|null,
  });
  const selectedMemberId=visibleMemberView214(
    selectedMemberState214,memberOwner214.current.revision,null);
  const setSelectedMemberId=(value:string|null)=>setSelectedMemberState214({
    revision:memberOwner214.current.revision,value,
  });
  const selectedMemberRef213=useRef(selectedMemberId);
  selectedMemberRef213.current=selectedMemberId;
  const groupHeader98 = groupChatHeader98(chat.status,membersOpen,membersLoading,
    membersError,members.length,selectedMemberId!==null);
  const [profileFromMessage, setProfileFromMessage] = useState(false);
  const membersRequest = useRef(0);
  useEffect(()=>{
    ++membersRequest.current;
    setMembersOpen(false);setMembers([]);
    setSelectedMemberId(null);setProfileFromMessage(false);
    setMembersLoading(false);setMembersError('');
    setMemberQuery68('');setMemberRole68('all');
  },[activityId,userId,authToken,isForeground]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const pendingSequence = useRef(0);
  const submitGuard = useRef<string | null>(null);
  // A draft edit is a distinct intent even when its raw text is identical.
  // Late ACKs for attempt A must never erase attempt B's encrypted text.
  const draftIntentEpoch244=useRef(0);
  const hiddenDraftIntentEpoch244=useRef<number|null>(null);
  const [hiddenSubmittedDraft243,setHiddenSubmittedDraft243]=useState<string|null>(null);
  const latestGroupDraft243=useRef(draft);
  latestGroupDraft243.current=draft;
  const composerValue243=groupVisibleDraft243(draft,hiddenSubmittedDraft243);
  function changeGroupDraft243(value:string){
    draftIntentEpoch244.current+=1;
    hiddenDraftIntentEpoch244.current=null;
    submitGuard.current=null; // Intentional retyping may repeat an older text.
    setHiddenSubmittedDraft243(null);
    latestGroupDraft243.current=value;
    onDraftChange(value);
  }
  useEffect(() => {
    // A new deliberate edit (or a confirmed clear) releases the duplicate
    // guard; an unchanged unconfirmed POST cannot be silently retried.
    submitGuard.current = null;
  }, [draft]);
  const [outbox, setOutbox] = useState<ChatViewMessage[]>([]);
  // A revision rather than an auth-token stored in a message prevents both
  // old POST callbacks and local bubbles leaking across A -> B -> A.
  const photoScope124=(activityId||'')+'|'+(userId||'')+'|'+(authToken||'');
  const sendOwner202=useRef({scope:photoScope124,revision:0});
  sendOwner202.current=nextGroupSendOwner202(sendOwner202.current,photoScope124);
  // POST itself may finish, but an unmounted screen must never clear a newer
  // draft from a subsequently opened chat with the same account/thread.
  useEffect(()=>()=>{sendOwner202.current={
    scope:sendOwner202.current.scope,
    revision:sendOwner202.current.revision+1,
  };},[]);
  // A native Delete alert can outlive the screen. A separate mutation epoch
  // additionally expires on app background and component unmount.
  const mutationScope207=photoScope124+'|'+(isForeground?'foreground':'background');
  const mutationOwner207=useRef({scope:mutationScope207,revision:0});
  mutationOwner207.current=nextGroupSendOwner202(mutationOwner207.current,mutationScope207);
  const committedGroupFocus280=useRef({scope:mutationScope207,foreground:isForeground});
  React.useLayoutEffect(()=>{
    committedGroupFocus280.current={scope:mutationScope207,foreground:isForeground};
    return ()=>{committedGroupFocus280.current={scope:'',foreground:false};};
  },[mutationScope207,isForeground]);
  // v217: a Reply belongs to the render epoch that selected its message.
  // No first-frame quote from group A may appear after A -> B -> A.
  const replyRevision217=sendOwner202.current.revision;
  const [replySelection217,setReplySelection217]=useState<{
    revision:number;message:ChatMessage|null;
  }>({revision:replyRevision217,message:null});
  const replyTo=visibleGroupReply217(replySelection217,replyRevision217);
  const [composerReturn265,setComposerReturn265]=useState<GroupComposerReturn265|null>(null);
  // Never store the bearer token in navigation state. The token-sensitive
  // replyRevision217 distinguishes a later session, even A -> B -> A.
  const composerReturnScope265=(activityId??'')+'|'+(userId??'');
  // The old render may still have a queued gesture or context-menu callback.
  // Check both the current conversation and the foreground mutation lifetime.
  const replyMutationRevision217=mutationOwner207.current.revision;
  // A memoized swipe or failed-draft recovery can fire after a new poll.
  // Use the layout-committed loaded history, never a render-in-progress row.
  const committedReply286=useRef<GroupReplyOwner286<ChatMessage>>({
    scope:'',revision:-1,rows:new Map(),
  });
  React.useLayoutEffect(()=>{
    committedReply286.current={
      scope:mutationScope207,revision:replyMutationRevision217,
      rows:isForeground
        ?new Map<string,ChatMessage>(messages.map(row=>[row.id,row]))
        :new Map<string,ChatMessage>(),
    };
    return()=>{committedReply286.current={
      scope:'',revision:-1,rows:new Map<string,ChatMessage>(),
    };};
  },[mutationScope207,replyMutationRevision217,isForeground,messages]);
  function setReplyTo(next:ChatMessage|null){
    if(!currentGroupSend202(replyRevision217,sendOwner202.current)||
       !currentGroupSend202(replyMutationRevision217,mutationOwner207.current)||
       (next!==null&&!isForeground))return;
    const original286=next===null?null:currentGroupReply286(
      next,committedReply286.current,mutationScope207,
      replyMutationRevision217,isForeground,chat.status==='ACTIVE');
    if(next!==null&&!original286)return;
    setComposerReturn265(null);
    setReplySelection217({revision:replyRevision217,message:original286});
  }
  useEffect(()=>()=>{mutationOwner207.current={
    scope:mutationOwner207.current.scope,
    revision:mutationOwner207.current.revision+1,
  };},[]);
  const memberActionLock213=useRef({revision:-1,active:false});
  const memberActionBusy107=memberActionBusyRevision213===mutationOwner207.current.revision||
    memberActionLocked213(memberActionLock213.current,mutationOwner207.current.revision);
  function beginMemberAction213():number|null{
    const revision=mutationOwner207.current.revision;
    if(memberActionLocked213(memberActionLock213.current,revision))return null;
    memberActionLock213.current={revision,active:true};
    setMemberActionBusyRevision213(revision);
    return revision;
  }
  function finishMemberAction213(startedRevision:number){
    memberActionLock213.current=releaseMemberAction213(
      memberActionLock213.current,startedRevision);
    if(currentGroupSend202(startedRevision,mutationOwner207.current))
      setMemberActionBusyRevision213(null);
  }
  const removedReadSerial213=useRef(0);
  const scopedOutbox202=useMemo(()=>
    activeGroupPending202(outbox,sendOwner202.current),
    [outbox,photoScope124]);
  // A selected reply and optimistic bubbles belong to the current account
  // and group. A different group cannot inherit them on navigation.
  useEffect(()=>{
    draftIntentEpoch244.current+=1;
    hiddenDraftIntentEpoch244.current=null;
    submitGuard.current=null;
    setHiddenSubmittedDraft243(null);
    setReplyTo(null);
    setOutbox([]);
  },[activityId,userId,authToken]);
  const replyState200=useMemo(()=>groupReplyState200(replyTo,messages),[replyTo,messages]);
  const replyUnavailable200=replyState200.status==='unavailable';
  const visibleMessages = useMemo<ChatViewMessage[]>(() =>
    visibleChatMessages<ChatViewMessage>(messages, scopedOutbox202), [messages, scopedOutbox202]);
  const composerOriginal264=groupComposerOriginal264(
    replyTo,messages,visibleMessages,isForeground);
  const bubblePositions134=useMemo(()=>chatBubbleGrouping134(visibleMessages),[visibleMessages]);
  // v136: date labels and reply navigation plans don't change on scroll,
  // keyboard focus, message search, or any unrelated component state updates.
  const groupChrome136=useMemo(()=>groupMessageChrome136(visibleMessages),[visibleMessages]);
  const loadedGroupDays141=useMemo(()=>
    loadedDayChoices141(visibleMessages,groupChrome136),[visibleMessages,groupChrome136]);
  const groupDayPage141=loadedDayPage141(loadedGroupDays141,dayPage141);

  // Only server-loaded, currently visible media in THIS authorized group.
  const photoIds124=useMemo(()=>visibleGroupPhotos124(messages),[messages]);
  // Each server message stays a distinct FlatList row. Only visual adjacency
  // is computed from already-authorized visible photos in this group.
  const photoAlbums188=useMemo(()=>photoAlbumPositions188(visibleMessages,photoIds124),
    [visibleMessages,photoIds124]);
  // No unscoped boolean or effect may release another session's reaction.
  const reactionScope218=mutationScope207+'|'+chat.status;
  const reactionOwner218=useRef({scope:reactionScope218,revision:0});
  reactionOwner218.current=nextGroupSendOwner202(reactionOwner218.current,reactionScope218);
  useEffect(()=>()=>{reactionOwner218.current={
    scope:reactionOwner218.current.scope,
    revision:reactionOwner218.current.revision+1,
  };},[]);
  const reactionLock128=useRef<GroupReactionLock218>({revision:-1,messageId:null});
  const [reactionBusyState218,setReactionBusyState218]=useState<GroupReactionLock218|null>(null);
  const reactionBusyId128=visibleReactionBusy218(
    reactionBusyState218,reactionOwner218.current.revision);
  const reactionLocked218=groupReactionLocked218(
    reactionLock128.current,reactionOwner218.current.revision);
  // Only acknowledged quick additions; never fabricate reaction counts.
  const quickHeartReceipts240=useRef<QuickHeartReceipt240>({revision:-1,ids:[]});
  // The cache is an immediate gesture guard; a state snapshot also ensures
  // FlatList updates when the server ACK wins but the follow-up GET fails.
  const [heartReceiptView247,setHeartReceiptView247]=useState<QuickHeartReceipt240>({
    revision:-1,ids:[],
  });
  // Use the confirmed write barrier: a pre-POST polling GET may have been
  // accepted after the tap but before the POST response.
  const heartReadMarks248=useRef<HeartReadMark248>({revision:-1,marks:[]});
  const heartListExtra248=useMemo(()=>
    ({receipts:heartReceiptView247,serverRead:historyReadSeq248}),
    [heartReceiptView247,historyReadSeq248]);
  const [reactionError203,setReactionError203]=useState<{
    id:string;revision:number
  }|null>(null);
  useEffect(()=>{setReactionError203(null);},
    [activityId,userId,authToken,isForeground,chat.status]);
  const [photoSelection124,setPhotoSelection124]=useState<{id:string;scope:string}|null>(null);
  const [photoGridOpen189,setPhotoGridOpen189]=useState(false);
  const [photoLoading124,setPhotoLoading124]=useState(false);
  const [photoFailed124,setPhotoFailed124]=useState(false);
  const photoLoadGeneration191=useRef(0);
  const photoLoadOwner191=useRef<PhotoLoadSession191|null>(null);
  const photoTouch125=useRef<{x:number;y:number;id:string;scope:string}|null>(null);
  const [photoZoom126,setPhotoZoom126]=useState(1);
  const [photoPan126,setPhotoPan126]=useState<PhotoPan126>({x:0,y:0});
  const [photoViewport126,setPhotoViewport126]=useState({width:0,height:0});
  const photoZoomRef126=useRef(1);
  const photoPanRef126=useRef<PhotoPan126>({x:0,y:0});
  const photoPinch126=useRef<{distance:number;scale:number;id:string;scope:string}|null>(null);
  const photoDrag126=useRef<{x:number;y:number;pan:PhotoPan126;id:string;scope:string}|null>(null);
  const photoLastTap126=useRef<{time:number;x:number;y:number;id:string;scope:string}|null>(null);
  const photoPositionCurrent124=photoPosition124(photoIds124,photoSelection124?.id);
  const activePhotoId124=photoSelection124?.scope===photoScope124&&photoPositionCurrent124
    ?photoSelection124.id:null;
  const photoStrip187=useMemo(()=>photoFilmstrip187(photoIds124,activePhotoId124),
    [photoIds124,activePhotoId124]);
  // Do not keep a private media image visible behind another app screen.
  const photoSource124=isForeground&&activePhotoId124&&activityId&&authToken
    ?privateGroupPhotoSource124(BASE_URL,activityId,activePhotoId124,authToken):null;
  // Capture this render's ID/scope/generation for native Image load events.
  // Do not let an old request overwrite the newly selected photo's state.
  const photoLoadEvent191:PhotoLoadSession191|null=photoSource124&&activePhotoId124
    ?{photoId:activePhotoId124,scope:photoScope124,
      generation:photoLoadGeneration191.current}:null;
  photoLoadOwner191.current=photoLoadEvent191;
  // Fail-closed, private image headers; FlatList only decodes visible rows.
  const photoGridData189=useMemo(()=>
    isForeground?groupPhotoGrid189(photoIds124,BASE_URL,activityId,authToken):[],
    [photoIds124,activityId,authToken,isForeground]);
  // Stable authenticated thumbnail objects prevent needless reloads during pinch/pan.
  const photoThumbSources187=useMemo(()=>{
    if(!isForeground||!activityId||!authToken)return [];
    return photoStrip187.flatMap(thumb=>{
      const source=privateGroupPhotoSource124(BASE_URL,activityId,thumb.id,authToken);
      return source?[{...thumb,source}]:[];
    });
  },[photoStrip187,activityId,authToken,isForeground]);
  function applyPhotoZoom126(scale:number,pan:PhotoPan126=photoPanRef126.current){
    const safeScale=photoZoomScale126(scale);
    const safePan=photoClampPan126(pan,safeScale,photoViewport126);
    photoZoomRef126.current=safeScale;photoPanRef126.current=safePan;
    setPhotoZoom126(safeScale);setPhotoPan126(safePan);
  }
  function resetPhotoZoom126(){
    photoZoomRef126.current=1;photoPanRef126.current={x:0,y:0};
    setPhotoZoom126(1);setPhotoPan126({x:0,y:0});
    photoPinch126.current=null;photoDrag126.current=null;
    photoLastTap126.current=null;photoTouch125.current=null;
  }
  function photoTap126(x:number,y:number){
    if(!activePhotoId124||!Number.isFinite(x)||!Number.isFinite(y))return;
    const tap={time:Date.now(),x,y,id:activePhotoId124,scope:photoScope124};
    if(photoIsDoubleTap126(photoLastTap126.current,tap)){
      photoLastTap126.current=null;
      applyPhotoZoom126(photoZoomRef126.current>1?1:2,{x:0,y:0});
    }else photoLastTap126.current=tap;
  }
  useEffect(()=>{closePhotoViewer191();},[activityId,userId,authToken]);
  // Dismiss immediately when the selected photo is no longer authorized.
  useEffect(()=>{
    if(photoSelection124&&!photoSource124)closePhotoViewer191();
  },[photoSelection124?.id,photoSelection124?.scope,photoSource124?.uri,isForeground]);
  // v127: quoted replies navigate only within this freshly loaded group history.
  const [replyJourney127,setReplyJourney127]=useState<{sourceId:string;targetId:string}|null>(null);
  const [replyHighlightId127,setReplyHighlightId127]=useState<string|null>(null);
  const canReturnComposer265=canReturnToGroupComposer265(
    composerReturn265,composerReturnScope265,replyRevision217,
    composerOriginal264,isForeground,chat.status==='ACTIVE');
  const pendingReplyScroll127=useRef<{id:string;scope:string;retries:number}|null>(null);
  const replyRetryTimer127=useRef<ReturnType<typeof setTimeout>|null>(null);
  function cancelGroupReplyJump266(){
    // Manual gestures and deliberate Latest/Composer navigation override
    // all queued native retries, including ones awaiting a timer callback.
    pendingReplyScroll127.current=null;
    if(replyRetryTimer127.current)clearTimeout(replyRetryTimer127.current);
    replyRetryTimer127.current=null;
  }
  const activeReplyLink127=replyJourney127
    ?replyJump127(visibleMessages,replyJourney127.sourceId):null;
  const canReturnReply127=activeReplyLink127?.targetId===replyJourney127?.targetId&&
    replyReturnIndex127(visibleMessages,activeReplyLink127)!==null;
  useEffect(()=>{
    setComposerReturn265(null);
    setReplyJourney127(null);setReplyHighlightId127(null);
    cancelGroupReplyJump266();
    return()=>{cancelGroupReplyJump266();};
  },[activityId,userId,authToken]);
  useEffect(()=>{
    if(!isForeground)setComposerReturn265(null);
  },[isForeground]);
  useEffect(()=>{
    if(!replyHighlightId127)return;
    const timeout=setTimeout(()=>setReplyHighlightId127(null),2200);
    return()=>clearTimeout(timeout);
  },[replyHighlightId127]);
  function scrollToReplyRow127(id:string){
    // An explicit Reply/Day jump replaces both pending search and old
    // reply retry timers before issuing the new requested destination.
    cancelGroupSearchJump145();
    cancelGroupReplyJump266();
    const index=visibleMessages.findIndex(item=>item.id===id&&!item.deleted_at);
    if(index<0)return;
    nearBottom.current=false;
    setShowJumpToLatest(true);
    pendingReplyScroll127.current={id,scope:photoScope124,retries:0};
    list.current?.scrollToIndex({index,animated:true,viewPosition:0.38});
  }
  function jumpToComposerOriginal264(){
    // React callbacks from A -> B -> A or a backgrounded group cannot
    // replay a previous quote. Resolve again at the moment of the press.
    if(!currentGroupSend202(replyRevision217,sendOwner202.current)||
       !currentGroupSend202(replyMutationRevision217,mutationOwner207.current))return;
    const original=groupComposerOriginal264(
      replyTo,messages,visibleMessages,isForeground);
    if(!original)return;
    // Search owns a separate FlatList jump. Close it before this deliberate
    // quote jump so stale search highlighting cannot compete for the viewport.
    closeSearch();
    Keyboard.dismiss();
    setReplyJourney127(null);
    setComposerReturn265({
      scope:composerReturnScope265,revision:replyRevision217,originalId:original,
    });
    setReplyHighlightId127(original);
    scrollToReplyRow127(original);
  }
  function returnToGroupComposer265(){
    // Do not revive a draft or navigate an old chat on a stale callback.
    if(!currentGroupSend202(replyRevision217,sendOwner202.current)||
       !currentGroupSend202(replyMutationRevision217,mutationOwner207.current)||
       !canReturnToGroupComposer265(composerReturn265,
         composerReturnScope265,replyRevision217,
         groupComposerOriginal264(replyTo,messages,visibleMessages,isForeground),
         isForeground,chat.status==='ACTIVE'))return;
    setComposerReturn265(null);
    jumpToLatest();
    replyComposerRef183.current?.focus();
  }
  function jumpToGroupDay141(dayId:string){
    const choice=loadedGroupDays141.find(day=>day.id===dayId);
    if(!choice||!visibleMessages.some(row=>row.id===dayId&&!row.deleted_at))return;
    Keyboard.dismiss();
    setDayBrowseOpen141(false);
    setReplyJourney127(null);
    setComposerReturn265(null);
    setReplyHighlightId127(dayId);
    scrollToReplyRow127(dayId);
  }
  function jumpToReply127(sourceId:string){
    const link=replyJump127(visibleMessages,sourceId);
    if(!link)return;
    closeSearch();Keyboard.dismiss();
    setComposerReturn265(null);
    setReplyJourney127({sourceId:link.sourceId,targetId:link.targetId});
    setReplyHighlightId127(link.targetId);
    scrollToReplyRow127(link.targetId);
  }
  function returnFromReply127(){
    if(!activeReplyLink127||!canReturnReply127)return;
    const sourceId=activeReplyLink127.sourceId;
    setReplyJourney127(null);
    setReplyHighlightId127(sourceId);
    scrollToReplyRow127(sourceId);
  }
  function invalidatePhotoLoad191(){
    photoLoadGeneration191.current+=1;
    // Reject any callbacks already queued for a previous Image instance.
    photoLoadOwner191.current=null;
  }
  function closePhotoViewer191(){
    invalidatePhotoLoad191();
    resetPhotoZoom126();setPhotoGridOpen189(false);setPhotoSelection124(null);
    setPhotoLoading124(false);setPhotoFailed124(false);
  }
  function openPhoto124(messageId:string){
    if(!isForeground||!activityId||!authToken||!photoIds124.includes(messageId))return;
    invalidatePhotoLoad191();
    resetPhotoZoom126();
    Keyboard.dismiss();
    setPhotoLoading124(true);setPhotoFailed124(false);
    setPhotoGridOpen189(false);
    setPhotoSelection124({id:messageId,scope:photoScope124});
  }
  function movePhoto124(nextId:string|null){
    if(!isForeground||!nextId||!photoIds124.includes(nextId))return;
    invalidatePhotoLoad191();
    resetPhotoZoom126();
    setPhotoLoading124(true);setPhotoFailed124(false);
    setPhotoSelection124({id:nextId,scope:photoScope124});
  }
  function openGroupPhotoGrid190(){
    if(!isForeground||membersOpen||!activityId||!authToken||
       photoGridData189.length===0)return;
    // Start from a confirmed loaded photo, not a guessed older message.
    const selected=photoGridData189[photoGridData189.length-1];
    closeSearch();
    openPhoto124(selected.id);
    setPhotoGridOpen189(true);
  }
  useEffect(() => {
    setOutbox(previous => pruneConfirmedOutbox(
      activeGroupPending202(previous,sendOwner202.current),messages));
  }, [messages]);
  // Only the active group+account+foreground revision may render the menu.
  const menuRevision218=mutationOwner207.current.revision;
  const [actionMessageState218,setActionMessageState218]=useState<GroupMenuState218<ChatMessage>>({
    revision:menuRevision218,value:null,
  });
  const actionMessageSnapshot281=visibleGroupMenu218(actionMessageState218,menuRevision218);
  const [menuTicket285,setMenuTicket285]=useState<GroupMenuTicket285|null>(null);
  const committedMenu285=useRef<CommittedGroupMenu285<ChatMessage>>({
    scope:'',revision:-1,ticket:null,rows:new Map(),
  });
  function setActionMessage(next:React.SetStateAction<ChatMessage|null>){
    if(!currentGroupSend202(menuRevision218,mutationOwner207.current)||
       mutationOwner207.current.scope!==mutationScope207)return;
    setActionMessageState218(previous=>{
      const current=visibleGroupMenu218(previous,menuRevision218);
      return {revision:menuRevision218,
        value:typeof next==='function'?next(current):next};
    });
  }
  const [messageAnchor180,setMessageAnchor180]=useState<{x:number;y:number}|null>(null);
  const [messageScope180,setMessageScope180]=useState('');
  // Render-time mask prevents A -> B -> A menu flash before effect cleanup.
  useEffect(()=>{setActionMessage(null);setMessageAnchor180(null);},
    [activityId,userId,authToken,isForeground]);
  useEffect(()=>{if(membersOpen){setActionMessage(null);setMessageAnchor180(null);}},[membersOpen]);
  // Own the Save request before React rerenders; mask stale busy UI immediately.
  const groupSaveLock215=useRef<GroupSaveLock215>({revision:-1,messageId:null});
  const [groupSaveState215,setGroupSaveState215]=useState<GroupSaveLock215|null>(null);
  const savingMessageId=groupSaveState215?.revision===mutationOwner207.current.revision
    ?groupSaveState215.messageId:null;
  function resolveGroupMenuAction285(message:ChatMessage):ChatMessage|null{
    if(mutationOwner207.current.scope!==mutationScope207||
       !currentGroupSend202(menuRevision218,mutationOwner207.current))return null;
    return currentGroupMenuAction285(
      message,committedMenu285.current,mutationScope207,
      menuRevision218,menuTicket285,isForeground);
  }
  async function saveGroupText(message:ChatMessage){
    const canonical285=resolveGroupMenuAction285(message);
    const ticket285=menuTicket285;
    if(!canonical285||!activityId||!authToken||!copyableMessage(canonical285)||
       mutationOwner207.current.scope!==mutationScope207||
       groupSaveLocked215(groupSaveLock215.current,mutationOwner207.current.revision))return;
    const revision208=mutationOwner207.current.revision;
    groupSaveLock215.current={revision:revision208,messageId:canonical285.id};
    setGroupSaveState215(groupSaveLock215.current);
    try{
      const result=await api<{id:string;already_saved:boolean}>('/me/saved-messages/group',
        authToken,'POST',{activity_id:activityId,message_id:canonical285.id});
      if(!currentGroupSend202(revision208,mutationOwner207.current)||
         committedMenu285.current.ticket!==ticket285)return;
      if(!result?.id)throw Error('Save was not confirmed.');
      setActionMessage(current=>current?.id===message.id?null:current);
      Alert.alert(result.already_saved?'Already saved':'Saved',
        result.already_saved?'This message is already in Saved Messages.':'Open Chats → Saved to find it.');
    }catch(reason){
      if(currentGroupSend202(revision208,mutationOwner207.current)&&
         committedMenu285.current.ticket===ticket285)
        Alert.alert('Save message',reason instanceof Error?reason.message:'Unable to save.');
    }finally{
      groupSaveLock215.current=releaseGroupSave215(
        groupSaveLock215.current,revision208,canonical285.id);
      if(currentGroupSend202(revision208,mutationOwner207.current))
        setGroupSaveState215(null);
    }
  }
  // Preserve the private unsent draft; mask old edit text before effect cleanup.
  // The send owner's epoch advances across A -> B -> A even for the same ID.
  const editScope216=sendOwner202.current.revision;
  const [editingMessageState216,setEditingMessageState216]=useState<{
    revision:number;value:ChatMessage|null;
  }>({revision:editScope216,value:null});
  const editingMessage=visibleGroupEdit216<ChatMessage|null>(
    editingMessageState216,editScope216,null);
  function setEditingMessage(next:React.SetStateAction<ChatMessage|null>){
    const revision=sendOwner202.current.revision;
    setEditingMessageState216(previous=>{
      const current=visibleGroupEdit216<ChatMessage|null>(previous,revision,null);
      return {revision,value:typeof next==='function'?next(current):next};
    });
  }
  const [editingTextState216,setEditingTextState216]=useState({
    revision:editScope216,value:'',
  });
  const editingText=visibleGroupEdit216(editingTextState216,editScope216,'');
  // A new keystroke while an Edit POST is in flight must not be wiped by
  // its ACK, even if the user retypes the same text as before.
  const editTypingEpoch288=useRef(0);
  const setEditingText=(value:string)=>{
    editTypingEpoch288.current+=1;
    setEditingTextState216({revision:sendOwner202.current.revision,value});
  };
  // One synchronous edit/delete lock for both actions, scoped by group epoch.
  const groupMutationLock216=useRef<GroupMutationLock216>({
    revision:-1,action:null,messageId:null,
  });
  const [groupMutationBusyRevision216,setGroupMutationBusyRevision216]=useState<number|null>(null);
  const editBusy=groupMutationBusyRevision216===mutationOwner207.current.revision||
    groupMutationLocked216(groupMutationLock216.current,mutationOwner207.current.revision);
  const mutationStatus216=useRef(chat.status);
  mutationStatus216.current=chat.status;
  function beginGroupMutation216(action:'edit'|'delete',messageId:string,revision:number):boolean{
    if(!isForeground||mutationStatus216.current!=='ACTIVE'||
       mutationOwner207.current.scope!==mutationScope207||
       !currentGroupSend202(revision,mutationOwner207.current)||
       groupMutationLocked216(groupMutationLock216.current,revision))return false;
    groupMutationLock216.current={revision,action,messageId};
    setGroupMutationBusyRevision216(revision);
    return true;
  }
  function finishGroupMutation216(revision:number,action:'edit'|'delete',messageId:string){
    groupMutationLock216.current=releaseGroupMutation216(
      groupMutationLock216.current,revision,action,messageId);
    if(currentGroupSend202(revision,mutationOwner207.current))
      setGroupMutationBusyRevision216(null);
  }
  const editComposerRef181=useRef<React.ComponentRef<typeof TextInput>>(null);
  const replyComposerRef183=useRef<React.ComponentRef<typeof TextInput>>(null);
  const cancelEditFocus268=useRef<CancelEditFocusTicket268|null>(null);
  // An explicit new Edit or Cancel owns a fresh epoch: late Save ACKs from
  // an earlier edit must not close the new edit or steal its keyboard.
  const editIntentRevision270=useRef(0);
  const menuFocus269=useRef<ChatMenuFocusTicket269|null>(null);
  useEffect(()=>{
    setEditingMessage(null);setEditingText('');
    cancelEditFocus268.current=null;
    editIntentRevision270.current+=1;
    menuFocus269.current=null;
  },[activityId,userId,authToken]);
  useEffect(()=>{
    if(editingMessage)return;
    const ticket=cancelEditFocus268.current;
    if(!ticket)return;
    cancelEditFocus268.current=null;
    if(shouldRestoreCancelEditFocus268(
      ticket,photoScope124,replyRevision217,isForeground,draftReady250,
      !!draftError250,false)&&chat.status==='ACTIVE')
      replyComposerRef183.current?.focus();
  },[editingMessage,photoScope124,replyRevision217,isForeground,
     draftReady250,draftError250,chat.status]);
  const canEditOwnText=(message:ChatMessage)=>
    message.sender_id===userId&&!message.deleted_at&&!message.media&&
    chat.status==='ACTIVE'&&!message.id.startsWith('local-')&&
    Number.isFinite(Date.parse(message.sent_at))&&
    Date.now()-Date.parse(message.sent_at)<=48*60*60*1000;
  async function copyGroupMessage(message:ChatMessage){
    const canonical285=resolveGroupMenuAction285(message);
    const ticket285=menuTicket285;
    if(!canonical285||!copyableMessage(canonical285)||!isForeground||
       mutationOwner207.current.scope!==mutationScope207)return;
    const revision208=mutationOwner207.current.revision;
    try{
      await Clipboard.setStringAsync(canonical285.content,{android:{isSensitive:true}});
      if(currentGroupSend202(revision208,mutationOwner207.current)&&
         committedMenu285.current.ticket===ticket285)
        setActionMessage(current=>current?.id===message.id?null:current);
    }catch{
      if(currentGroupSend202(revision208,mutationOwner207.current)&&
         committedMenu285.current.ticket===ticket285)
        Alert.alert('Copy message','Unable to copy the message.');
    }
  }
  function forwardGroupMessage285(message:ChatMessage){
    const canonical285=resolveGroupMenuAction285(message);
    if(!canonical285||!forwardableMessage(canonical285)||!onForwardText)return;
    setActionMessage(current=>current?.id===message.id?null:current);
    onForwardText(canonical285.content);
  }
  function beginGroupEdit(message:ChatMessage){
    const original286=resolveGroupMenuAction285(message);
    if(!original286||!onEditMessage||!canEditOwnText(original286)||
       editBusy||!isForeground||
       mutationStatus216.current!=='ACTIVE'||
       mutationOwner207.current.scope!==mutationScope207)return;
    if(!currentGroupSend202(menuRevision218,mutationOwner207.current)||
       messageScope180!==photoScope124)return;
    menuFocus269.current={
      kind:'edit',scope:photoScope124,revision:menuRevision218,
      messageId:original286.id,
    };
    editIntentRevision270.current+=1;
    setEditingMessage(original286);
    setEditingText(original286.content);
    setReplyTo(null);
    setMediaToolsOpen121(false);setMediaPanel(null);
    setActionMessage(null);
  }
  const canDeleteOwnText=(message:ChatMessage)=>
    message.sender_id===userId&&!message.deleted_at&&!message.media&&
    chat.status==='ACTIVE'&&!message.id.startsWith('local-');
  async function saveGroupEdit(){
    const text=editingText.trim();
    if(!onEditMessage||!editingMessage||!canEditOwnText(editingMessage)
       ||text.length===0||text.length>2000||editBusy||!isForeground||
       mutationOwner207.current.scope!==mutationScope207||
       !currentGroupSend202(replyRevision217,sendOwner202.current))return;
    // The group history can change while an Edit composer stays open.
    // Do not replace a concurrent edit or send to an evicted/deleted row.
    const latest287=currentGroupReply286(
      editingMessage,committedReply286.current,mutationScope207,
      replyMutationRevision217,isForeground,chat.status==='ACTIVE');
    const conflict287=chatEditConflict287(editingMessage,latest287);
    if(conflict287!=='ready'){
      Alert.alert('Message changed',conflict287==='missing'
        ?'This message is no longer available. Copy your edit before closing the editor.'
        :'This message was updated elsewhere. Copy your edit and reopen Edit to review the latest text.');
      return;
    }
    if(!latest287||!canEditOwnText(latest287))return;
    const startedRevision207=mutationOwner207.current.revision;
    const targetId207=editingMessage.id;
    const submittedTypingEpoch288=editTypingEpoch288.current;
    if(!beginGroupMutation216('edit',targetId207,startedRevision207))return;
    const savedEditTicket270:SavedEditTicket270={
      scope:photoScope124,sessionRevision:replyRevision217,
      editIntent:editIntentRevision270.current,messageId:targetId207,
      focusedAtSubmit:editComposerRef181.current?.isFocused()===true,
    };
    try{
      const saved288=await onEditMessage(targetId207,text);
      // The parent may already have published the ACK into group history;
      // otherwise the original row must still be present and unchanged.
      if(!currentGroupSend202(startedRevision207,mutationOwner207.current)||
         !currentGroupSend202(replyRevision217,sendOwner202.current))return;
      const live288=committedReply286.current.scope===mutationScope207
        ?committedReply286.current.rows.get(targetId207):null;
      const ack288=chatEditAck288(editingMessage,saved288,live288,text);
      const sameIntent270=editIntentRevision270.current===savedEditTicket270.editIntent;
      if(ack288==='conflict'){
        if(sameIntent270)
          Alert.alert('Message changed while saving',
            'Your edit remains in the editor. Review the newest message before trying again.');
        return;
      }
      if(sameIntent270){
        if(editTypingEpoch288.current!==submittedTypingEpoch288){
          setEditingMessage(saved288); // Preserve text for a follow-up edit.
          return;
        }
        const returnFocus270=allowSavedEditReturn270(
          savedEditTicket270,photoScope124,replyRevision217,editIntentRevision270.current,
          editingMessage?.id,isForeground,chat.status==='ACTIVE',
          editComposerRef181.current?.isFocused()===true);
        if(returnFocus270)cancelEditFocus268.current={
          scope:photoScope124,revision:replyRevision217,wasFocused:true,
        };
        setEditingMessage(current=>current?.id===targetId207?null:current);
        setEditingText('');
      }
      setActionMessage(current=>current?.id===targetId207?null:current);
    }catch(reason){
      if(currentGroupSend202(startedRevision207,mutationOwner207.current))
        Alert.alert('Edit message',reason instanceof Error?reason.message:'Edit failed.');
    }finally{
      finishGroupMutation216(startedRevision207,'edit',targetId207);
    }
  }
  function confirmGroupDelete(message:ChatMessage){
    if(!onDeleteMessage||!canDeleteOwnText(message)||editBusy||!isForeground||
       mutationOwner207.current.scope!==mutationScope207)return;
    // Capture when the confirmation opens. Pressing "Delete" after leaving
    // the group cannot dispatch a stale mutation to its old account.
    const startedRevision207=mutationOwner207.current.revision;
    Alert.alert('Delete message?','Remove this message for everyone in the group?',[
      {text:'Cancel',style:'cancel'},
      {text:'Delete for everyone',style:'destructive',onPress:()=>{
        if(!currentGroupSend202(startedRevision207,mutationOwner207.current))return;
        // The native Alert may outlive a read-only transition or another tap.
        if(!canDeleteOwnText(message)||
           !beginGroupMutation216('delete',message.id,startedRevision207))return;
        void onDeleteMessage(message.id).then(()=>{
          if(!currentGroupSend202(startedRevision207,mutationOwner207.current))return;
          setActionMessage(current=>current?.id===message.id?null:current);
          setEditingMessage(current=>current?.id===message.id?null:current);
        }).catch(reason=>{
          if(currentGroupSend202(startedRevision207,mutationOwner207.current))
            Alert.alert('Delete message',reason instanceof Error?reason.message:'Deletion failed.');
        }).finally(()=>{
          finishGroupMutation216(startedRevision207,'delete',message.id);
        });
      }},
    ]);
  }
  // Scope every composer panel and GIF draft to the displayed group. The
  // previous group's URL must be hidden before a cleanup effect can run.
  const [mediaPanelState211,setMediaPanelState211]=useState<{
    scope:string;value:'stickers'|'gif'|null
  }>({scope:photoScope124,value:null});
  const mediaPanel=scopedMediaValue211(photoScope124,mediaPanelState211,null);
  const setMediaPanel=(value:'stickers'|'gif'|null)=>
    setMediaPanelState211({scope:photoScope124,value});
  const [mediaToolsState211,setMediaToolsState211]=useState({
    scope:photoScope124,value:false,
  });
  const mediaToolsOpen121=scopedMediaValue211(photoScope124,mediaToolsState211,false);
  const setMediaToolsOpen121=(next:boolean|((open:boolean)=>boolean))=>
    setMediaToolsState211(previous=>({
      scope:photoScope124,
      value:typeof next==='function'
        ?next(scopedMediaValue211(photoScope124,previous,false)):next,
    }));
  const attachments122=attachmentOptions122(!!onSendMedia,!!onUploadMedia,MEDIA_UPLOADS_PAUSED);
  const [gifDraft211,setGifDraft211]=useState({scope:photoScope124,value:''});
  const gifUrl=scopedMediaValue211(photoScope124,gifDraft211,'');
  const setGifUrl=(value:string)=>setGifDraft211({scope:photoScope124,value});
  const mediaScope211=mutationScope207+'|'+chat.status;
  const mediaOwner211=useRef({scope:mediaScope211,revision:0});
  mediaOwner211.current=nextGroupSendOwner202(mediaOwner211.current,mediaScope211);
  useEffect(()=>()=>{mediaOwner211.current={
    scope:mediaOwner211.current.scope,
    revision:mediaOwner211.current.revision+1,
  };},[]);
  const mediaInFlight211=useRef({revision:-1,active:false});
  const [mediaBusyRevision211,setMediaBusyRevision211]=useState<number|null>(null);
  const mediaBusy=mediaBusyRevision211===mediaOwner211.current.revision;
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swipeHandled = useRef(false);
  const longPressHandled=useRef(false);
  const lastGroupTextTap199=useRef<GroupTextTap199|null>(null);
  // A short drag, canceled gesture or multi-finger touch must not complete
  // a previously primed text double tap and accidentally add a heart.
  const tapInterrupted239=useRef(false);
  const multiTouch239=useRef(false);
  function interruptTextTap239(){
    tapInterrupted239.current=true;
    lastGroupTextTap199.current=null;
  }
  useEffect(()=>{lastGroupTextTap199.current=null;},[photoScope124]);
  const [currentNamesState214,setCurrentNamesState214]=useState({
    revision:memberOwner214.current.revision,
    value:{} as Record<string,string>,
  });
  const currentNames=visibleMemberView214(
    currentNamesState214,memberOwner214.current.revision,{} as Record<string,string>);
  const memberLoader = useRef(onLoadMembers);
  memberLoader.current = onLoadMembers;
  // Refresh public nicknames independently from historical message snapshots.
  // Only the authorized members API can supply these user_id -> name pairs.
  useEffect(() => {
    let active = true;
    let loading = false;
    const startedRevision214=memberOwner214.current.revision;
    async function refreshNames() {
      if(!active||!isForeground||
        !currentGroupSend202(startedRevision214,memberOwner214.current))return;
      const loadMembers = memberLoader.current;
      if (!loadMembers || loading) return;
      loading = true;
      try {
        const rows = await loadMembers();
        if (!active||
          !currentGroupSend202(startedRevision214,memberOwner214.current))return;
        const names: Record<string, string> = {};
        rows.forEach(row => { if (row.user_id && row.display_name) names[row.user_id] = row.display_name; });
        setCurrentNamesState214({revision:startedRevision214,value:names});
      } catch { /* Keep the message snapshot if the member directory is temporarily unavailable. */ }
      finally { loading = false; }
    }
    void refreshNames();
    const timer = setInterval(() => { void refreshNames(); }, 20_000);
    return () => { active = false; clearInterval(timer); };
  }, [activityId,userId,authToken,isForeground,chat.closes_at]);
  const getSenderName = (message: ChatMessage) =>
    currentNames[message.sender_id] || message.sender_name?.trim() || 'Participant';
  const matches = useMemo(() => findMessageMatches(messages, searchQuery), [messages, searchQuery]);
  const selectedPosition = matches.findIndex(item => item.id === selectedMatchId);
  const activePosition = selectedPosition < 0 ? matches.length - 1 : selectedPosition;
  const activeMatchId = matches[activePosition]?.id ?? null;

  // v145: search uses the same virtualized list but has its own scoped,
  // capped retry instead of accidentally reusing the v127 Reply retry.
  const pendingSearchScroll145=useRef<PendingGroupSearch145|null>(null);
  const searchRetryTimer145=useRef<ReturnType<typeof setTimeout>|null>(null);
  const latestSearchRows145=useRef(visibleMessages);
  latestSearchRows145.current=visibleMessages;
  function cancelGroupSearchJump145(){
    pendingSearchScroll145.current=null;
    if(searchRetryTimer145.current)clearTimeout(searchRetryTimer145.current);
    searchRetryTimer145.current=null;
  }
  useEffect(()=>()=>{cancelGroupSearchJump145();},[photoScope124]);
  useEffect(() => {
    cancelGroupSearchJump145();
    if (!searchOpen || !activeMatchId) return;
    const index = messages.findIndex(item => item.id === activeMatchId);
    if(index<0)return;
    // A new search supersedes a previous Reply scroll, not vice versa.
    cancelGroupReplyJump266();
    pendingSearchScroll145.current={id:activeMatchId,scope:photoScope124,retries:0};
    list.current?.scrollToIndex({index,animated:true,viewPosition:0.45});
  }, [searchOpen, searchQuery, activeMatchId, photoScope124]);

  function navigateSearch(direction: -1 | 1) {
    const index = navigateMatchIndex(activePosition, matches.length, direction);
    if (index >= 0) setSelectedMatchId(matches[index].id);
  }
  function closeSearch() {
    setSearchOpen(false);
    setSearchQuery('');
    setSelectedMatchId(null);
  }
  function handleGroupComposerFocus280(follow:boolean){
    if(!composerFocusOwnsJump280(mutationScope207,committedGroupFocus280.current.scope,
      isForeground,committedGroupFocus280.current.foreground)||
       !currentGroupSend202(replyRevision217,sendOwner202.current)||
       !currentGroupSend202(replyMutationRevision217,mutationOwner207.current))return;
    // A deliberate focus supersedes queued Reply/Search retries; preserve
    // selected Reply, search query, draft, and older-history reading position.
    cancelGroupSearchJump145();
    cancelGroupReplyJump266();
    setInputFocused135(true);
    if(follow){
      setMediaToolsOpen121(false);setMediaPanel(null);
      if(shouldFollowComposer135(searchOpen,nearBottom.current))
        list.current?.scrollToEnd({animated:false});
    }
  }
  function jumpToLatest() {
    setComposerReturn265(null);
    cancelGroupSearchJump145();
    cancelGroupReplyJump266();
    closeSearch();
    nearBottom.current = true;
    setShowJumpToLatest(false);
    setNewIncoming137(0);
    list.current?.scrollToEnd({ animated: true });
  }
  async function openMembers(memberId: string | null = null, fromMessage = false) {
    if (!onLoadMembers||!isForeground||
      memberOwner214.current.scope!==memberScope214)return;
    const startedRevision214=memberOwner214.current.revision;
    const generation = ++membersRequest.current;
    Keyboard.dismiss();
    setMembersOpen(true);
    setMembersLoading(true);
    setMembersError('');
    setMembers([]);
    setSelectedMemberId(memberId);
    setProfileFromMessage(fromMessage);
    try {
      // A tapped sender is NOT proof of current membership. Revalidate with
      // the caller's authorized directory before rendering a profile.
      const result = await onLoadMembers();
      if (membersRequest.current === generation&&
        currentGroupSend202(startedRevision214,memberOwner214.current))
        setMembers(result);
    } catch {
      if (membersRequest.current === generation&&
          currentGroupSend202(startedRevision214,memberOwner214.current)) {
        setMembers([]);
        setMembersError('Unable to load members. Try again later.');
      }
    } finally {
      if (membersRequest.current === generation&&
          currentGroupSend202(startedRevision214,memberOwner214.current))
        setMembersLoading(false);
    }
  }
  // v67: open the same verified Members directory when navigating from
  // Activity Details. One-shot on mount: closing People must not reopen it.
  // The existing onLoadMembers request is the only source of member identity.
  useEffect(() => {
    if(initialMembersOpen67 && onLoadMembers && activityId && authToken){
      void openMembers();
    }
    return () => { membersRequest.current += 1; };
    // The opening intent is consumed only once for this ChatScreen mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function closeMembers() {
    membersRequest.current += 1;
    setMembersOpen(false);
    setMembers([]);
    setMemberQuery68('');
    setMemberRole68('all');
    setSelectedMemberId(null);
    setProfileFromMessage(false);
    setMembersLoading(false);
    setMembersError('');
  }
  function backFromMemberProfile() {
    if (profileFromMessage) closeMembers();
    else setSelectedMemberId(null);
  }
  const selectedMember = verifiedMemberFromDirectory(members, selectedMemberId);
  const memberPager100 = memberProfilePager100(filteredMembers68,selectedMemberId);
  // v219: profile data must belong to the authorized group + selected member.
  // A -> B -> A, profile paging and foreground changes create new epochs.
  const profileScope219=[memberOwner214.current.revision,
    membersOpen?selectedMember?.user_id??'':''].join('|');
  const profileOwner219=useRef({scope:profileScope219,revision:0});
  profileOwner219.current=nextGroupSendOwner202(profileOwner219.current,profileScope219);
  useEffect(()=>()=>{profileOwner219.current={
    scope:profileOwner219.current.scope,revision:profileOwner219.current.revision+1,
  };},[]);
  type ProfileData219={
    social:SharedSocialProfile|null;socialLoading:boolean;
    friendship:Friendship|null;friendForId:string|null;friendLoading:boolean;
    error:string;busy:boolean;
  };
  const emptyProfile219:ProfileData219={
    social:null,socialLoading:false,friendship:null,friendForId:null,
    friendLoading:false,error:'',busy:false,
  };
  const [profileState219,setProfileState219]=useState<{
    revision:number;value:ProfileData219;
  }>({revision:profileOwner219.current.revision,value:emptyProfile219});
  const currentProfile219=visibleMemberProfile219(
    profileState219,profileOwner219.current.revision,emptyProfile219);
  const sharedSocial=currentProfile219.social;
  const sharedBioLoading=currentProfile219.socialLoading;
  const friendship=currentProfile219.friendship;
  const friendForId=currentProfile219.friendForId;
  const friendshipLoading=currentProfile219.friendLoading;
  const friendshipError=currentProfile219.error;
  const profileActionLock219=useRef<ProfileActionLock219>({
    revision:-1,memberId:null,
  });
  const friendshipBusy=currentProfile219.busy||
    profileActionLocked219(profileActionLock219.current,profileOwner219.current.revision);
  function updateProfile219(revision:number,patch:Partial<ProfileData219>){
    setProfileState219(previous=>{
      if(!currentGroupSend202(revision,profileOwner219.current))return previous;
      const current=visibleMemberProfile219(previous,revision,emptyProfile219);
      return {revision,value:{...current,...patch}};
    });
  }
  function profileCurrent219(revision:number,memberId:string){
    return currentGroupSend202(revision,profileOwner219.current)&&
      profileOwner219.current.scope===profileScope219&&
      friendTargetRef.current===memberId&&isForeground;
  }
  function beginProfileAction219(revision:number,memberId:string):boolean{
    if(!profileCurrent219(revision,memberId)||
       profileActionLocked219(profileActionLock219.current,revision))return false;
    profileActionLock219.current={revision,memberId};
    // A previous friendship GET must not undo a confirmed friend/block action.
    friendStatusReadEpoch219.current={
      revision,serial:friendStatusReadEpoch219.current.serial+1,
    };
    updateProfile219(revision,{busy:true,error:'',friendLoading:false});
    return true;
  }
  function finishProfileAction219(revision:number,memberId:string){
    profileActionLock219.current=releaseProfileAction219(
      profileActionLock219.current,revision,memberId);
    if(profileCurrent219(revision,memberId))updateProfile219(revision,{busy:false});
  }
  const socialLoader=useRef(onLoadSocialProfile);
  socialLoader.current=onLoadSocialProfile;
  const friendStatusLoader=useRef(onLoadFriendStatus);
  friendStatusLoader.current=onLoadFriendStatus;
  const friendTargetRef=useRef<string|null>(null);
  friendTargetRef.current=membersOpen?selectedMember?.user_id??null:null;
  const friendStatusReadEpoch219=useRef({revision:-1,serial:0});
  useEffect(()=>{
    let active=true;
    const startedRevision219=profileOwner219.current.revision;
    const verifiedId=membersOpen?selectedMember?.user_id:null;
    updateProfile219(startedRevision219,{social:null,socialLoading:!!(verifiedId&&socialLoader.current)});
    if(verifiedId&&socialLoader.current){
      void socialLoader.current(verifiedId).then(profile=>{
        if(active&&profileCurrent219(startedRevision219,verifiedId))
          updateProfile219(startedRevision219,{social:profile});
      }).catch(()=>{
        if(active&&profileCurrent219(startedRevision219,verifiedId))
          updateProfile219(startedRevision219,{social:null});
      }).finally(()=>{
        if(active&&profileCurrent219(startedRevision219,verifiedId))
          updateProfile219(startedRevision219,{socialLoading:false});
      });
    }
    return()=>{active=false;};
  },[profileScope219]);
  useEffect(()=>{
    let active=true;
    const startedRevision219=profileOwner219.current.revision;
    const verifiedId=membersOpen?selectedMember?.user_id:null;
    const shouldLoad=!!(verifiedId&&verifiedId!==userId&&friendStatusLoader.current);
    const readTicket219={
      revision:startedRevision219,serial:friendStatusReadEpoch219.current.serial+1,
    };
    friendStatusReadEpoch219.current=readTicket219;
    const isCurrentRead219=()=>active&&
      profileCurrent219(startedRevision219,verifiedId??'')&&
      profileStatusFresh219(readTicket219,friendStatusReadEpoch219.current);
    updateProfile219(startedRevision219,{
      friendship:null,friendForId:null,friendLoading:shouldLoad,error:'',busy:false,
    });
    if(shouldLoad&&verifiedId&&friendStatusLoader.current){
      void friendStatusLoader.current(verifiedId).then(result=>{
        if(isCurrentRead219())
          updateProfile219(startedRevision219,{friendForId:verifiedId,friendship:result});
      }).catch(()=>{
        if(isCurrentRead219())
          updateProfile219(startedRevision219,{
            error:'Unable to check friend request. Reopen this profile to retry.',
          });
      }).finally(()=>{
        if(isCurrentRead219())
          updateProfile219(startedRevision219,{friendLoading:false});
      });
    }
    return()=>{active=false;};
  },[profileScope219,userId]);

  async function changeFriendship(action:FriendAction):Promise<void>{
    const verifiedId=selectedMember?.user_id;
    const revision=profileOwner219.current.revision;
    if(!verifiedId||verifiedId===userId||!onFriendAction||
       !beginProfileAction219(revision,verifiedId))return;
    try{
      const result=await onFriendAction(verifiedId,action);
      if(profileCurrent219(revision,verifiedId)&&friendTargetRef.current === verifiedId)
        updateProfile219(revision,{friendForId:verifiedId,friendship:result});
    }catch(reason){
      if(profileCurrent219(revision,verifiedId))
        updateProfile219(revision,{
          error:reason instanceof Error?reason.message:'Friend request unavailable.',
        });
    }finally{
      finishProfileAction219(revision,verifiedId);
    }
  }

  async function changeBlock(action:'block'|'unblock'):Promise<void>{
    const verifiedId=selectedMember?.user_id;
    const revision=profileOwner219.current.revision;
    if(!verifiedId||verifiedId===userId||!authToken||!activityId||
       !beginProfileAction219(revision,verifiedId))return;
    try{
      const result=await api<Friendship>('/me/blocks/action',authToken,'POST',{
        target_id:verifiedId,action,activity_id:activityId,
      });
      if(profileCurrent219(revision,verifiedId)&&friendTargetRef.current === verifiedId)
        updateProfile219(revision,{friendForId:verifiedId,friendship:result});
    }catch(reason){
      if(profileCurrent219(revision,verifiedId))
        updateProfile219(revision,{
          error:reason instanceof Error?reason.message:'Block action unavailable.',
        });
    }finally{
      finishProfileAction219(revision,verifiedId);
    }
  }

  async function submitMemberReport(reason:ReportReason,details:string):Promise<void>{
    const verifiedId=selectedMember?.user_id;
    const revision=profileOwner219.current.revision;
    if(!verifiedId||verifiedId===userId||friendTargetRef.current !== verifiedId||
       !activityId||!authToken||!profileCurrent219(revision,verifiedId))
      throw new Error('Member profile is unavailable.');
    const result=await api<{status:'submitted'}>('/me/reports',authToken,'POST',{
      target_id:verifiedId,activity_id:activityId,reason,details,
    });
    if(result.status!=='submitted')throw new Error('Report was not confirmed.');
  }

  const writable = chat.status === 'ACTIVE';
  // A temporary offline/revalidation pause is not the same as an expired
  // group chat. Keep this status independent from write permissions.
  const composerRecovery242=groupReadOnlyComposer242(
    chat.status,chat.notice,'Messaging is closed. You can still read the conversation.');
  // A referenced message can fall outside the last 100 fetched rows.
  const messagesById = useMemo(() => new Map<string, ChatMessage>(messages.map(message => [message.id, message] as const)), [messages]);
  // Capture only COMMITTED group history and menu openings. Native Pressable
  // callbacks from an abandoned render or another menu cannot borrow access.
  React.useLayoutEffect(()=>{
    const active=isForeground&&!membersOpen&&
      messageScope180===photoScope124&&
      actionMessageSnapshot281?.id===menuTicket285?.messageId&&
      currentGroupSend202(menuRevision218,mutationOwner207.current);
    committedMenu285.current={
      scope:mutationScope207,revision:menuRevision218,
      ticket:active?menuTicket285:null,
      rows:active?messagesById:new Map<string,ChatMessage>(),
    };
    return()=>{committedMenu285.current={
      scope:'',revision:-1,ticket:null,rows:new Map<string,ChatMessage>(),
    };};
  },[mutationScope207,menuRevision218,isForeground,membersOpen,
     messageScope180,photoScope124,actionMessageSnapshot281,menuTicket285,messagesById]);
  // The selected menu is read-only if its row was edited, deleted, evicted,
  // or belongs to an older group/account/foreground revision.
  const actionMessage=currentLoadedMenu281(
    actionMessageSnapshot281,messagesById,
    messageScope180===photoScope124&&!membersOpen&&isForeground&&
    currentGroupSend202(menuRevision218,mutationOwner207.current));
  // Read-only history may show emoji counts but never send a new write.
  const authenticatedReact206=!!onReact&&!!activityId&&!!authToken&&!!userId;
  const canReactMenu206=groupReactionEnabled206(
    chat.status,isForeground,authenticatedReact206,reactionLocked218,
    actionMessage?messagesById.get(actionMessage.id):null);
  function sendSelectedReply() {
    const submittedDraft243=draft;
    const content = composerValue243.trim();
    if (!isForeground||
      !currentGroupSend202(replyRevision217,sendOwner202.current)||
      !currentGroupSend202(replyMutationRevision217,mutationOwner207.current))return;
    if (!draftReady250||draftError250||busy || !writable || !userId || replyUnavailable200 ||
      !content || content.length>CHAT_TEXT_LIMIT130 || submitGuard.current === content) return;
    submitGuard.current = content;
    // This ticket survives the UI component, but never owns later typing.
    const draftTicket252=activityId
      ?chatDraftVault106.captureSend252(userId,'group',activityId,submittedDraft243)
      :null;
    const replyToId = replyTo?.id;
    const startedRevision202=sendOwner202.current.revision;
    const submittedDraftEpoch244=draftIntentEpoch244.current;
    const localId = `local-${++pendingSequence.current}`;
    // Optimistic UI: clear the composer and show the outgoing bubble BEFORE
    // the network finishes; each tap carries a frozen text + reply target.
    const localMessage: ChatViewMessage = {
      id: localId, sender_id: userId, sender_name: 'You', content,
      sent_at: new Date().toISOString(), reply_to_id: replyToId,
      ownerRevision202:startedRevision202,delivery: 'sending',
      draftIntentEpoch244:submittedDraftEpoch244,
    };
    // v267: Once Send is accepted, outgoing content belongs at Latest,
    // even when a message search or an old quote jump was active.
    // Do NOT dismiss the keyboard; leave the composing TextInput mounted.
    cancelGroupSearchJump145();
    cancelGroupReplyJump266();
    closeSearch();
    setReplyJourney127(null);
    setDayBrowseOpen141(false);
    nearBottom.current = true;
    setNewIncoming137(0);
    setOutbox(previous => [...activeGroupPending202(previous,sendOwner202.current),
      localMessage]);
    // The encrypted draft is NOT erased until server confirmation. Only
    // its visible input is emptied; navigation/offline failure retains text.
    hiddenDraftIntentEpoch244.current=submittedDraftEpoch244;
    setHiddenSubmittedDraft243(submittedDraft243);
    setReplyTo(null);
    setMediaPanel(null);setMediaToolsOpen121(false);
    // Start the POST synchronously in the Send event. A later chat switch
    // must not silently cancel a message whose composer is already cleared.
    void dispatchGroupSend204(()=>onSend(content, replyToId)).then(saved => {
      if (!saved || !saved.id) throw new Error('Server did not confirm the message.');
      // Reconcile the encrypted old attempt even after the screen unmounts.
      // A serialized version check protects new/identical text on reopen.
      if(draftTicket252)
        void chatDraftVault106.confirmSent252(draftTicket252).catch(()=>{});
      if(!currentGroupSend202(startedRevision202,sendOwner202.current))return;
      // Never erase newer typing or another message's still-pending draft.
      if(shouldClearConfirmedDraft130(submittedDraft243,latestGroupDraft243.current)&&
         groupDraftIntentCurrent244(submittedDraftEpoch244,draftIntentEpoch244.current)){
        draftIntentEpoch244.current+=1;
        latestGroupDraft243.current='';
        onDraftChange('');
      }
      // State updates can be deferred. Compare attempt identity when applied:
      // the newer, identically worded send owns its own pending mask.
      setHiddenSubmittedDraft243(current=>
        hiddenDraftIntentEpoch244.current===submittedDraftEpoch244&&
        current===submittedDraft243?null:current);
      setOutbox(previous => previous.map(message =>
        message.id === localId && message.ownerRevision202 === startedRevision202
        ? { ...message, delivery: 'sent' as const, savedId: saved.id } : message));
    }).catch(reason => {
      if(!currentGroupSend202(startedRevision202,sendOwner202.current))return;
      const unsupportedReply = !!replyToId && reason instanceof ApiHttpError && reason.status === 422;
      const explanation = unsupportedReply
        ? 'Reply not supported by the current API. No quote was sent.'
        : 'Not confirmed. Check the chat before sending again.';
      // Do not automatically retry an ambiguous network error: the server
      // might have committed the message before the connection failed.
      setOutbox(previous => previous.map(message =>
        message.id === localId && message.ownerRevision202 === startedRevision202
        ? { ...message, delivery: 'failed' as const, deliveryError: explanation } : message));
    });
  }
  async function reactToMessage(messageId: string, emoji: string, quickAdd240=false) {
    // The backend toggles ❤️: a successful POST and stale history must not
    // let a later quick gesture silently undo an acknowledged quick heart.
    const confirmedMessage240=messagesById.get(messageId);
    if(quickAdd240&&(emoji!=='❤️'||
       !groupQuickHeartAllowed203(confirmedMessage240,
         isSafeGifUrl(confirmedMessage240?.content??''))||
       quickHeartAcknowledged240(quickHeartReceipts240.current,
         reactionOwner218.current.revision,messageId)))return;
    // The lock is checked and acquired synchronously at tap time.
    if(!onReact||reactionOwner218.current.scope!==reactionScope218||
       !REACTION_EMOJIS.some(value=>value===emoji)||
       !groupReactionEnabled206(chat.status,isForeground,authenticatedReact206,
         groupReactionLocked218(reactionLock128.current,reactionOwner218.current.revision),
         messagesById.get(messageId)))return;
    const revision203=reactionOwner218.current.revision;
    reactionLock128.current={revision:revision203,messageId};
    setReactionBusyState218(reactionLock128.current);
    setReactionError203(null);
    try{
      const success=await onReact(messageId,emoji,quickAdd240);
      if(currentGroupSend202(revision203,reactionOwner218.current)){
        if(success){
          quickHeartReceipts240.current=quickAdd240
            ?acknowledgeQuickHeart240(quickHeartReceipts240.current,revision203,messageId)
            :clearQuickHeartReceipt240(quickHeartReceipts240.current,revision203,messageId);
          heartReadMarks248.current=quickAdd240
            ?rememberHeartReadMark248(heartReadMarks248.current,revision203,messageId,historyWriteBarrier248())
            :clearHeartReadMark248(heartReadMarks248.current,revision203,messageId);
          setHeartReceiptView247(quickHeartReceipts240.current);
          setActionMessage(current=>current?.id===messageId?null:current);
        }else setReactionError203({id:messageId,revision:revision203});
      }
    }catch{
      if(currentGroupSend202(revision203,reactionOwner218.current))
        setReactionError203({id:messageId,revision:revision203});
    }
    finally{
      reactionLock128.current=releaseGroupReaction218(
        reactionLock128.current,revision203,messageId);
      if(currentGroupSend202(revision203,reactionOwner218.current))
        setReactionBusyState218(null);
    }
  }
  async function sendMedia(content: string) {
    if(!onSendMedia||mediaBusy||busy||!isForeground||chat.status!=='ACTIVE')return;
    const startedRevision211=mediaOwner211.current.revision;
    // A same-frame second tap must not dispatch another POST while React
    // has not yet rendered the pending/disabled button.
    if(mediaInFlight211.current.revision===startedRevision211&&
      mediaInFlight211.current.active)return;
    mediaInFlight211.current={revision:startedRevision211,active:true};
    setMediaBusyRevision211(startedRevision211);
    try{
      const success=await onSendMedia(content);
      if(!currentGroupSend202(startedRevision211,mediaOwner211.current))return;
      if(success){
        setMediaPanel(null);setMediaToolsOpen121(false);setGifUrl('');
      }
      // If not confirmed, keep the user's GIF link for manual recovery;
      // never auto-retry an ambiguous network result.
    }catch(reason){
      if(currentGroupSend202(startedRevision211,mediaOwner211.current))
        Alert.alert('Send media',reason instanceof Error?reason.message:'Media not confirmed.');
    }finally{
      if(mediaInFlight211.current.revision===startedRevision211)
        mediaInFlight211.current={revision:startedRevision211,active:false};
      if(currentGroupSend202(startedRevision211,mediaOwner211.current))
        setMediaBusyRevision211(null);
    }
  }
  return <View ref={chatRootRef} onLayout={remeasureKeyboardOnLayout}
    style={[styles.root, keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined]}>
    <View style={styles.header}>
      <View pointerEvents="none" style={styles.headerRail113}/>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={backAccessibilityLabel}
        style={styles.backButton}><Text style={styles.backLabel}>‹</Text></Pressable>
      <View style={styles.chatAvatar121} accessibilityLabel="Group avatar">
        <Text style={styles.chatAvatarText121}>{chatAvatarInitials121(title)}</Text>
      </View>
      {/* v98: tap the activity title to open the existing authorized
          member directory; leave the explicit Members shortcut intact. */}
      {onLoadMembers ? <Pressable accessibilityRole="button"
        accessibilityLabel={membersOpen ? 'Return to group messages' : 'View people in this group'}
        accessibilityHint={groupHeader98.titleHint}
        onPress={() => { setGroupOptionsOpen195(false);if (membersOpen) closeMembers(); else { closeSearch(); void openMembers(); } }}
        style={styles.headerTitle98}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{groupHeader98.subtitle}</Text>
      </Pressable> : <View style={styles.headerTitle98}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{groupHeader98.subtitle}</Text>
      </View>}
      {!membersOpen && <Pressable accessibilityRole="button" accessibilityLabel={searchOpen ? 'Close message search' : 'Search messages'}
        style={styles.searchToggle} onPress={() => {
          setGroupOptionsOpen195(false);
          if (searchOpen) closeSearch(); else setSearchOpen(true);
        }}>
        <Text style={styles.searchToggleText}>{searchOpen ? '×' : '⌕'}</Text>
      </Pressable>}
      {(onLoadMembers||!!activityId)&&<Pressable accessibilityRole="button"
        accessibilityLabel={groupOptionsOpen195?'Close group options':'More group options'}
        accessibilityState={{expanded:groupOptionsOpen195}}
        style={[styles.searchToggle,groupOptionsOpen195&&styles.groupOptionsActive195]}
        onPress={()=>{Keyboard.dismiss();setGroupOptionsOpen195(value=>!value);}}>
        <Text style={styles.groupMoreIcon195}>{groupOptionsOpen195?'×':'⋯'}</Text>
      </Pressable>}
    </View>
    {groupOptionsOpen195&&(onLoadMembers||!!activityId)&&
      <View style={styles.groupOptionsOverlay197}
        accessibilityViewIsModal onAccessibilityEscape={()=>setGroupOptionsOpen195(false)}>
          <Pressable style={styles.groupOptionsBackdrop197}
            accessibilityRole="button" accessibilityLabel="Close group options"
            onPress={()=>setGroupOptionsOpen195(false)}/>
          <View style={styles.groupOptionsTray195}>
            <View style={styles.groupOptionsHandle197}/>
            <View style={styles.groupOptionsTop197}>
              <Text style={styles.groupOptionsHeading195}>GROUP OPTIONS</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close group options"
                style={styles.groupOptionsClose197}
                onPress={()=>setGroupOptionsOpen195(false)}>
                <Text style={styles.groupOptionsCloseText197}>×</Text>
              </Pressable>
            </View>
        {onLoadMembers && <Pressable accessibilityRole="button"
          accessibilityLabel={membersOpen ? 'Back to messages' : 'View group members'}
          style={styles.groupOption195}
          onPress={() => {
            setGroupOptionsOpen195(false);
            if (membersOpen) closeMembers(); else { closeSearch(); void openMembers(); }
          }}>
          <Text style={styles.groupOptionIcon195}>👥</Text>
          <Text style={styles.groupOptionText195}>{membersOpen?'Back to chat':'Members'}</Text>
          <Text style={styles.groupOptionChevron195}>›</Text>
        </Pressable>}
        {!!activityId&&!membersOpen&&isForeground&&photoGridData189.length>0&&
          <Pressable accessibilityRole="button"
            accessibilityLabel="Browse shared group photos"
            accessibilityHint="Opens the private photo grid of loaded group messages"
            style={styles.groupOption195}
            onPress={()=>{setGroupOptionsOpen195(false);openGroupPhotoGrid190();}}>
            <Text style={styles.groupOptionIcon195}>▦</Text>
            <Text style={styles.groupOptionText195}>Shared photos</Text>
            <Text style={styles.groupOptionChevron195}>›</Text>
          </Pressable>}
        {!!activityId && !membersOpen && <Pressable accessibilityRole="button"
          accessibilityLabel="Group settings" style={styles.groupOption195}
          onPress={()=>{
            setGroupOptionsOpen195(false);
            setSettingsOpen(value=>!value);setEditingSettings(groupSettings);
          }}>
          <Text style={styles.groupOptionIcon195}>⚙</Text>
          <Text style={styles.groupOptionText195}>Group settings</Text>
          <Text style={styles.groupOptionChevron195}>›</Text>
        </Pressable>}
          </View>
      </View>}

    {/* v99 uses only the currently displayed, server-authorized activity.
        Never derive metadata or permissions from message text or a chat title. */}
    {!membersOpen && eventPreview99 && <View style={styles.eventCard99}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={eventCardOpen99 ? 'Hide group event information' : 'Show group event information'}
        accessibilityState={{expanded:eventCardOpen99}}
        style={styles.eventCardToggle99}
        onPress={()=>{Keyboard.dismiss();setEventCardOpen99(open=>!open);}}>
        <Text style={styles.eventCardToggleText99} numberOfLines={1}>📅 Event info</Text>
        <Text style={styles.eventCardArrow99}>{eventCardOpen99?'⌃':'⌄'}</Text>
      </Pressable>
      {eventCardOpen99 && <View style={styles.eventCardBody99}>
        <Text style={styles.eventCardTitle99} numberOfLines={2}>{eventPreview99.title}</Text>
        <Text style={styles.eventCardInfo99}>🕒 {eventPreview99.schedule}</Text>
        <Text style={styles.eventCardInfo99}>📍 {eventPreview99.venue}</Text>
        {!!eventPreview99.notice && <Text style={styles.eventCardWarning99}>
          {eventPreview99.notice}</Text>}
        {!!onOpenActivityDetails99 && <Pressable accessibilityRole="button"
          accessibilityLabel="View activity details from group chat"
          accessibilityHint="Opens the existing activity details and returns to this conversation on Back"
          disabled={busy}
          style={[styles.eventCardDetails99,busy&&styles.eventCardDisabled99]}
          onPress={onOpenActivityDetails99}>
          <Text style={styles.eventCardDetailsText99}>View details ›</Text>
        </Pressable>}
      </View>}
    </View>}

    {!membersOpen && settingsOpen && groupSettings && editingSettings && <View style={styles.groupSettingsBox}>
      <View style={styles.adminHeading107}>
        <View style={styles.adminHeadingCopy107}>
          <Text style={styles.adminEyebrow107}>ACTIVITYMAP · GROUP CONTROLS</Text>
          <Text style={styles.settingsTitle}>⚙  Group settings</Text>
          <Text style={styles.settingsNote}>{
            groupSettings.is_organizer?'Organizer · Full admin permissions':
            groupSettings.can_manage?'Admin · Manage settings and members':
              'Member · View group rules'
          }</Text>
        </View>
        <Text style={styles.adminRoleBadge107}>
          {groupSettings.is_organizer?'OWNER':groupSettings.can_manage?'ADMIN':'MEMBER'}
        </Text>
      </View>
      <Text style={styles.settingsNote}>
        Only group admins can change these rules. Media review requires human approval.
        It does not automatically detect inappropriate content.
        Admins can pin any member's message.
      </Text>
      {(['allow_photos','allow_videos','review_media'] as const).map(key=>
        <Pressable key={key} accessibilityRole="button"
          accessibilityLabel={key==='allow_photos'?'Allow photos':key==='allow_videos'?'Allow videos':'Review media before sharing'}
          disabled={!groupSettings.can_manage||groupBusy}
          onPress={()=>setEditingSettings(current=>current?{...current,[key]:!current[key]}:current)}
          style={[styles.settingRow,!groupSettings.can_manage&&styles.readOnlyRow107]}>
          <Text style={styles.settingText}>{key==='allow_photos'?'Allow photos':
            key==='allow_videos'?'Allow videos':'Review media before everyone sees it'}</Text>
          <Text style={[styles.settingStatus,editingSettings[key]&&styles.settingStatusOn107]}>
            {editingSettings[key]?'ON':'OFF'}
          </Text>
        </Pressable>)}
      {groupSettings.can_manage && <Pressable accessibilityRole="button"
        accessibilityLabel="Save group settings" onPress={()=>void updateGroupSettings()}
        disabled={groupBusy} style={styles.settingsSave}>
        <Text style={styles.settingsSaveText}>Save settings</Text>
      </Pressable>}
      {groupSettings.can_manage && <View style={styles.moderationCard107}>
        <Text style={styles.moderationTitle107}>🛡  Member moderation</Text>
        <Text style={styles.settingsNote}>
          Manage roles from Members → select a person. Only the organizer can appoint admins.
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View removed group members"
          style={styles.removedButton107} onPress={()=>void loadRemoved107()}>
          <Text style={styles.removedButtonText107}>Removed members ›</Text>
        </Pressable>
        {removedOpen107 && <View style={styles.removedList107}>
          {removedLoading107 && <ActivityIndicator size="small"/>}
          {!!removedError107&&<Text style={styles.memberError}>{removedError107}</Text>}
          {!removedLoading107&&!removedError107&&removedMembers107.length===0&&
            <Text style={styles.settingsNote}>No removed members.</Text>}
          {removedMembers107.map(member=><View key={member.user_id}
              style={styles.removedRow107}>
            <Text style={styles.memberName} numberOfLines={1}>{member.display_name}</Text>
            {groupSettings.is_organizer&&<Pressable accessibilityRole="button"
              accessibilityLabel={'Allow '+member.display_name+' to rejoin'}
              disabled={memberActionBusy107}
              onPress={()=>void allowRejoin107(member.user_id)}
              style={styles.removedButton107}>
              <Text style={styles.removedButtonText107}>Allow rejoin</Text>
            </Pressable>}
          </View>)}
        </View>}
      </View>}
    </View>}
    {!membersOpen && pin122.visible && <View style={styles.pinnedBar}>
      <View pointerEvents="none" style={styles.pinnedRail121}/>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Jump to pinned message"
        accessibilityState={{disabled:!pin122.canJump}}
        disabled={!pin122.canJump}
        style={[styles.pinnedJump121,!pin122.canJump&&styles.pinnedDisabled122]}
        onPress={()=>{if(!pinnedMessage)return;
          cancelGroupSearchJump145();
          const index=visibleMessages.findIndex(item=>item.id===pinnedMessage.id);
          if(index>=0)list.current?.scrollToIndex({index,animated:true,viewPosition:0.35});}}>
        <Text style={styles.pinnedIcon121}>📌</Text>
        <View style={styles.pinnedCopy121}>
          <Text style={styles.pinnedLabel121}>Pinned message</Text>
          <Text style={styles.pinnedText} numberOfLines={1}>
            {pin122.preview}
          </Text>
        </View>
      </Pressable>
      {groupSettings?.can_manage && <Pressable accessibilityRole="button"
        accessibilityLabel="Unpin group message" style={styles.pinnedUnpin121}
        onPress={()=>void changePin(null)}>
        <Text style={styles.pinnedClear}>✕</Text>
      </Pressable>}
    </View>}
    {!membersOpen && searchOpen && <View style={styles.searchPanel}>
      <TextInput style={styles.searchInput} value={searchQuery}
        onChangeText={value => { setSearchQuery(value); setSelectedMatchId(null); }}
        maxLength={100} autoCapitalize="none" autoCorrect={false}
        accessibilityLabel="Search chat messages" placeholder="Search recent messages…" />
      <View style={styles.searchControls}>
        <Text style={styles.searchCount} accessibilityLiveRegion="polite">
          {normalizedSearch(searchQuery) ?
            matches.length ? `${activePosition + 1} of ${matches.length} results` : 'No matching messages'
            : 'Search the latest 100 messages'}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous search result"
          disabled={matches.length === 0} onPress={() => navigateSearch(-1)}
          style={[styles.resultButton, !matches.length && styles.resultDisabled]}>
          <Text style={styles.resultButtonText}>↑</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next search result"
          disabled={matches.length === 0} onPress={() => navigateSearch(1)}
          style={[styles.resultButton, !matches.length && styles.resultDisabled]}>
          <Text style={styles.resultButtonText}>↓</Text>
        </Pressable>
      </View>
    </View>}
    {!membersOpen&&!searchOpen&&loadedGroupDays141.length>1&&
      <View style={styles.dayBrowseBar141}>
        <Pressable accessibilityRole="button" accessibilityLabel="Browse loaded group message days"
          accessibilityHint="Choose a date in already loaded group messages, without fetching history"
          accessibilityState={{expanded:dayBrowseOpen141}}
          style={styles.dayBrowseToggle141}
          onPress={()=>{Keyboard.dismiss();setDayBrowseOpen141(open=>!open);}}>
          <Text style={styles.dayBrowseToggleText141}>
            📅 Browse days · {loadedGroupDays141.length} {dayBrowseOpen141?'⌃':'⌄'}
          </Text>
        </Pressable>
        {dayBrowseOpen141&&<View style={styles.dayBrowsePanel141}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            accessibilityLabel="Loaded group message day choices"
            contentContainerStyle={styles.dayBrowseChips141}>
            {groupDayPage141.items.map(day=><Pressable key={day.id}
              accessibilityRole="button" accessibilityLabel={`Jump to group messages on ${day.label}`}
              style={styles.dayBrowseChip141} onPress={()=>jumpToGroupDay141(day.id)}>
              <Text style={styles.dayBrowseChipText141}>{day.label}</Text>
            </Pressable>)}
          </ScrollView>
          <View style={styles.dayBrowsePages141}>
            <Pressable accessibilityRole="button" accessibilityLabel="Earlier loaded group days"
              accessibilityState={{disabled:!groupDayPage141.canOlder}}
              disabled={!groupDayPage141.canOlder}
              onPress={()=>setDayPage141(groupDayPage141.page+1)}
              style={[styles.dayBrowsePageButton141,!groupDayPage141.canOlder&&styles.dayBrowseDisabled141]}>
              <Text style={styles.dayBrowsePageText141}>‹ Older</Text>
            </Pressable>
            <Text style={styles.dayBrowsePageCount141}>
              {groupDayPage141.page+1} / {groupDayPage141.pages}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Newer loaded group days"
              accessibilityState={{disabled:!groupDayPage141.canNewer}}
              disabled={!groupDayPage141.canNewer}
              onPress={()=>setDayPage141(groupDayPage141.page-1)}
              style={[styles.dayBrowsePageButton141,!groupDayPage141.canNewer&&styles.dayBrowseDisabled141]}>
              <Text style={styles.dayBrowsePageText141}>Newer ›</Text>
            </Pressable>
          </View>
        </View>}
      </View>}
    {!membersOpen&&!canReturnReply127&&canReturnComposer265&&<View
      style={styles.replyReturnBar127}>
      <Text style={styles.replyReturnLabel127} numberOfLines={1}>↳ Viewing original</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to group message draft"
        accessibilityHint="Returns to your unsent reply without sending it"
        style={styles.replyReturnButton127} onPress={returnToGroupComposer265}>
        <Text style={styles.replyReturnButtonText127}>↩ Back to writing</Text>
      </Pressable>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Dismiss group composer navigation"
        style={styles.replyReturnDismiss127}
        onPress={()=>setComposerReturn265(null)}>
        <Text style={styles.replyReturnDismissText127}>×</Text>
      </Pressable>
    </View>}
    {!membersOpen&&canReturnReply127&&<View style={styles.replyReturnBar127}>
      <Text style={styles.replyReturnLabel127} numberOfLines={1}>↳ Original message</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to replied group message"
        style={styles.replyReturnButton127} onPress={returnFromReply127}>
        <Text style={styles.replyReturnButtonText127}>↩ Back to reply</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss reply navigation"
        style={styles.replyReturnDismiss127} onPress={()=>setReplyJourney127(null)}>
        <Text style={styles.replyReturnDismissText127}>×</Text>
      </Pressable>
    </View>}
    {!membersOpen && <View style={styles.notice}>
      <Text style={styles.noticeText}>Chat closes {displayEventTime(chat.closes_at)}</Text>
      {!!chat.notice && <Text style={styles.noticeText}>{chat.notice}</Text>}
    </View>}
    {membersOpen ? <ScrollView style={styles.memberScroll}
      contentContainerStyle={styles.memberContent} keyboardShouldPersistTaps="handled">
      {selectedMemberId ? <>
        {membersLoading && <ActivityIndicator size="small" />}
        {!!membersError && <Text style={styles.memberError}>{membersError}</Text>}
        {/* v100: navigate only the already-filtered, verified member list.
            Message-sender profile deep links keep their original Back to chat. */}
        {!membersLoading && !membersError && selectedMember && !profileFromMessage &&
          memberPager100.position>0 && memberPager100.total>1 &&
          <View style={styles.memberPager100}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous verified member"
              disabled={!memberPager100.previousId}
              onPress={()=>{
                if(!membersOpen||membersLoading||membersError||!memberPager100.previousId)return;
                setSelectedMemberId(memberPager100.previousId);
              }}
              style={[styles.memberPagerButton100,
                !memberPager100.previousId&&styles.memberPagerDisabled100]}>
              <Text style={styles.memberPagerButtonText100}>‹ Previous</Text>
            </Pressable>
            <Text style={styles.memberPagerCount100} accessibilityLiveRegion="polite">
              {memberPager100.position} of {memberPager100.total}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Next verified member"
              disabled={!memberPager100.nextId}
              onPress={()=>{
                if(!membersOpen||membersLoading||membersError||!memberPager100.nextId)return;
                setSelectedMemberId(memberPager100.nextId);
              }}
              style={[styles.memberPagerButton100,
                !memberPager100.nextId&&styles.memberPagerDisabled100]}>
              <Text style={styles.memberPagerButtonText100}>Next ›</Text>
            </Pressable>
          </View>}
        {!membersLoading && !membersError && selectedMember ?
          <><MemberProfileCard member={selectedMember} key={`${activityId ?? ''}:${selectedMember.user_id}`}
            isSelf={selectedMember.user_id === userId}
            activityTitle={title} socialProfile={sharedSocial} loadingBio={sharedBioLoading}
            friendship={friendForId === selectedMember.user_id ? friendship : null}
            friendshipLoading={friendshipLoading}
            friendshipBusy={friendshipBusy} friendshipError={friendshipError}
            onFriendAction={onFriendAction ? changeFriendship : undefined}
            onBlockMember={authToken && activityId ? changeBlock : undefined}
             onReportMember={authToken && activityId ? submitMemberReport : undefined}
            onMessageFriend={onOpenDirectMessage
              && friendForId === selectedMember.user_id && friendship?.status === 'friends'
              ? () => {
                  if(!profileCurrent219(profileOwner219.current.revision,selectedMember.user_id))return;
                  onOpenDirectMessage({
                    user_id:selectedMember.user_id,display_name:selectedMember.display_name,
                  });
                } : undefined}
            avatarToken={authToken}
            avatarUri={activityId && authToken && hasAvatar(sharedSocial?.avatar_version)
              ? `${BASE_URL}/api/v1/activities/${encodeURIComponent(activityId)}/members/${encodeURIComponent(selectedMember.user_id)}/avatar?v=${sharedSocial?.avatar_version}`
              : null}
            backLabel={profileFromMessage ? 'Back to chat' : 'Back to members'}
            onBack={backFromMemberProfile} />
          {groupSettings?.can_manage&&selectedMember.user_id!==userId&&
            selectedMember.role!=='Organizer'&&
            <View style={styles.memberModeration107}>
              <Text style={styles.moderationTitle107}>🛡  Group admin tools</Text>
              <Text style={styles.settingsNote}>Role: {groupRoleLabel107(selectedMember.role)}</Text>
              {canAssignGroupAdmin107(!!groupSettings.is_organizer,userId,selectedMember)&&
                <Pressable accessibilityRole="button"
                  accessibilityLabel={selectedMember.role==='Admin'?
                    'Remove admin role':'Make group admin'}
                  disabled={memberActionBusy107}
                  style={styles.memberPromote107}
                  onPress={()=>void changeAdmin107(selectedMember.user_id,
                    selectedMember.role!=='Admin')}>
                  <Text style={styles.memberPromoteText107}>
                    {selectedMember.role==='Admin'?'Remove admin role':'★ Make admin'}
                  </Text>
                </Pressable>}
              {canRemoveGroupMember107(groupSettings.can_manage,!!groupSettings.is_organizer,
                userId,selectedMember)&&<Pressable accessibilityRole="button"
                  accessibilityLabel={'Remove '+selectedMember.display_name+' from activity'}
                  disabled={memberActionBusy107}
                  onPress={()=>confirmRemove107(selectedMember)}
                  style={styles.memberRemove107}>
                  <Text style={styles.memberRemoveText107}>Remove from group</Text>
                </Pressable>}
            </View>}
          </> : null}
        {!membersLoading && !membersError && !selectedMember &&
          <Text style={styles.memberSubtitle}>
            This member profile is unavailable in the current activity directory.
          </Text>}
        {!!membersError && <Pressable accessibilityRole="button"
          accessibilityLabel="Retry member profile" onPress={() => void openMembers(selectedMemberId, profileFromMessage)}
          style={styles.memberRetry}><Text style={styles.memberRetryText}>Retry</Text></Pressable>}
        {!selectedMember && <Pressable accessibilityRole="button"
          accessibilityLabel={profileFromMessage ? 'Back to chat' : 'Back to members'}
          onPress={backFromMemberProfile} style={styles.memberRetry}>
          <Text style={styles.memberRetryText}>{profileFromMessage ? 'Back to chat' : 'Back to members'}</Text>
        </Pressable>}
      </> : <>
      <Text style={styles.memberHeading}>People in this activity</Text>
      <Text style={styles.memberSubtitle}>
        {membersLoading ? 'Loading people…' :
          members.length === 100 ? 'Showing the first 100 people' : `${members.length} people`}
      </Text>
      {!!membersError && <Text style={styles.memberError}>{membersError}</Text>}
      {!membersLoading && !!membersError && <Pressable accessibilityRole="button"
        accessibilityLabel="Retry loading members" onPress={() => void openMembers()}
        style={styles.memberRetry}><Text style={styles.memberRetryText}>Retry</Text></Pressable>}
      {!membersLoading && !membersError && <>
        <View style={styles.peopleSearchRow68}>
          <TextInput accessibilityLabel="Search activity participants"
            placeholder="Find people by name…" placeholderTextColor="#8b9bab"
            autoCapitalize="none" autoCorrect={false}
            maxLength={80} value={memberQuery68} onChangeText={setMemberQuery68}
            style={styles.peopleSearchInput68}/>
          {!!memberQuery68 && <Pressable accessibilityRole="button"
            accessibilityLabel="Clear people search" onPress={()=>setMemberQuery68('')}
            style={styles.peopleClear68}>
            <Text style={styles.peopleClearText68}>Clear</Text>
          </Pressable>}
        </View>
        <View style={styles.peopleFilters68} accessibilityRole="tablist">
          {(['all','Organizer','Admin','Participant'] as PeopleRole68[]).map(role=>
            <Pressable key={role} accessibilityRole="tab"
              accessibilityLabel={role==='all'?'All people':role==='Organizer'?'Organizers':role==='Admin'?'Admins':'Participants'}
              accessibilityState={{selected:memberRole68===role}}
              onPress={()=>setMemberRole68(role)}
              style={[styles.peopleFilter68,memberRole68===role&&styles.peopleFilterActive68]}>
              <Text style={[styles.peopleFilterText68,
                memberRole68===role&&styles.peopleFilterActiveText68]}>
                {role==='all'?'All':role==='Organizer'?'Organizer':role==='Admin'?'Admins':'Participants'}
              </Text>
            </Pressable>)}
        </View>
        <Text style={styles.peopleCount68} accessibilityLiveRegion="polite">
          {filteredMembers68.length} of {members.length} people
        </Text>
      </>}
      {!selectedMemberId && filteredMembers68.map(member => <Pressable key={member.user_id} accessibilityRole="button"
        accessibilityLabel={`View member: ${member.display_name}`}
        onPress={() => { setSelectedMemberId(member.user_id); setProfileFromMessage(false); }}
        style={styles.memberRow}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberInitial}>{memberAvatarInitial(member.display_name)}</Text>
        </View>
        <View style={styles.memberDetails}>
          <Text style={styles.memberName} numberOfLines={1}>
            {member.display_name}{member.user_id === userId ? ' (You)' : ''}
          </Text>
          <Text style={[styles.memberRole,member.role==='Admin'&&styles.memberAdminRole107]}>
            {member.role==='Admin'?'★ Admin':member.role}
          </Text>
        </View>
        <Text style={styles.memberArrow}>›</Text>
      </Pressable>)}
      {!selectedMemberId && !membersLoading && members.length === 0 && !membersError &&
        <Text style={styles.memberSubtitle}>No active members to display.</Text>}
      {!selectedMemberId && !membersLoading && !membersError && members.length > 0 &&
        filteredMembers68.length === 0 &&
        <View style={styles.peopleEmpty68}>
          <Text style={styles.memberSubtitle}>No people match these filters.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Reset people filters"
            onPress={()=>{setMemberQuery68('');setMemberRole68('all');}}
            style={styles.memberRetry}>
            <Text style={styles.memberRetryText}>Show all people</Text>
          </Pressable>
        </View>}
      </>}
    </ScrollView> : <FlatList<ChatViewMessage>
      key={viewportRevision237}
      ref={list}
      style={styles.list}
      contentContainerStyle={styles.listContent}
      data={visibleMessages}
      extraData={heartListExtra248}
      keyExtractor={item => item.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      // A real finger drag supersedes both search and Reply retries.
      onScrollBeginDrag={()=>{
        cancelGroupSearchJump145();
        cancelGroupReplyJump266();
      }}
      onScroll={event => {
        if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;
        const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
        const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 90;
        // Native onScroll fires repeatedly even when the Latest state is unchanged.
        if(shouldUpdateLatestIndicator135(nearBottom.current,atBottom)){
          nearBottom.current = atBottom;
          setShowJumpToLatest(messages.length > 5 && !atBottom);
          if(atBottom)setNewIncoming137(0);
        }
      }}
      // Update the Latest affordance while scrolling, without flooding React.
      scrollEventThrottle={80}
      onContentSizeChange={(_width,height) => {
        if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;
        // Native FlatList may report an unchanged height repeatedly. A stable
        // viewport should not start another animated scroll after each poll.
        if(contentHeightChanged138(lastContentHeight138.current,height)){
          lastContentHeight138.current=height;
          if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });
        }
      }}
      onLayout={() => {
        if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;
        // When the keyboard appears, keep the newest conversation in view.
        if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });
      }}
      onScrollToIndexFailed={info => {
        // Native may deliver this failure AFTER a user drag or Latest tap.
        // Never apply the fallback offset without a matching current ticket.
        const searchRetry=nextGroupSearchRetry145(
          pendingSearchScroll145.current,photoScope124,activeMatchId,
          searchOpen,latestSearchRows145.current);
        if(searchRetry){
          const offset=groupFailedScrollOffset266(
            info.index,info.averageItemLength,searchRetry.index,
            latestSearchRows145.current.length);
          if(offset===null)return;
          list.current?.scrollToOffset({offset,animated:false});
          pendingSearchScroll145.current=searchRetry.pending;
          if(searchRetryTimer145.current)clearTimeout(searchRetryTimer145.current);
          const expected=searchRetry.pending;
          searchRetryTimer145.current=setTimeout(()=>{
            if(pendingSearchScroll145.current!==expected)return;
            const freshIndex=latestSearchRows145.current.findIndex(
              row=>row.id===expected.id&&!row.deleted_at);
            if(freshIndex>=0)
              list.current?.scrollToIndex({index:freshIndex,animated:true,viewPosition:0.45});
          },120);
          return;
        }
        // Reply retries remain independent of search but cannot steal
        // the viewport from a different or cancelled requested index.
        const pending=pendingReplyScroll127.current;
        if(!pending||pending.scope!==photoScope124||pending.retries>=2)return;
        const index=visibleMessages.findIndex(
          item=>item.id===pending.id&&!item.deleted_at);
        const offset=groupFailedScrollOffset266(
          info.index,info.averageItemLength,index,visibleMessages.length);
        if(offset===null)return;
        list.current?.scrollToOffset({offset,animated:false});
        pending.retries++;
        if(replyRetryTimer127.current)clearTimeout(replyRetryTimer127.current);
        replyRetryTimer127.current=setTimeout(()=>{
          if(pendingReplyScroll127.current!==pending||pending.scope!==photoScope124)return;
          const freshIndex=visibleMessages.findIndex(
            item=>item.id===pending.id&&!item.deleted_at);
          if(freshIndex>=0)
            list.current?.scrollToIndex({index:freshIndex,animated:true,viewPosition:0.38});
        },120);
      }}
      ListEmptyComponent={<Text style={styles.empty}>No messages yet. Say hello to your group!</Text>}
      renderItem={({ item, index }) => {
        const mine = !!userId && item.sender_id === userId;
        // Failed Replies retain their source identity. If the verified
        // original disappeared, offer Copy rather than restoring a message
        // that could then be sent as an unintended plain text.
        const failedReplyTarget238=('delivery' in item && item.delivery==='failed' &&
          item.reply_to_id!=null)
          ?groupReplyState200({id:item.reply_to_id},messages).target:null;
        const failedReplyReady238=item.reply_to_id==null||!!failedReplyTarget238;
        const recoverDraft243=groupRecoverableDraft243(
          draftReady250&&!draftError250?draft:'Secure draft not loaded',
          hiddenSubmittedDraft243,item.content,
          item.draftIntentEpoch244===hiddenDraftIntentEpoch244.current);
        // v272: an unsent recovery must never replace or hide an active Edit.
        // Missing Reply originals, stale sessions and closed groups use Copy.
        const failedAction272=failedGroupAction201(recoverDraft243,failedReplyReady238)==='restore'&&
          canRestoreFailedDraft272({
            draft:recoverDraft243,draftReady:draftReady250,draftError:!!draftError250,
            editing:!!editingMessage,sending:busy,foreground:isForeground,
            writable,scopeCurrent:
              currentGroupSend202(replyRevision217,sendOwner202.current)&&
              currentGroupSend202(replyMutationRevision217,mutationOwner207.current),
            sourceAvailable:failedReplyReady238,replyComposerFree:!replyTo,
          })?'restore':'copy';
        const canOpenVideo186=isValidGroupMedia(item.media)&&
          item.media.kind==='video'&&item.media.status==='visible'&&
          !item.deleted_at&&!!activityId&&!!authToken;
        const bubblePosition134=bubblePositions134[index];
        const showFooter198=showGroupBubbleFooter198(bubblePosition134,item);
        const canReactRow206=groupReactionEnabled206(chat.status,isForeground,
          authenticatedReact206,reactionLocked218,messagesById.get(item.id));
        const quickHeartReady240=!quickHeartAcknowledged240(
          quickHeartReceipts240.current,reactionOwner218.current.revision,item.id);
        const showHeartSync247=showAcknowledgedHeartSync247(
          heartReceiptView247,reactionOwner218.current.revision,item,
          isForeground&&chat.status==='ACTIVE')&&
          heartAwaitingFreshHistory248(heartReadMarks248.current,
            reactionOwner218.current.revision,item.id,historyReadSeq248);
        const photoAlbum188=photoAlbums188[index];
        const albumJoinedBefore188=photoAlbum188?.placement==='middle'||
          photoAlbum188?.placement==='last';
        const rowChrome136=groupChrome136[index];
        const replyPlan127=rowChrome136?.replyPlan??null;
        const day=rowChrome136?.day??'';
        const previous=rowChrome136?.previousDay??'';
        return <View style={[
          bubblePosition134?.joinedBefore&&styles.messageFollowing134,
          albumJoinedBefore188&&styles.photoAlbumRow188,
        ]}>
          {day !== previous && <Text style={styles.dayHeader}>{day}</Text>}
          {!mine && !bubblePosition134?.joinedBefore && !albumJoinedBefore188 && (onLoadMembers
            ? <Pressable accessibilityRole="button"
                accessibilityLabel={`View member profile: ${getSenderName(item)}`}
                onPress={() => { closeSearch(); void openMembers(item.sender_id, true); }}
                style={styles.senderLink}>
                <View style={styles.senderMiniAvatar195} accessibilityElementsHidden>
                  <Text style={styles.senderMiniInitial195}>{chatAvatarInitials121(getSenderName(item))}</Text>
                </View>
                <Text style={styles.senderLinkText}>{getSenderName(item)}  ›</Text>
              </Pressable>
            : <Text style={styles.senderLabel}>{getSenderName(item)}</Text>)}
          <Pressable accessibilityRole="button"
            accessibilityLabel={photoIds124.includes(item.id)&&activityId&&authToken
              ? 'Open shared group photo fullscreen'
              : canOpenVideo186?'Open shared group video'
              : mine
              ? 'Your group message. Hold for actions, swipe right to reply'
              : `Message from ${getSenderName(item)}. Hold for actions, swipe right to reply`}
            onPress={event=>{
              if(swipeHandled.current||longPressHandled.current){
                swipeHandled.current=false;longPressHandled.current=false;
                tapInterrupted239.current=false;
                lastGroupTextTap199.current=null;return;
              }
              if(tapInterrupted239.current){
                tapInterrupted239.current=false;
                lastGroupTextTap199.current=null;return;
              }
              // Single tap on authorized media opens the viewer. Only real
              // text messages can accept a two-tap heart (never auto-edit).
              if(photoIds124.includes(item.id)&&activityId&&authToken){
                lastGroupTextTap199.current=null;openPhoto124(item.id);return;
              }
              if(canOpenVideo186){
                lastGroupTextTap199.current=null;void openGroupVideo(item.id);return;
              }
              const mayHeart199=writable&&!!onReact&&!reactionLocked218&&
                quickHeartReady240&&quickHeartAllowed128(item)&&canReactRow206&&
                groupQuickHeartAllowed203(item,isSafeGifUrl(item.content));
              const tap199=groupDoubleTap199(lastGroupTextTap199.current,
                item.id,photoScope124,Date.now(),
                event.nativeEvent.pageX,event.nativeEvent.pageY,mayHeart199);
              lastGroupTextTap199.current=tap199.next;
              if(tap199.heart)void reactToMessage(item.id,'❤️',true);
            }}
            accessibilityHint={`Message time: ${displayMessageTime(item.sent_at)}`}
            onLongPress={event => {
              interruptTextTap239();
              longPressHandled.current=true;
              if(!item.id.startsWith('local-')){
                if(!isForeground||
                   !currentGroupSend202(menuRevision218,mutationOwner207.current))return;
                Keyboard.dismiss();
                // New actions must not inherit a stale modal focus ticket.
                menuFocus269.current=null;
                setMessageAnchor180({x:event.nativeEvent.pageX,y:event.nativeEvent.pageY});
                setMessageScope180(photoScope124);
                setMenuTicket285({
                  scope:mutationScope207,revision:menuRevision218,messageId:item.id,
                });
                setActionMessage(item);
              }
            }}
            onTouchStart={event => {
              swipeHandled.current=false;
              longPressHandled.current=false;
              tapInterrupted239.current=false;
              multiTouch239.current=event.nativeEvent.touches?.length!==1;
              if(multiTouch239.current)interruptTextTap239();
              touchStart.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
            }}
            onTouchMove={event => {
              const origin=touchStart.current;
              const touches=event.nativeEvent.touches;
              if(!origin||!touches||touches.length!==1){
                multiTouch239.current=true;
                interruptTextTap239();
                return;
              }
              const finger=touches[0];
              if(!finger||groupTapInterrupted239(finger.pageX-origin.x,finger.pageY-origin.y))
                interruptTextTap239();
            }}
            onTouchCancel={()=>{
              touchStart.current=null;
              multiTouch239.current=true;
              interruptTextTap239();
            }}
            onTouchEnd={event => {
              const origin = touchStart.current;
              touchStart.current = null;
              if (!origin || longPressHandled.current || multiTouch239.current ||
                  item.id.startsWith('local-')){
                interruptTextTap239();
                return;
              }
              const last = event.nativeEvent.changedTouches?.[0];
              if (!last){
                interruptTextTap239();
                return;
              }
              const dx = last.pageX - origin.x;
              const dy = last.pageY - origin.y;
              if(groupTapInterrupted239(dx,dy))interruptTextTap239();
              const gesture=messageSwipe128(dx,dy,
                writable&&!item.deleted_at,
                writable&&!!onReact&&!reactionLocked218&&quickHeartReady240&&
                quickHeartAllowed128(item)&&canReactRow206&&
                groupQuickHeartAllowed203(item,isSafeGifUrl(item.content)));
              if(gesture==='reply'){
                // v271: an incidental swipe must never change Reply while
                // a separate message is being edited. Finish/Cancel Edit first.
                if(editingMessage)return;
                lastGroupTextTap199.current=null;
                swipeHandled.current=true;
                setReplyTo(item); setActionMessage(null);
                replyComposerRef183.current?.focus();
              }else if(gesture==='heart'){
                lastGroupTextTap199.current=null;
                swipeHandled.current=true;setActionMessage(null);
                void reactToMessage(item.id,'❤️',true);
              }
            }}
            style={[styles.bubble, mine ? styles.ownBubble : styles.otherBubble,
              isValidGroupMedia(item.media)&&item.media.status==='visible'&&
                !item.deleted_at&&!item.reply_to_id&&styles.mediaBubble186,
              bubblePosition134?.joinedBefore&&(mine?styles.ownTopJoined134:styles.otherTopJoined134),
              bubblePosition134?.joinedAfter&&(mine?styles.ownTailHidden134:styles.otherTailHidden134),
              photoAlbum188?.placement==='first'&&styles.photoAlbumFirst188,
              photoAlbum188?.placement==='middle'&&styles.photoAlbumMiddle188,
              photoAlbum188?.placement==='last'&&styles.photoAlbumLast188,
              searchOpen && activeMatchId === item.id && styles.activeMatchBubble,
              replyHighlightId127===item.id&&styles.replyTargetHighlight127]}>
            {!!item.reply_to_id && <Pressable accessibilityRole="button"
              accessibilityLabel={replyPlan127?'Jump to replied group message':'Original group message unavailable'}
              accessibilityState={{disabled:!replyPlan127}}
              disabled={!replyPlan127}
              onPress={event=>{event.stopPropagation();jumpToReply127(item.id);}}
              style={[styles.replyQuote,mine&&styles.ownReplyQuote]}>
              {messagesById.get(item.reply_to_id)?.deleted_at
                ? <Text style={[styles.replyQuoteBody,mine&&styles.ownText]}>
                    Original message deleted
                  </Text>
                : messagesById.get(item.reply_to_id) ? <>
                <Text style={[styles.replyQuoteName, mine && styles.ownText]} numberOfLines={1}>
                  {getSenderName(messagesById.get(item.reply_to_id)!)}
                </Text>
                <Text style={[styles.replyQuoteBody, mine && styles.ownText]} numberOfLines={2}>
                  {messagesById.get(item.reply_to_id)!.content}
                </Text>
              </> : <Text style={[styles.replyQuoteBody, mine && styles.ownText]}>Original message unavailable</Text>}
            </Pressable>}
            {isValidGroupMedia(item.media)
              ? <GroupMediaBubble186 messageId={item.id}
                  media={item.media} deletedAt={item.deleted_at}
                  activityId={activityId} authToken={authToken}
                  baseUrl={BASE_URL}
                  canOpenPhoto={photoIds124.includes(item.id)}
                  album={photoAlbum188}/>
              : isSafeGifUrl(item.content) ?
              <Image source={{ uri: item.content.trim() }} style={styles.gifImage}
                accessibilityLabel="Shared animated GIF" resizeMode="contain" /> :
              <Text style={[styles.body, mine && styles.ownText]}>
                {searchOpen && normalizedSearch(searchQuery)
                  ? highlightSegments(item.content, searchQuery).map((part, partIndex) =>
                    <Text key={partIndex} style={part.match ? styles.searchHighlight : undefined}>{part.text}</Text>)
                  : item.content}
              </Text>}
            {showFooter198 && <View style={styles.bubbleFooter}>
              <Text style={[styles.time, mine && styles.ownTime]}>{displayMessageTime(item.sent_at)}</Text>
              {!!item.edited_at&&!item.deleted_at&&<Text style={[styles.time,mine&&styles.ownTime]}>edited</Text>}
              {!!item.deleted_at&&<Text style={[styles.time,mine&&styles.ownTime]}>deleted</Text>}
               {'delivery' in item && <Text style={[styles.time, mine && styles.ownTime]}>
                {item.delivery === 'sending' ? 'Sending…' :
                  item.delivery === 'sent' ? '✓' : 'Not confirmed'}
              </Text>}
            </View>}
          </Pressable>
          {'delivery' in item && item.delivery === 'failed' && <Pressable
            accessibilityRole="button" accessibilityLabel={failedAction272==='copy'
              ?'Copy unsent message':'Restore unsent message'}
            accessibilityHint={failedAction272==='copy'
              ?(!failedReplyReady238
                ?'The original reply is unavailable. Copy the text without changing your draft'
                :replyTo
                  ?'Cancel your current Reply before restoring an unsent message. Copy keeps it safe.'
                  :'Copies the failed message without changing what you are typing')
              :'Returns the failed message and original Reply target to the composer without sending'}
            style={styles.failedMessageAction}
            onPress={() => {
              // v274: even Copy must not leak stale failed text after a group
              // switch, logout, unmount or outbox reconciliation.
              if(!isForeground||
                 !currentGroupSend202(replyRevision217,sendOwner202.current)||
                 !currentGroupSend202(replyMutationRevision217,mutationOwner207.current)||
                 !canActOnFailedRow274({
                   scope:photoScope124,id:item.id,content:item.content,
                 },sendOwner202.current.scope,photoScope124,scopedOutbox202))return;
              // Never send automatically: an ambiguous POST may already exist.
              // Never overwrite an unrelated newer message in the composer.
              const currentTarget238=item.reply_to_id==null?null:
                groupReplyState200({id:item.reply_to_id},messages).target;
              const currentReplyReady238=item.reply_to_id==null||!!currentTarget238;
              const currentRecoverDraft243=groupRecoverableDraft243(
                draftReady250&&!draftError250
                  ?latestGroupDraft243.current:'Secure draft not loaded',
                hiddenSubmittedDraft243,item.content,
                item.draftIntentEpoch244===hiddenDraftIntentEpoch244.current);
              const validRecovery272=failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'&&
                canRestoreFailedDraft272({
                  draft:currentRecoverDraft243,draftReady:draftReady250,
                  draftError:!!draftError250,editing:!!editingMessage,
                  sending:busy,foreground:isForeground,writable,
                  scopeCurrent:
                    currentGroupSend202(replyRevision217,sendOwner202.current)&&
                    currentGroupSend202(replyMutationRevision217,mutationOwner207.current),
                  sourceAvailable:currentReplyReady238,replyComposerFree:!replyTo,
                });
              if(validRecovery272) {
                draftIntentEpoch244.current+=1;
                hiddenDraftIntentEpoch244.current=null;
                setHiddenSubmittedDraft243(null);
                latestGroupDraft243.current=item.content;
                submitGuard.current=null;
                onDraftChange(item.content);
                setReplyTo(currentTarget238);
                setOutbox(previous => previous.filter(message => message.id !== item.id));
                replyComposerRef183.current?.focus();
              } else {
                void Clipboard.setStringAsync(item.content,{android:{isSensitive:true}})
                  .then(()=>Alert.alert('Unsent text copied',
                    'Your current draft is unchanged. Check the chat before sending again.'))
                  .catch(()=>Alert.alert('Copy unsent message','Could not copy the failed message.'));
              }
            }}>
            <Text style={styles.failedMessageText}>
              {item.deliveryError} {failedAction272==='copy'
                ?'Copy unsent text':'Restore unsent draft'}
            </Text>
          </Pressable>}
          {reactionBusyId128===item.id && <Text accessibilityLiveRegion="polite"
            style={[styles.reactionStatus203,mine&&styles.reactionStatusOwn203]}>
            Updating reaction…
          </Text>}
          {reactionError203?.id===item.id&&
            reactionError203.revision===reactionOwner218.current.revision &&
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss reaction error"
              onPress={()=>setReactionError203(null)}
              style={[styles.reactionFailure203,mine&&styles.reactionStatusOwn203]}>
              <Text style={styles.reactionFailureText203}>
                Reaction not saved · Dismiss
              </Text>
            </Pressable>}
          {showHeartSync247&&reactionBusyId128!==item.id&&
            <Text accessibilityLiveRegion="polite"
              accessibilityLabel="Heart added. Synchronizing reactions"
              style={[styles.heartSync247,mine&&styles.reactionStatusOwn203]}>
              ❤️ Added · syncing
            </Text>}
          {!!item.reactions?.length && <View style={[styles.reactionBadges, mine && styles.reactionBadgesMine]}>
            {item.reactions.map(reaction => <Pressable key={reaction.emoji}
              accessibilityRole="button"
              accessibilityLabel={`${reaction.emoji} reaction, ${reaction.count}. ${reaction.mine?'Tap to remove your reaction':'Tap to react'}`}
              accessibilityState={{selected:reaction.mine,disabled:!canReactRow206}}
              accessibilityHint={!writable?'Reactions unavailable in a closed group':undefined}
              onPress={() => void reactToMessage(item.id, reaction.emoji)}
              disabled={!canReactRow206}
              style={[styles.reactionBadge, reaction.mine && styles.ownReactionBadge,
                !canReactRow206&&styles.reactionInactive206]}>
              <Text style={styles.reactionBadgeText}>{reaction.emoji} {reaction.count}</Text>
            </Pressable>)}
          </View>}
        </View>;
      }}
    />}
    <MessageActionPopover180 visible={!!actionMessage&&!membersOpen&&messageScope180===photoScope124}
      anchor={messageAnchor180}
      accessibilityLabel="Group message context menu"
      onClose={()=>{
        if(!isForeground||!currentGroupSend202(menuRevision218,mutationOwner207.current))return;
        setActionMessage(null);setMessageAnchor180(null);
      }}
      onDismiss={()=>{
        const pending=menuFocus269.current;
        menuFocus269.current=null;
        if(!isForeground||
           !currentGroupSend202(menuRevision218,mutationOwner207.current))return;
        const target=chatMenuFocusTarget269(pending,photoScope124,
          menuRevision218,isForeground,editingMessage?.id,replyTo?.id,
          chat.status==='ACTIVE');
        if(target==='edit')editComposerRef181.current?.focus();
        else if(target==='reply')replyComposerRef183.current?.focus();
      }}>
      {!!actionMessage&&messageScope180===photoScope124&&<>
        <Text style={styles.actionMenuPreview129} numberOfLines={2}>
          {pinnedMessagePreview121(actionMessage)}
        </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              accessibilityLabel="Group message reaction choices"
              accessibilityHint="Swipe horizontally to see all six reactions"
              style={styles.reactionStrip140} contentContainerStyle={styles.reactionChoices}>
              {REACTION_EMOJIS.map(emoji => {
                const option139=reactionChoice139(actionMessage.reactions,emoji,'group');
                return <Pressable key={emoji}
                  onPress={() => void reactToMessage(actionMessage.id, emoji)}
                  disabled={!canReactMenu206}
                  accessibilityRole="button" accessibilityLabel={option139.label}
                  accessibilityState={{selected:option139.selected,
                    disabled:!canReactMenu206}}
                  accessibilityHint={!writable?'Reactions unavailable in a closed group':undefined}
                  style={[styles.reactionChoice,
                    option139.selected&&styles.selectedReaction129,
                    option139.selected&&styles.reactionPicked139,
                    !canReactMenu206&&styles.reactionInactive206]}>
                  <Text style={styles.reactionChoiceText}>{emoji}</Text>
                  {option139.count>0&&<Text style={styles.reactionMeta139}>
                    {option139.selected?'✓ ':''}{option139.count>99?'99+':option139.count}
                  </Text>}
                </Pressable>;
              })}
            </ScrollView>
            {reactionError203?.id===actionMessage.id&&
              reactionError203.revision===reactionOwner218.current.revision &&
              <Text accessibilityLiveRegion="polite" style={styles.reactionMenuError203}>
                Reaction not saved. Tap a reaction to try again.
              </Text>}
            <View style={styles.actionQuickGrid129}>
              {writable&&!editingMessage&&!actionMessage.deleted_at&&<Pressable
                onPress={()=>{
                  if(editingMessage)return;
                  const original286=resolveGroupMenuAction285(actionMessage);
                  if(!original286||mutationStatus216.current!=='ACTIVE'||
                     !currentGroupSend202(menuRevision218,mutationOwner207.current)||
                     messageScope180!==photoScope124)return;
                  menuFocus269.current={
                    kind:'reply',scope:photoScope124,revision:menuRevision218,
                    messageId:original286.id,
                  };
                  setReplyTo(original286);setActionMessage(null);
                }}
                accessibilityRole="button" accessibilityLabel="Reply to selected message"
                style={[styles.actionReply,styles.actionQuick129]}>
                <Text style={styles.actionReplyText}>↩ Reply</Text>
              </Pressable>}
              {copyableMessage(actionMessage)&&<Pressable accessibilityRole="button"
                accessibilityLabel="Copy group message"
                onPress={()=>void copyGroupMessage(actionMessage)}
                style={[styles.actionReply,styles.actionQuick129]}>
                <Text style={styles.actionReplyText}>⧉ Copy</Text>
              </Pressable>}
              {forwardableMessage(actionMessage)&&onForwardText&&<Pressable accessibilityRole="button"
                accessibilityLabel="Forward group message"
                onPress={()=>forwardGroupMessage285(actionMessage)}
                style={[styles.actionReply,styles.actionQuick129]}>
                <Text style={styles.actionReplyText}>↗ Forward</Text>
              </Pressable>}
              {canEditOwnText(actionMessage)&&onEditMessage&&<Pressable accessibilityRole="button"
                accessibilityLabel="Edit own group message"
                onPress={()=>beginGroupEdit(actionMessage)}
                style={[styles.actionReply,styles.actionQuick129]}>
                <Text style={styles.actionReplyText}>✎ Edit</Text>
              </Pressable>}
            </View>
            {(copyableMessage(actionMessage)&&!!activityId&&!!authToken||
              canDeleteOwnText(actionMessage)&&!!onDeleteMessage||
              !!groupSettings?.can_manage&&!actionMessage.deleted_at&&!actionMessage.id.startsWith('local-')||
              isValidGroupMedia(actionMessage.media)&&
                (actionMessage.media.status==='pending'&&!!groupSettings?.can_manage||
                 actionMessage.media.status!=='removed'&&(actionMessage.sender_id===userId||!!groupSettings?.can_manage)))&&
              <View style={styles.actionExtraGrid129}>
              {copyableMessage(actionMessage)&&activityId&&authToken&&<Pressable accessibilityRole="button"
                accessibilityLabel="Save group message" disabled={savingMessageId===actionMessage.id}
                onPress={()=>void saveGroupText(actionMessage)} style={[styles.actionReply,styles.actionExtra129]}>
                <Text style={styles.actionReplyText}>
                  {savingMessageId===actionMessage.id?'Saving…':'☆ Save message'}
                </Text>
              </Pressable>}
              {groupSettings?.can_manage&&!actionMessage.deleted_at&&!actionMessage.id.startsWith('local-')&&
                <Pressable accessibilityRole="button"
                  accessibilityLabel={groupSettings.pinned_message_id===actionMessage.id?'Unpin message':'Pin message'}
                  onPress={()=>void changePin(groupSettings.pinned_message_id===actionMessage.id?null:actionMessage.id)}
                  style={[styles.actionReply,styles.actionExtra129]}>
                  <Text style={styles.actionReplyText}>
                    {groupSettings.pinned_message_id===actionMessage.id?'Unpin':'📌 Pin message'}
                  </Text>
                </Pressable>}
              {isValidGroupMedia(actionMessage.media)&&actionMessage.media.status==='pending'&&groupSettings?.can_manage&&
                <Pressable accessibilityRole="button" accessibilityLabel="Approve group media"
                  onPress={()=>void moderateMedia(actionMessage.id,'approve')}
                  style={[styles.actionReply,styles.actionExtra129]}>
                  <Text style={styles.actionReplyText}>✓ Approve media</Text>
                </Pressable>}
              {isValidGroupMedia(actionMessage.media)&&actionMessage.media.status!=='removed'&&
                (actionMessage.sender_id===userId||groupSettings?.can_manage)&&
                <Pressable accessibilityRole="button" accessibilityLabel="Remove group media"
                  onPress={()=>confirmRemoveMedia208(actionMessage.id)} style={[styles.actionReply,styles.actionExtra129]}>
                  <Text style={styles.actionDanger129}>Remove media</Text>
                </Pressable>}
              {canDeleteOwnText(actionMessage)&&onDeleteMessage&&<Pressable accessibilityRole="button"
                accessibilityLabel="Delete own group message"
                onPress={()=>confirmGroupDelete(actionMessage)}
                style={[styles.actionReply,styles.actionExtra129]}>
                <Text style={styles.actionDanger129}>Delete for everyone</Text>
              </Pressable>}
            </View>}
      </>}
    </MessageActionPopover180>
    {!membersOpen && (showJumpToLatest||newIncoming137>0) && <Pressable accessibilityRole="button"
      accessibilityLabel="Jump to latest message"
      accessibilityHint={newIncoming137>0
        ?`${newIncomingLabel137(newIncoming137)} new incoming messages`
        :'Scroll to the newest group message'}
      onPress={jumpToLatest} style={styles.jumpButton}>
      <Text style={styles.jumpText} accessibilityLiveRegion="polite">
        Latest messages ↓{newIncoming137>0?` · ${newIncomingLabel137(newIncoming137)} new`:''}
      </Text>
    </Pressable>}
    {!membersOpen && (writable
      ? <View style={styles.composerWrapper}>
          {!!editingMessage && <View style={styles.composerReply}>
            <View style={styles.composerReplyText}>
              <Text style={styles.composerReplyName}>✎ Edit message</Text>
              <Text style={styles.composerReplyBody} numberOfLines={1}>{editingMessage.content}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel group message edit"
              style={styles.cancelReply}
              onPress={()=>{
                if(!isForeground||
                   !currentGroupSend202(replyRevision217,sendOwner202.current)||
                   !currentGroupSend202(replyMutationRevision217,mutationOwner207.current))return;
                editIntentRevision270.current+=1;
                cancelEditFocus268.current={
                  scope:photoScope124,revision:replyRevision217,
                  wasFocused:editComposerRef181.current?.isFocused()===true,
                };
                setEditingMessage(null);setEditingText('');
              }}>
              <Text style={styles.cancelReplyText}>✕</Text>
            </Pressable>
          </View>}
          {!editingMessage && !!replyTo && <View style={[styles.composerReply,
            replyUnavailable200&&styles.replyUnavailable200]}>
            <Pressable accessibilityRole="button"
              accessibilityLabel={composerOriginal264
                ?'Jump to original group reply message':'Original group reply message unavailable'}
              accessibilityHint="Shows the current loaded original without sending or clearing your reply"
              accessibilityState={{disabled:!composerOriginal264}}
              disabled={!composerOriginal264}
              onPress={jumpToComposerOriginal264}
              style={[styles.composerReplyText,styles.composerReplyTap264,
                !composerOriginal264&&styles.composerReplyDisabled264]}>
              <Text style={styles.composerReplyName} numberOfLines={1}>
                {replyUnavailable200?'Reply unavailable':
                  `Reply to ${getSenderName(replyState200.target??replyTo)}`}
                {composerOriginal264?' · View original ›':''}
              </Text>
              <Text style={styles.composerReplyBody} numberOfLines={2}>
                {replyUnavailable200
                  ?'Original message is no longer available. Cancel this reply to send.'
                  :replyState200.target?.content??replyTo.content}
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel reply"
              style={styles.cancelReply} onPress={() => setReplyTo(null)}>
              <Text style={styles.cancelReplyText}>✕</Text>
            </Pressable>
          </View>}
          {!editingMessage && mediaPanel === 'stickers' && <View style={styles.stickerPanel}>
            <View style={styles.mediaPanelHeader122}>
              <Text style={styles.panelHeading}>Stickers</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close stickers"
                style={styles.mediaClose122}
                onPress={()=>setMediaPanel(null)}>
                <Text style={styles.mediaCloseText122}>✕</Text>
              </Pressable>
            </View>
            <View style={styles.stickerGrid}>{STICKER_PACK.map(sticker => <Pressable key={sticker}
              onPress={() => void sendMedia(sticker)} disabled={mediaBusy || busy}
              accessibilityRole="button" accessibilityLabel={`Send sticker ${sticker}`}
              style={styles.stickerOption}><Text style={styles.stickerIcon}>{sticker}</Text></Pressable>)}</View>
          </View>}
          {!editingMessage && mediaPanel === 'gif' && <View style={styles.gifPanel}>
            <View style={styles.mediaPanelHeader122}>
              <Text style={styles.panelHeading}>Share a direct GIF link (GIPHY or Tenor)</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close GIF panel"
                style={styles.mediaClose122}
                onPress={()=>setMediaPanel(null)}>
                <Text style={styles.mediaCloseText122}>✕</Text>
              </Pressable>
            </View>
            <View style={styles.gifInputRow}>
              <TextInput value={gifUrl} onChangeText={setGifUrl}
                placeholder="https://media.tenor.com/...gif" autoCapitalize="none"
                autoCorrect={false} keyboardType="url" style={styles.gifInput}
                accessibilityLabel="GIF URL" />
              <Pressable accessibilityRole="button" accessibilityLabel="Send GIF"
                disabled={!isSafeGifUrl(gifUrl) || mediaBusy || busy}
                onPress={() => void sendMedia(gifUrl.trim())} style={styles.gifSend}>
                <Text style={styles.gifSendText}>Send</Text>
              </Pressable>
            </View>
            {!!gifUrl && !isSafeGifUrl(gifUrl) &&
              <Text style={styles.mediaHint}>Use a direct HTTPS .gif URL from GIPHY or Tenor.</Text>}
          </View>}
          {!editingMessage && mediaToolsOpen121 && attachments122.available &&
            <View style={styles.mediaTray121}>
              <View style={styles.mediaPanelHeader122}>
                <Text style={styles.mediaTrayTitle121}>Share in this group</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close attachment menu"
                  style={styles.mediaClose122}
                  onPress={()=>setMediaToolsOpen121(false)}>
                  <Text style={styles.mediaCloseText122}>✕</Text>
                </Pressable>
              </View>
          {attachments122.stickers && <Pressable onPress={() => {
            setMediaPanel('stickers');setMediaToolsOpen121(false);
          }}
            accessibilityRole="button" accessibilityLabel="Choose stickers" style={styles.mediaToggle}>
            <Text style={styles.mediaToggleText}>☺</Text>
            <Text style={styles.mediaActionName121}>Stickers</Text>
          </Pressable>}
          {attachments122.gif && <Pressable onPress={() => {
            setMediaPanel('gif');setMediaToolsOpen121(false);
          }}
            accessibilityRole="button" accessibilityLabel="Share GIF" style={styles.mediaToggle}>
            <Text style={styles.gifToggleText}>GIF</Text>
            <Text style={styles.mediaActionName121}>GIFs</Text>
          </Pressable>}
          {attachments122.gallery && <Pressable accessibilityRole="button" accessibilityLabel="Attach photo or video"
            onPress={()=>void chooseGroupUpload()} disabled={uploadBusy||busy}
            style={styles.mediaToggle}>
              <Text style={styles.mediaToggleText}>{uploadBusy?'…':'＋'}</Text>
              <Text style={styles.mediaActionName121}>Photo / video</Text>
          </Pressable>}
          {MEDIA_UPLOADS_PAUSED && !!onUploadMedia && <Text style={styles.mediaPaused122}>
            Photo/video sending is paused by default on iPhone. Beta testing is optional.
          </Text>}
          {MEDIA_UPLOADS_PAUSED && !!onUploadMedia && <Pressable
            accessibilityRole="button" accessibilityLabel="Try gallery upload beta"
            disabled={uploadBusy||busy||!groupSettings}
            accessibilityState={{disabled:uploadBusy||busy||!groupSettings}}
            style={[styles.galleryPilot123,(uploadBusy||busy||!groupSettings)&&styles.galleryPilotDisabled123]}
            onPress={confirmGalleryPilot123}>
            <Text style={styles.galleryPilotText123}>
              {uploadBusy?'Opening gallery or sending…':'Try gallery upload · beta'}
            </Text>
          </Pressable>}
            </View>}
          {!!galleryNotice182 && <View style={styles.galleryNotice182}>
            <Text accessibilityLiveRegion="polite" style={styles.galleryNoticeText182}>
              {galleryNotice182}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss gallery notice"
              onPress={()=>setGalleryNotice182('')} style={styles.galleryNoticeClose182}>
              <Text style={styles.galleryNoticeCloseText182}>×</Text>
            </Pressable>
          </View>}
          {!editingMessage&&!draftReady250&&<View style={styles.draftStatus250}>
            <Text accessibilityLiveRegion="polite" style={styles.draftStatusText250}>
              {draftError250?'Saved draft unavailable. Nothing has been overwritten.':'Loading saved draft…'}
            </Text>
            {draftError250&&<Pressable accessibilityRole="button"
              accessibilityLabel="Retry loading saved group draft"
              style={styles.draftRetry250} onPress={onRetryDraft250}>
              <Text style={styles.draftRetryText250}>Retry</Text>
            </Pressable>}
          </View>}
          <View style={styles.composer}>
            {!editingMessage && attachments122.available && <Pressable accessibilityRole="button"
              accessibilityLabel={mediaToolsOpen121 ? 'Hide chat attachments' : 'Show chat attachments'}
              accessibilityState={{expanded:mediaToolsOpen121}}
              onPress={()=>{Keyboard.dismiss();setMediaToolsOpen121(open=>!open);setMediaPanel(null);}}
              style={styles.mediaToggle121}>
              <Text style={styles.mediaToggleLabel121}>{mediaToolsOpen121?'×':'＋'}</Text>
            </Pressable>}
          {editingMessage
            ? <TextInput ref={editComposerRef181}
                style={[styles.messageInput,inputFocused135&&styles.inputFocused135]}
                value={editingText} onChangeText={setEditingText}
                onFocus={()=>handleGroupComposerFocus280(false)}
                onBlur={()=>setInputFocused135(false)}
                editable={!editBusy} multiline autoFocus
                maxLength={CHAT_TEXT_LIMIT130}
                placeholder="Edit message" placeholderTextColor="#8E909C"
                accessibilityLabel="Edit group message text" textAlignVertical="center"
              />
            : <TextInput ref={replyComposerRef183}
            style={[styles.messageInput,inputFocused135&&styles.inputFocused135]}
            value={composerValue243}
            editable={draftReady250&&!draftError250}
            onChangeText={changeGroupDraft243}
            onFocus={()=>handleGroupComposerFocus280(true)}
            onBlur={()=>setInputFocused135(false)}
            multiline
            returnKeyType="default"
            submitBehavior="newline"
            maxLength={CHAT_TEXT_LIMIT130}
            placeholder={draftError250?'Saved draft unavailable':!draftReady250?'Loading saved draft…':'Message'}
            placeholderTextColor="#8E909C"
            accessibilityLabel="Message your group"
            textAlignVertical="center"
          />}
          {editingMessage
            ? <Pressable accessibilityRole="button" accessibilityLabel="Save group message edit"
                disabled={editBusy||!editingText.trim()||editingText.trim().length>CHAT_TEXT_LIMIT130}
                onPress={()=>void saveGroupEdit()}
                style={[styles.send,(editBusy||!editingText.trim()||
                  editingText.trim().length>CHAT_TEXT_LIMIT130)&&styles.sendDisabled]}>
                <Text style={styles.sendText}>{editBusy?'…':'✓'}</Text>
              </Pressable>
            : <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}
            accessibilityState={{disabled:!draftReady250 || draftError250 || busy || !composerValue243.trim() ||
              composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}}
            onPress={sendSelectedReply}
            style={[styles.send, (!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 ||
              replyUnavailable200) && styles.sendDisabled]}
          >
            <Text style={styles.sendText}>{busy ? '…' : '➤'}</Text>
          </Pressable>}
          </View>
          {!!composerLimitHint130(editingMessage?editingText:composerValue243)&&<Text accessibilityLiveRegion="polite"
            style={styles.composerLimitHint130}>
            {composerLimitHint130(editingMessage?editingText:composerValue243)}
          </Text>}
        </View>
      : <View style={styles.closed}>
          <Text accessibilityLiveRegion="polite" style={styles.closedText}>
            {composerRecovery242.text}
          </Text>
          {composerRecovery242.retryable&&!!onRetryChat&&isForeground&&
            <Pressable accessibilityRole="button"
              accessibilityLabel="Retry group chat connection"
              accessibilityHint="Recheck access and refresh group history; sending stays paused until verified"
              onPress={onRetryChat} style={styles.chatRetry242}>
              <Text style={styles.chatRetryText242}>Retry connection</Text>
            </Pressable>}
        </View>)}
    <Modal visible={stagedGalleryVisible182} transparent animationType="slide"
      presentationStyle="overFullScreen"
      onRequestClose={cancelStagedGallery182}
      accessibilityLabel="Review selected media before sending">
      <SafeAreaView style={styles.galleryOverlay182}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel media preview"
          disabled={uploadBusy} style={styles.galleryBackdrop182}
          onPress={cancelStagedGallery182}/>
        <View style={styles.galleryPreviewSheet182}>
          <ScrollView style={styles.galleryPreviewScroll184}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.galleryPreviewBody184}>
          <View style={styles.galleryPreviewHeader182}>
            <Text style={styles.galleryPreviewTitle182}>Review attachment</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel selected attachment"
              disabled={uploadBusy} onPress={cancelStagedGallery182}
              style={styles.galleryPreviewClose182}>
              <Text style={styles.galleryPreviewCloseText182}>×</Text>
            </Pressable>
          </View>
          <Text style={styles.gallerySelectedCount184}>
            {stagedGallery182?.items.length??0} selected · Tap to preview · × to remove
          </Text>
          {(stagedGallery182?.items.length??0)>1&&
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="always"
              style={styles.galleryThumbnailsScroll184}
              contentContainerStyle={styles.galleryThumbnails184}>
              {stagedGallery182?.items.map((item,index)=>
                <View key={index} style={[
                  styles.galleryThumbnailCard184,
                  index===galleryActiveIndex184&&styles.galleryThumbnailSelected184,
                ]}>
                  <Pressable accessibilityRole="button"
                    accessibilityLabel={`Preview attachment ${index+1} of ${stagedGallery182.items.length}`}
                    onPress={()=>selectStagedGallery184(index)}
                    disabled={uploadBusy} style={styles.galleryThumbnailOpen184}>
                    {item.kind==='photo'
                      ? <Image source={{uri:item.asset.uri}}
                          style={styles.galleryThumbnailImage184} resizeMode="cover"/>
                      : <Text style={styles.galleryThumbnailVideo184}>▶</Text>}
                    <Text style={styles.galleryThumbnailIndex184}>{index+1}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button"
                    accessibilityLabel={`Remove attachment ${index+1}`}
                    disabled={uploadBusy} onPress={()=>removeSelectedGallery184(index)}
                    style={styles.galleryThumbnailRemove184}>
                    <Text style={styles.galleryThumbnailRemoveText184}>×</Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>}
          {selectedGalleryItem184?.kind==='photo'&&!galleryImageFailed182
            ? <Image source={{uri:selectedGalleryItem184.asset.uri}}
                resizeMode="contain" accessibilityLabel="Selected photo preview"
                style={[styles.galleryPreviewImage182,
                  {height:Math.min(260,Math.max(130,galleryWindowHeight182*0.32))}]}
                onError={()=>setGalleryImageFailed182(true)}/>
            : <View style={[styles.galleryPreviewPlaceholder182,
                {height:Math.min(170,Math.max(110,galleryWindowHeight182*0.23))}]}>
                <Text style={styles.galleryPreviewPlaceholderIcon182}>
                  {selectedGalleryItem184?.kind==='video'?'▶':'▣'}
                </Text>
                <Text style={styles.galleryPreviewPlaceholderText182}>
                  {selectedGalleryItem184?.kind==='video'
                    ?'Video selected · Playback preview not available'
                    :'Photo selected · Preview unavailable'}
                </Text>
              </View>}
          <Text style={styles.galleryPreviewFilename182} numberOfLines={1}>
            {stagedGalleryInfo182?.title??'Selected attachment'}
          </Text>
          <Text style={styles.galleryPreviewDetails182}>
            {stagedGalleryInfo182?.details??'File selected'}
          </Text>
          <Text style={styles.galleryPreviewHint182}>
            Only send to this group. Media may need moderator approval.
            Native gallery uploads are still beta.
          </Text>
          </ScrollView>
          <View style={styles.galleryPreviewActions182}>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel media sending"
              disabled={uploadBusy}
              style={[styles.galleryPreviewCancel182,uploadBusy&&styles.galleryPreviewDisabled182]}
              onPress={cancelStagedGallery182}>
              <Text style={styles.galleryPreviewCancelLabel182}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Send selected attachment"
              accessibilityState={{disabled:uploadBusy||busy}}
              disabled={uploadBusy||busy} onPress={()=>void sendStagedGallery182()}
              style={[styles.galleryPreviewSend182,(uploadBusy||busy)&&styles.galleryPreviewDisabled182]}>
              <Text style={styles.galleryPreviewSendLabel182}>
                {uploadBusy?`Sending ${galleryProgress184} of ${stagedGallery182?.items.length??1}…`
                  :stagedGallery182?.items.length===1
                  ?'Send '+(stagedGalleryInfo182?.mediaLabel??'file')
                  :`Send ${stagedGallery182?.items.length??0} attachments`}
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
    <Modal visible={!!photoSource124} animationType="fade"
      onRequestClose={closePhotoViewer191}
      accessibilityLabel="Private group photo viewer">
      <SafeAreaView style={styles.photoViewer124}>
        <View style={styles.photoViewerHeader124}>
          <View style={styles.photoViewerHeaderCopy124}>
            <Text style={styles.photoViewerTitle124} numberOfLines={1}>{title}</Text>
            <Text style={styles.photoViewerCounter124}>
              {photoGridOpen189
                ?`${photoGridData189.length} shared photos · loaded history`
                :photoPositionCurrent124
                ?`Photo ${photoPositionCurrent124.index+1} of ${photoPositionCurrent124.total}`
                :'Photo unavailable'}
            </Text>
          </View>
          {!!photoSource124&&photoIds124.length>1&&
            <Pressable accessibilityRole="button"
              accessibilityLabel={photoGridOpen189?'Back to selected photo':'Show shared photo grid'}
              accessibilityState={{expanded:photoGridOpen189}}
              style={styles.photoGridToggle189}
              onPress={()=>{resetPhotoZoom126();setPhotoGridOpen189(open=>!open);}}>
              <Text style={styles.photoGridToggleLabel189}>
                {photoGridOpen189?'Photo':'Grid'}
              </Text>
            </Pressable>}
          <Pressable accessibilityRole="button" accessibilityLabel="Close photo viewer"
            style={styles.photoClose124} onPress={closePhotoViewer191}>
            <Text style={styles.photoCloseText124}>✕</Text>
          </Pressable>
        </View>
        {photoGridOpen189
          ? <FlatList
              accessibilityLabel="Shared group photo grid"
              style={styles.photoGridList189}
              data={photoGridData189}
              numColumns={2}
              keyExtractor={item=>item.id}
              columnWrapperStyle={styles.photoGridColumns189}
              contentContainerStyle={styles.photoGridBody189}
              initialNumToRender={8}
              maxToRenderPerBatch={8}
              windowSize={5}
              renderItem={({item})=>
                <Pressable accessibilityRole="button"
                  accessibilityLabel={`Open photo ${item.index+1} of ${item.total}`}
                  accessibilityState={{selected:item.id===activePhotoId124}}
                  style={[styles.photoGridTile189,
                    item.id===activePhotoId124&&styles.photoGridTileSelected189]}
                  onPress={()=>{movePhoto124(item.id);setPhotoGridOpen189(false);}}>
                  <Image source={item.source} style={styles.photoGridImage189}
                    resizeMode="cover"
                    accessibilityLabel={`Group photo ${item.index+1} thumbnail`}/>
                  <View pointerEvents="none" style={styles.photoGridIndex189}>
                    <Text style={styles.photoGridIndexText189}>{item.index+1}</Text>
                  </View>
                </Pressable>}
            />
          : <>
        <View style={styles.photoStage124}
          onLayout={event=>{
            const {width,height}=event.nativeEvent.layout;
            setPhotoViewport126(old=>old.width===width&&old.height===height?old:{width,height});
          }}
          onTouchStart={event=>{
            const touches=event.nativeEvent.touches;
            if(touches?.length===2&&activePhotoId124){
              photoTouch125.current=null;photoDrag126.current=null;
              const distance=photoTouchDistance126(touches.map(t=>({x:t.pageX,y:t.pageY})));
              photoPinch126.current=distance
                ?{distance,scale:photoZoomRef126.current,id:activePhotoId124,scope:photoScope124}:null;
              return;
            }
            photoPinch126.current=null;
            const touch=event.nativeEvent.touches?.[0];
            if(photoZoomRef126.current>1&&event.nativeEvent.touches?.length===1&&touch&&activePhotoId124){
              photoTouch125.current=null;
              photoDrag126.current={x:touch.pageX,y:touch.pageY,
                pan:photoPanRef126.current,id:activePhotoId124,scope:photoScope124};
              return;
            }
            photoDrag126.current=null;
            photoTouch125.current=event.nativeEvent.touches?.length===1&&
              touch&&activePhotoId124
              ?{x:touch.pageX,y:touch.pageY,id:activePhotoId124,scope:photoScope124}
              :null;
          }}
          onTouchMove={event=>{
            if(event.nativeEvent.touches?.length>1)photoTouch125.current=null;
            const touches=event.nativeEvent.touches;
            if(touches?.length===2&&photoPinch126.current){
              const pinch=photoPinch126.current;
              if(pinch.id!==activePhotoId124||pinch.scope!==photoScope124)return;
              const distance=photoTouchDistance126(touches.map(t=>({x:t.pageX,y:t.pageY})));
              if(distance)applyPhotoZoom126(photoPinchZoom126(pinch.scale,pinch.distance,distance));
            }else if(touches?.length===1&&photoDrag126.current&&photoZoomRef126.current>1){
              const drag=photoDrag126.current;
              if(drag.id!==activePhotoId124||drag.scope!==photoScope124)return;
              applyPhotoZoom126(photoZoomRef126.current,{
                x:drag.pan.x+touches[0].pageX-drag.x,
                y:drag.pan.y+touches[0].pageY-drag.y,
              });
            }
          }}
          onTouchCancel={()=>{photoTouch125.current=null;}}
          onTouchEnd={event=>{
            if(photoPinch126.current){
              photoPinch126.current=null;photoDrag126.current=null;
              photoTouch125.current=null;photoLastTap126.current=null;
              return;
            }
            const drag=photoDrag126.current;
            photoDrag126.current=null;
            const start=drag||photoTouch125.current;
            photoTouch125.current=null;
            if(!start||start.scope!==photoScope124||start.id!==activePhotoId124)return;
            const end=event.nativeEvent.changedTouches?.[0];
            if(!end)return;
            if(drag){
              if(Math.hypot(end.pageX-start.x,end.pageY-start.y)<18)
                photoTap126(end.pageX,end.pageY);
              return;
            }
            const target=photoSwipeTarget125(photoPositionCurrent124,start,
              {x:end.pageX,y:end.pageY});
            if(target){photoLastTap126.current=null;movePhoto124(target);return;}
            if(Math.hypot(end.pageX-start.x,end.pageY-start.y)<18)
              photoTap126(end.pageX,end.pageY);
          }}>
          {photoSource124 && <Image
            key={activePhotoId124+':'+photoLoadEvent191?.generation}
            source={photoSource124}
            style={[styles.photoFullImage124,
              {transform:[{translateX:photoPan126.x},{translateY:photoPan126.y},{scale:photoZoom126}]}]}
            resizeMode="contain"
            accessibilityLabel="Fullscreen group photo"
            onLoadStart={()=>{
              if(!photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current))return;
              setPhotoLoading124(true);setPhotoFailed124(false);
            }}
            onLoadEnd={()=>{
              if(photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current))
                setPhotoLoading124(false);
            }}
            onError={()=>{
              if(!photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current))return;
              setPhotoFailed124(true);setPhotoLoading124(false);
            }} />}
          {photoLoading124&&!photoFailed124 &&
            <ActivityIndicator size="large" color="#d9e7fa"
              style={styles.photoSpinner124}/>}
          {photoFailed124 && <Text style={styles.photoError124}>
            Could not load the private photo. Close the viewer and try again.
          </Text>}
        </View>
        {!!photoSource124&&photoStrip187.length>1&&
          <View style={styles.photoStripWrap187}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              style={styles.photoStripScroll187}
              contentContainerStyle={styles.photoStripContent187}
              accessibilityLabel="Nearby group photos">
              {photoThumbSources187.map(thumb=>
                <Pressable key={thumb.id}
                  accessibilityRole="button"
                  accessibilityLabel={`View photo ${thumb.index+1} of ${thumb.total}`}
                  accessibilityState={{selected:thumb.selected}}
                  disabled={thumb.selected}
                  onPress={()=>movePhoto124(thumb.id)}
                  style={[styles.photoStripThumb187,
                    thumb.selected&&styles.photoStripSelected187]}>
                  <Image source={thumb.source} style={styles.photoStripImage187}
                    resizeMode="cover"
                    accessibilityLabel={`Group photo thumbnail ${thumb.index+1}`}/>
                </Pressable>
              )}
            </ScrollView>
          </View>}
        <View style={styles.photoViewerActions124}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous photo"
            disabled={!photoPositionCurrent124?.previousId}
            style={[styles.photoNav124,!photoPositionCurrent124?.previousId&&styles.photoNavDisabled124]}
            onPress={()=>movePhoto124(photoPositionCurrent124?.previousId||null)}>
            <Text style={styles.photoNavText124}>‹ Previous</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next photo"
            disabled={!photoPositionCurrent124?.nextId}
            style={[styles.photoNav124,!photoPositionCurrent124?.nextId&&styles.photoNavDisabled124]}
            onPress={()=>movePhoto124(photoPositionCurrent124?.nextId||null)}>
            <Text style={styles.photoNavText124}>Next ›</Text>
          </Pressable>
        </View>
        <View style={styles.photoZoomControls126}>
          <Pressable accessibilityRole="button" accessibilityLabel="Zoom out photo"
            disabled={photoZoom126<=1} style={[styles.photoZoomButton126,
              photoZoom126<=1&&styles.photoNavDisabled124]}
            onPress={()=>applyPhotoZoom126(photoZoomRef126.current-0.5)}>
            <Text style={styles.photoZoomText126}>−</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Reset photo zoom"
            disabled={photoZoom126<=1} style={[styles.photoZoomButton126,
              photoZoom126<=1&&styles.photoNavDisabled124]}
            onPress={()=>applyPhotoZoom126(1,{x:0,y:0})}>
            <Text style={styles.photoZoomValue126}>{Math.round(photoZoom126*100)}%</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Zoom in photo"
            disabled={photoZoom126>=3} style={[styles.photoZoomButton126,
              photoZoom126>=3&&styles.photoNavDisabled124]}
            onPress={()=>applyPhotoZoom126(photoZoomRef126.current+0.5)}>
            <Text style={styles.photoZoomText126}>+</Text>
          </Pressable>
        </View>
        <Text style={styles.photoViewerHint124}>
          {photoZoom126>1?'Drag to explore · Double-tap to reset':
            'Double-tap or pinch to zoom · Swipe to browse'}
        </Text>
        </>}
      </SafeAreaView>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  galleryPreviewScroll184:{flexGrow:0},
  galleryPreviewBody184:{gap:12,paddingBottom:6},
  gallerySelectedCount184:{fontSize:12,fontWeight:'700',color:'#E9D9F4'},
  galleryThumbnailsScroll184:{flexGrow:0,maxHeight:100},
  galleryThumbnails184:{flexDirection:'row',gap:8,paddingVertical:3,paddingHorizontal:1},
  galleryThumbnailCard184:{width:80,height:82,borderRadius:12,
    backgroundColor:'#34303C',borderWidth:2,borderColor:'transparent',overflow:'hidden'},
  galleryThumbnailSelected184:{borderColor:'#D2B5FF'},
  galleryThumbnailOpen184:{width:76,height:78,justifyContent:'center',alignItems:'center'},
  galleryThumbnailImage184:{width:76,height:78,borderRadius:10},
  galleryThumbnailVideo184:{fontSize:30,color:'#E6D5F8'},
  galleryThumbnailIndex184:{position:'absolute',bottom:4,left:5,backgroundColor:'#28232C',
    color:'#E3D6EF',fontSize:10,fontWeight:'800',paddingHorizontal:5,borderRadius:9},
  galleryThumbnailRemove184:{position:'absolute',top:1,right:1,width:30,height:30,
    backgroundColor:'#302A35',borderRadius:15,justifyContent:'center',alignItems:'center'},
  galleryThumbnailRemoveText184:{color:'#FFF',fontSize:20,fontWeight:'900'},
  galleryOverlay182:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.58)'},
  galleryBackdrop182:{position:'absolute',left:0,right:0,top:0,bottom:0},
  galleryPreviewSheet182:{backgroundColor:'#222127',padding:18,paddingBottom:24,
    borderTopLeftRadius:26,borderTopRightRadius:26,gap:12,borderTopWidth:1,borderColor:'#4A414F',maxHeight:'90%'},
  galleryPreviewHeader182:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  galleryPreviewTitle182:{fontSize:18,color:'#F7F3FA',fontWeight:'800'},
  galleryPreviewClose182:{minHeight:44,minWidth:44,borderRadius:22,
    backgroundColor:'#38353D',justifyContent:'center',alignItems:'center'},
  galleryPreviewCloseText182:{fontSize:24,color:'#DDCEDF',fontWeight:'600'},
  galleryPreviewImage182:{width:'100%',height:260,borderRadius:16,backgroundColor:'#121215'},
  galleryPreviewPlaceholder182:{height:170,borderRadius:16,backgroundColor:'#30303A',
    justifyContent:'center',alignItems:'center',gap:10,padding:16},
  galleryPreviewPlaceholderIcon182:{fontSize:48,color:'#DCC1FF'},
  galleryPreviewPlaceholderText182:{fontSize:12,color:'#D9D3DF',textAlign:'center'},
  galleryPreviewFilename182:{fontSize:15,fontWeight:'800',color:'#F6F3F8'},
  galleryPreviewDetails182:{fontSize:12,fontWeight:'600',color:'#B8AFBF'},
  galleryPreviewHint182:{fontSize:11,lineHeight:16,color:'#9B94A6'},
  galleryPreviewActions182:{flexDirection:'row',gap:10,marginTop:5},
  galleryPreviewCancel182:{minHeight:48,borderRadius:16,backgroundColor:'#38353E',
    justifyContent:'center',alignItems:'center',flex:1},
  galleryPreviewCancelLabel182:{fontSize:14,color:'#F2E8F5',fontWeight:'800'},
  galleryPreviewSend182:{minHeight:48,borderRadius:16,backgroundColor:'#CDB0FA',
    justifyContent:'center',alignItems:'center',flex:1.6},
  galleryPreviewSendLabel182:{fontSize:14,color:'#201729',fontWeight:'900'},
  galleryPreviewDisabled182:{opacity:0.45},
  galleryNotice182:{paddingHorizontal:12,paddingVertical:7,backgroundColor:'#343043',
    flexDirection:'row',alignItems:'center',gap:9},
  galleryNoticeText182:{flex:1,fontSize:12,color:'#E5D6F6',fontWeight:'600'},
  galleryNoticeClose182:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center'},
  galleryNoticeCloseText182:{fontSize:22,color:'#E7DDF2'},
  root:{flex:1,backgroundColor:'#121315'},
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
  editBox:{padding:12,backgroundColor:'#fff',gap:9,borderTopWidth:1,borderColor:'#d5e2f0'},
  editHeading:{color:'#193e62',fontSize:13,fontWeight:'800'},
  editInput:{backgroundColor:'#f7faff',borderRadius:10,borderWidth:1,borderColor:'#c5d8ed',
    fontSize:14,color:'#17324d',minHeight:55,maxHeight:150,padding:10},
  editActions:{flexDirection:'row',justifyContent:'flex-end',gap:12},
  editCancel:{paddingVertical:11,paddingHorizontal:16},
  editSave:{backgroundColor:'#1769c2',paddingVertical:10,paddingHorizontal:20,borderRadius:10},
  editSaveText:{color:'#fff',fontWeight:'800'},
  header:{flexDirection:'row',alignItems:'center',paddingHorizontal:11,paddingVertical:9,gap:9,borderBottomWidth:1,borderColor:'#272931',backgroundColor:'#17181D',position:'relative'},
  headerRail113:{position:'absolute',bottom:0,left:0,right:0,height:1,backgroundColor:'#3A3543'},
  backButton:{minHeight:44,minWidth:38,paddingVertical:5,paddingHorizontal:5,justifyContent:'center',alignItems:'center',borderRadius:22,backgroundColor:'#23252B'},
  backLabel:{fontSize:29,color:'#ECEBF0',fontWeight:'500',lineHeight:35},
  chatAvatar121:{width:43,height:43,borderRadius:22,backgroundColor:'#363263',borderColor:'#7971DA',borderWidth:1,justifyContent:'center',alignItems:'center'},
  chatAvatarText121:{color:'#F0ECFF',fontSize:13,fontWeight:'900'},
  eventCard99:{backgroundColor:'#1F202A',
    borderBottomColor:'#333542',borderBottomWidth:1},
  eventCardToggle99:{minHeight:44,paddingHorizontal:14,flexDirection:'row',
    alignItems:'center',justifyContent:'space-between',gap:10},
  eventCardToggleText99:{flex:1,fontSize:12,fontWeight:'900',color:'#E1DEFF'},
  eventCardArrow99:{fontSize:18,color:'#A8A3F7'},
  eventCardBody99:{paddingHorizontal:14,paddingBottom:12,gap:7},
  eventCardTitle99:{fontSize:14,fontWeight:'800',color:'#F3F1FF'},
  eventCardInfo99:{fontSize:12,lineHeight:18,color:'#BEC0D0'},
  eventCardWarning99:{fontSize:12,fontWeight:'700',color:'#FFC299'},
  eventCardDetails99:{minHeight:44,backgroundColor:AM108.primary,
    borderRadius:14,paddingHorizontal:15,alignSelf:'flex-start',justifyContent:'center'},
  eventCardDisabled99:{opacity:0.5},
  eventCardDetailsText99:{fontSize:12,fontWeight:'800',color:'#fff'},
  groupSettingsBox:{backgroundColor:'#f4f8ff',marginHorizontal:10,marginTop:10,
    padding:15,gap:12,borderRadius:18,borderWidth:1,borderColor:'#d7e6f5'},
  adminHeading107:{flexDirection:'row',alignItems:'center',gap:8},
  adminHeadingCopy107:{flex:1,gap:4},
  adminEyebrow107:{fontSize:10,fontWeight:'800',letterSpacing:1,color:'#4a7baf'},
  adminRoleBadge107:{fontSize:10,fontWeight:'900',color:'#1769c2',paddingHorizontal:9,
    paddingVertical:7,backgroundColor:'#dcecff',borderRadius:10,overflow:'hidden'},
  readOnlyRow107:{opacity:0.7},
  settingStatusOn107:{backgroundColor:'#d8f6e7',color:'#14744b'},
  groupSettingsButton107:{backgroundColor:'#daeaff'},
  moderationCard107:{backgroundColor:'#fff',borderRadius:14,borderWidth:1,
    borderColor:'#d9e5f1',padding:12,gap:8},
  moderationTitle107:{fontSize:14,fontWeight:'800',color:'#174363'},
  removedButton107:{backgroundColor:'#e8f1fc',borderRadius:10,paddingVertical:10,
    paddingHorizontal:12,alignItems:'center',minHeight:44,justifyContent:'center'},
  removedButtonText107:{fontSize:12,fontWeight:'800',color:'#175fa6'},
  removedList107:{gap:8},
  removedRow107:{flexDirection:'row',alignItems:'center',gap:9,
    backgroundColor:'#f7faff',padding:8,borderRadius:10},
  memberModeration107:{padding:16,borderRadius:18,gap:10,backgroundColor:'#f3f8ff',
    borderWidth:1,borderColor:'#d4e4f4'},
  memberPromote107:{minHeight:44,backgroundColor:'#1f69b9',borderRadius:12,
    alignItems:'center',justifyContent:'center'},
  memberPromoteText107:{color:'#fff',fontWeight:'800',fontSize:13},
  memberRemove107:{minHeight:44,borderRadius:12,backgroundColor:'#fff0f0',
    borderWidth:1,borderColor:'#f3c8c8',alignItems:'center',justifyContent:'center'},
  memberRemoveText107:{color:'#b44444',fontWeight:'800',fontSize:13},
  memberAdminRole107:{color:'#175c9b',backgroundColor:'#e7f3ff',
    paddingHorizontal:6,paddingVertical:2,borderRadius:8,overflow:'hidden'},
  settingsTitle:{fontSize:17,fontWeight:'800',color:'#17334f'},
  settingsNote:{color:'#677b90',fontSize:12,lineHeight:18},
  settingRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',
    minHeight:49,paddingVertical:10,paddingHorizontal:11,borderRadius:12,
    backgroundColor:'#fff',borderWidth:1,borderColor:'#e0e8f2',gap:12},
  settingText:{flex:1,fontWeight:'700',color:'#254663',fontSize:12},
  settingStatus:{fontWeight:'800',color:'#607991',fontSize:12,
    overflow:'hidden',borderRadius:9,paddingHorizontal:9,paddingVertical:5,
    backgroundColor:'#edf1f6'},
  settingsSave:{backgroundColor:'#1769c2',borderRadius:9,padding:10,alignItems:'center'},
  settingsSaveText:{color:'#fff',fontWeight:'800'},
  pinnedBar:{flexDirection:'row',alignItems:'center',backgroundColor:'#26272B',borderBottomWidth:1,borderBottomColor:'#363740',minHeight:60,paddingRight:7},
  pinnedRail121:{width:3,alignSelf:'stretch',backgroundColor:'#C5A5FF',marginVertical:9,borderRadius:3},
  pinnedJump121:{flex:1,minWidth:0,minHeight:58,flexDirection:'row',alignItems:'center',gap:11,paddingLeft:12,paddingRight:4},
  pinnedIcon121:{fontSize:17},
  pinnedCopy121:{flex:1,minWidth:0,gap:3},
  pinnedLabel121:{color:'#F2E5FF',fontWeight:'800',fontSize:13},
  pinnedText:{color:'#B4B2BF',fontWeight:'500',fontSize:12,flexShrink:1},
  pinnedUnpin121:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
  pinnedDisabled122:{opacity:0.7},
  pinnedClear:{color:'#B2B1BB',fontSize:19},
  photoViewer124:{flex:1,backgroundColor:'#0B0C0F'},
  photoViewerHeader124:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,
    paddingVertical:12,gap:12,borderBottomWidth:1,borderBottomColor:'#313037'},
  photoViewerHeaderCopy124:{flex:1,minWidth:0,gap:3},
  photoViewerTitle124:{fontSize:15,fontWeight:'800',color:'#f7faff'},
  photoViewerCounter124:{fontSize:12,fontWeight:'600',color:'#BBB0C4'},
  photoShortcut190:{minWidth:42,paddingHorizontal:4,backgroundColor:'#38313F'},
  photoShortcutText190:{fontSize:21,fontWeight:'800',color:'#DEC8FA'},
  photoGridToggle189:{minHeight:44,minWidth:55,borderRadius:16,
    paddingHorizontal:10,alignItems:'center',justifyContent:'center',backgroundColor:'#393340'},
  photoGridToggleLabel189:{color:'#DFC8FC',fontWeight:'800',fontSize:13},
  photoGridList189:{flex:1},
  photoGridColumns189:{justifyContent:'space-between',paddingHorizontal:14,gap:10},
  photoGridBody189:{paddingTop:12,paddingBottom:22,gap:10},
  photoGridTile189:{width:'48%',aspectRatio:1,borderRadius:14,overflow:'hidden',
    backgroundColor:'#29262D',borderWidth:2,borderColor:'transparent'},
  photoGridTileSelected189:{borderColor:'#D5B7FF'},
  photoGridImage189:{width:'100%',height:'100%'},
  photoGridIndex189:{position:'absolute',bottom:7,left:7,borderRadius:10,
    paddingHorizontal:7,paddingVertical:4,backgroundColor:'rgba(22,20,28,0.75)'},
  photoGridIndexText189:{fontSize:11,color:'#FFFFFF',fontWeight:'800'},
  photoClose124:{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center',
    borderRadius:18,backgroundColor:'#343039'},
  photoCloseText124:{fontSize:21,fontWeight:'700',color:'#fff'},
  photoStage124:{flex:1,alignItems:'center',justifyContent:'center',overflow:'hidden'},
  photoFullImage124:{width:'100%',height:'100%'},
  photoSpinner124:{position:'absolute',alignSelf:'center'},
  photoError124:{position:'absolute',textAlign:'center',color:'#fff',fontSize:13,
    paddingHorizontal:22,lineHeight:20,backgroundColor:'#0B0C0F'},
  photoStripWrap187:{maxHeight:78,paddingTop:7,paddingBottom:4,
    borderTopWidth:1,borderColor:'#29272F'},
  photoStripScroll187:{flexGrow:0},
  photoStripContent187:{flexDirection:'row',gap:9,alignItems:'center',
    justifyContent:'center',flexGrow:1,paddingHorizontal:16},
  photoStripThumb187:{width:56,height:60,borderRadius:11,
    backgroundColor:'#28262D',borderWidth:2,borderColor:'transparent',
    overflow:'hidden',alignItems:'center',justifyContent:'center'},
  photoStripSelected187:{borderColor:'#D9B9FF'},
  photoStripImage187:{width:'100%',height:'100%'},
  photoViewerActions124:{flexDirection:'row',paddingHorizontal:16,paddingTop:10,
    paddingBottom:6,gap:12},
  photoNav124:{minHeight:48,flex:1,alignItems:'center',justifyContent:'center',
    borderRadius:15,backgroundColor:'#383341'},
  photoNavDisabled124:{opacity:0.35},
  photoNavText124:{fontSize:13,fontWeight:'800',color:'#fff'},
  photoZoomControls126:{flexDirection:'row',alignItems:'center',justifyContent:'center',
    gap:9,paddingVertical:5},
  photoZoomButton126:{minHeight:44,minWidth:58,alignItems:'center',
    justifyContent:'center',borderRadius:14,backgroundColor:'#34313C'},
  photoZoomText126:{color:'#f7faff',fontSize:23,fontWeight:'600'},
  photoZoomValue126:{color:'#f7faff',fontSize:12,fontWeight:'800'},
  photoViewerHint124:{fontSize:11,textAlign:'center',color:'#A99FB6',
    paddingBottom:12,paddingHorizontal:12},
  // Overlay is in the same native view as the group chat, avoiding iOS
  // presentation races when a group-photo modal opens from these options.
  groupOptionsOverlay197:{...StyleSheet.absoluteFill,zIndex:100,elevation:30,
    justifyContent:'flex-end'},
  groupOptionsBackdrop197:{...StyleSheet.absoluteFill,
    backgroundColor:'rgba(0,0,0,0.66)'},
  groupOptionsHandle197:{width:42,height:4,borderRadius:3,alignSelf:'center',
    backgroundColor:'#66687B',marginBottom:10},
  groupOptionsTop197:{flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',minHeight:46,paddingHorizontal:8},
  groupOptionsClose197:{minWidth:44,minHeight:44,alignItems:'center',
    justifyContent:'center',borderRadius:22,backgroundColor:'#353742'},
  groupOptionsCloseText197:{fontSize:24,color:'#F3F0FF',fontWeight:'600'},
  groupOptionsTray195:{backgroundColor:'#202129',paddingHorizontal:14,
    paddingTop:12,paddingBottom:26,gap:8,borderTopLeftRadius:24,
    borderTopRightRadius:24,borderTopWidth:1,borderColor:'#4C4B62',
    shadowColor:'#000',shadowOpacity:0.3,shadowRadius:20,
    shadowOffset:{width:0,height:-8},elevation:16},
  groupOptionsHeading195:{fontSize:10,fontWeight:'800',color:'#9A9EB1',
    letterSpacing:1,paddingHorizontal:10,paddingBottom:3},
  groupOption195:{minHeight:48,flexDirection:'row',alignItems:'center',
    paddingHorizontal:12,gap:12,borderRadius:14,backgroundColor:'#292B36'},
  groupOptionIcon195:{color:'#C6C5FF',fontSize:19,minWidth:24,textAlign:'center'},
  groupOptionText195:{flex:1,color:'#F0EFF9',fontSize:14,fontWeight:'700'},
  groupOptionChevron195:{color:'#AAAFC0',fontSize:22},
  groupMoreIcon195:{color:'#F2F0FF',fontWeight:'800',fontSize:24},
  groupOptionsActive195:{backgroundColor:'#3E3C65'},
  headerTitle: { flex: 1 }, 
  headerTitle98:{flex:1,minWidth:0,minHeight:44,justifyContent:'center',gap:1},
  title:{fontSize:17,fontWeight:'800',color:'#F9F8FF',letterSpacing:-0.25},
  searchToggle:{minHeight:44,minWidth:44,paddingHorizontal:7,paddingVertical:8,backgroundColor:'#25262E',borderRadius:22,alignItems:'center',justifyContent:'center'},
  searchToggleText:{color:'#E9E6FF',fontWeight:'800',fontSize:21},
  searchPanel: { paddingHorizontal: 12, paddingVertical: 9, gap: 8,
    backgroundColor: '#20212B', borderBottomWidth: 1, borderColor: '#343747' },
  searchInput: { borderWidth: 1, borderColor: '#414358', backgroundColor: '#2B2D3A',
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, color: '#F5F5FF',
    fontSize: 14 },
  searchControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchCount: { flex: 1, color: '#BFC0D3', fontSize: 12 },
  resultButton: { backgroundColor: '#363957', paddingHorizontal: 14,
    paddingVertical: 8, borderRadius: 8 },
  resultDisabled: { opacity: 0.4 },
  resultButtonText: { color: '#DDD9FF', fontWeight: '700', fontSize: 18 },
  subtitle:{fontSize:11,color:'#A4A6B6',marginTop:2,fontWeight:'600'},
  notice:{backgroundColor:'#2B2734',paddingHorizontal:16,paddingVertical:9,gap:3},
  noticeText:{fontSize:12,color:'#D2C2DB',textAlign:'center'},
  list:{flex:1,backgroundColor:'#101116'},
  listContent:{paddingHorizontal:13,paddingVertical:16,flexGrow:1,justifyContent:'flex-end',gap:9},
  empty:{color:'#ADADB6',textAlign:'center',marginTop:36,fontSize:14},
  dayHeader:{alignSelf:'center',marginVertical:11,color:'#C8CAD5',fontSize:11,fontWeight:'700',backgroundColor:'#252630',paddingHorizontal:14,paddingVertical:6,borderRadius:99,overflow:'hidden'},
  bubble:{maxWidth:'84%',borderRadius:21,paddingHorizontal:14,paddingVertical:9,gap:5},
  mediaBubble186:{paddingHorizontal:5,paddingTop:5,paddingBottom:7,gap:6},
  // An album is a close visual stack of independent 44pt+ message targets.
  photoAlbumRow188:{marginTop:-6},
  photoAlbumFirst188:{borderBottomLeftRadius:5,borderBottomRightRadius:5},
  photoAlbumMiddle188:{borderRadius:5},
  photoAlbumLast188:{borderTopLeftRadius:5,borderTopRightRadius:5},
  ownBubble:{backgroundColor:'#5754D9',alignSelf:'flex-end',borderBottomRightRadius:6},
  messageFollowing134:{marginTop:-7},
  ownTopJoined134:{borderTopRightRadius:7},
  otherTopJoined134:{borderTopLeftRadius:7},
  ownTailHidden134:{borderBottomRightRadius:18},
  otherTailHidden134:{borderBottomLeftRadius:18},
  activeMatchBubble: { borderWidth: 2, borderColor: '#e8a72d' },
  replyTargetHighlight127:{borderWidth:3,borderColor:'#4C9CE5',
    shadowColor:'#1769c2',shadowOpacity:0.19,shadowRadius:9,elevation:3},
  replyReturnBar127:{flexDirection:'row',alignItems:'center',gap:8,
    paddingHorizontal:12,paddingVertical:5,backgroundColor:'#292B39',
    borderBottomWidth:1,borderColor:'#41435D'},
  replyReturnLabel127:{flex:1,fontSize:12,fontWeight:'800',color:'#E4E0FF'},
  replyReturnButton127:{minHeight:44,justifyContent:'center',
    paddingHorizontal:11,borderRadius:12,backgroundColor:'#5754D9'},
  replyReturnButtonText127:{fontSize:12,fontWeight:'900',color:'#fff'},
  replyReturnDismiss127:{minHeight:44,minWidth:44,justifyContent:'center',
    alignItems:'center'},
  replyReturnDismissText127:{fontSize:22,color:'#C6C1EA'},
  searchHighlight: { backgroundColor: '#ffe59a', color: '#142437' },
  otherBubble:{backgroundColor:'#262830',alignSelf:'flex-start',borderBottomLeftRadius:6},
  sender:{fontWeight:'700',color:'#D9B6FF',fontSize:12},
  senderLink:{alignSelf:'flex-start',marginBottom:2,paddingVertical:4,paddingHorizontal:5,paddingRight:10,borderRadius:18,backgroundColor:'#22232C',flexDirection:'row',alignItems:'center',gap:7},
  senderMiniAvatar195:{width:27,height:27,borderRadius:14,backgroundColor:'#383962',
    alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#6669A4'},
  senderMiniInitial195:{color:'#EEEDFF',fontSize:10,fontWeight:'900'},
  senderLinkText:{color:'#C7C4FF',fontWeight:'800',fontSize:12},
  senderLabel:{color:'#C7C4FF',fontSize:12,fontWeight:'700',marginBottom:2},
  body:{fontSize:15,lineHeight:22,color:'#F4F4F7'},
  gifImage: { width: 210, height: 155, borderRadius: 12 },
  actionMenu:{alignSelf:'flex-start',width:'92%',maxWidth:360,
    padding:9,borderRadius:18,backgroundColor:AM108.surface,
    borderWidth:1,borderColor:AM108.border,gap:6,
    shadowColor:'#15294d',shadowOpacity:0.12,shadowRadius:12,
    shadowOffset:{width:0,height:4},elevation:4},
  ownActionMenu:{alignSelf:'flex-end'},
  actionMenuHeader129:{flexDirection:'row',alignItems:'center',gap:6},
  actionMenuHeading129:{flex:1,minWidth:0,gap:2},
  actionMenuTitle129:{fontSize:13,fontWeight:'900',color:AM108.ink},
  actionMenuPreview129:{fontSize:12,color:'#DFD6E7',paddingHorizontal:12,paddingVertical:5,fontWeight:'600'},
  actionMenuDismiss129:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'},
  actionQuickGrid129:{flexDirection:'column',gap:1},
  actionExtraGrid129:{gap:1,borderTopWidth:1,borderTopColor:'#49434F',paddingTop:6},
  actionQuick129:{width:'100%',minHeight:44,justifyContent:'center',alignItems:'flex-start',paddingHorizontal:12,borderRadius:10,backgroundColor:'transparent'},
  actionExtra129:{minHeight:44,justifyContent:'center',paddingHorizontal:12,backgroundColor:'transparent',borderRadius:10},
  actionDanger129:{fontSize:14,color:'#FF929F',fontWeight:'800'},
  actionReply:{paddingVertical:8,paddingHorizontal:10},
  actionReplyText:{color:'#F5F1F8',fontWeight:'700',fontSize:14},
  actionClose:{color:AM108.muted,fontSize:18},
  gestureHint128:{fontSize:10,fontWeight:'700',color:AM108.muted,
    textAlign:'center',paddingVertical:3},
  reactionStrip140:{flexGrow:0,alignSelf:'stretch',backgroundColor:'#36313C',borderRadius:19},
  reactionChoices:{flexDirection:'row',alignItems:'center',gap:3,paddingVertical:2,paddingRight:14},
  reactionChoice:{minHeight:44,minWidth:44,paddingHorizontal:5,justifyContent:'center',alignItems:'center',borderRadius:14},
  selectedReaction129:{backgroundColor:'#544563'},
  reactionPicked139:{borderWidth:1.5,borderColor:'#D5B2FF',backgroundColor:'#544563'},
  reactionMeta139:{fontSize:10,fontWeight:'800',color:'#E5D3F9',lineHeight:12},
  reactionChoiceText:{fontSize:22},
  reactionBadges: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'flex-start', gap: 4, marginTop: 2 },
  reactionBadgesMine: { alignSelf: 'flex-end' },
  reactionBadge:{backgroundColor:'#34343B',paddingHorizontal:10,paddingVertical:6,borderColor:'#45454E',borderWidth:1,borderRadius:99},
  ownReactionBadge:{borderColor:'#7E6A93',backgroundColor:'#493D5A'},
  reactionBadgeText:{fontSize:12,color:'#F2F2F5'},
  reactionInactive206:{opacity:0.62},
  reactionStatus203:{alignSelf:'flex-start',fontSize:11,fontWeight:'700',
    color:'#B7B0FF',paddingHorizontal:9,paddingVertical:4},
  reactionStatusOwn203:{alignSelf:'flex-end'},
  draftStatus250:{flexDirection:'row',alignItems:'center',gap:8,
    paddingHorizontal:12,paddingVertical:6},
  draftStatusText250:{color:'#C5C5D5',fontSize:12,flex:1},
  draftRetry250:{minHeight:36,paddingHorizontal:14,justifyContent:'center',
    backgroundColor:'#34385B',borderRadius:10},
  draftRetryText250:{color:'#F1F1FF',fontWeight:'700',fontSize:12},
  heartSync247:{alignSelf:'flex-start',fontSize:11,fontWeight:'700',
    color:'#E5D3F9',backgroundColor:'#34343B',borderRadius:14,
    paddingHorizontal:10,paddingVertical:6,marginTop:4},
  reactionFailure203:{alignSelf:'flex-start',minHeight:44,
    justifyContent:'center',paddingHorizontal:11,
    borderRadius:12,backgroundColor:'#41303C'},
  reactionFailureText203:{fontSize:12,fontWeight:'700',color:'#FFBDC8'},
  reactionMenuError203:{fontSize:12,fontWeight:'700',color:'#FFBDC8',
    backgroundColor:'#49323D',paddingHorizontal:10,paddingVertical:9,
    borderRadius:11,overflow:'hidden'},
  panelHeading: { color: '#536579', fontWeight: '700', fontSize: 12, marginBottom: 8 },
  stickerPanel: { paddingHorizontal: 12, paddingTop: 10 },
  stickerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stickerOption: { minWidth: 39, padding: 4, alignItems: 'center' },
  stickerIcon: { fontSize: 30 },
  gifPanel: { padding: 12 },
  gifInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gifInput: { flex: 1, minHeight: 39, borderWidth: 1, borderColor: '#d0ddec',
    borderRadius: 9, paddingHorizontal: 9, color: '#142437' },
  gifSend: { backgroundColor: '#1769c2', borderRadius: 9, paddingVertical: 10, paddingHorizontal: 12 },
  gifSendText: { color: 'white', fontWeight: '700' },
  mediaHint: { color: '#9f2d2d', fontSize: 11, marginTop: 5 },
  mediaToggle: { minHeight:44,minWidth:56,paddingHorizontal:10,paddingVertical:9,
    alignSelf:'center',backgroundColor:AM108.primarySoft,borderRadius:14,
    alignItems:'center',justifyContent:'center' },
  mediaTray121:{flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap',backgroundColor:'#27282D',paddingHorizontal:14,paddingVertical:12,borderTopLeftRadius:20,borderTopRightRadius:20,borderBottomWidth:1,borderBottomColor:'#393941'},
  mediaTrayTitle121:{color:'#F1EDF6',fontSize:13,fontWeight:'800',flex:1},
  mediaPanelHeader122:{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between',
    minHeight:44,width:'100%'},
  mediaClose122:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
  mediaCloseText122:{color:'#E0C7FF',fontSize:20,fontWeight:'700'},
  mediaActionName121:{fontSize:12,fontWeight:'800',color:'#DDC6FF'},
  mediaPaused122:{fontSize:11,color:'#ACA6B5',width:'100%',lineHeight:16,paddingVertical:4},
  galleryPilot123:{minHeight:44,width:'100%',backgroundColor:'#41384D',borderRadius:14,alignItems:'center',justifyContent:'center',paddingHorizontal:12},
  galleryPilotDisabled123:{opacity:0.45},
  galleryPilotText123:{fontSize:12,color:'#E0C6FF',fontWeight:'800'},
  mediaToggle121:{minHeight:48,minWidth:48,alignItems:'center',justifyContent:'center',borderRadius:24,backgroundColor:'#303137'},
  mediaToggleLabel121:{color:'#E3D2FF',fontSize:27,fontWeight:'400'},
  mediaToggleText: { fontSize: 22, color: '#1769c2' },
  gifToggleText: { fontSize: 11, color: '#1769c2', fontWeight: '800' },
  ownText: { color: 'white' },
  replyQuote:{minHeight:44,justifyContent:'center',borderLeftWidth:3,borderLeftColor:'#C4A4FF',backgroundColor:'#383542',borderRadius:9,paddingVertical:7,paddingHorizontal:10},
  ownReplyQuote:{backgroundColor:'#4F4166',borderLeftColor:'#E4BBFF'},
  replyQuoteName:{fontWeight:'900',fontSize:11,color:'#E0C7FF'},
  replyQuoteBody:{fontSize:12,color:'#C4BEC9'},
  bubbleFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 24 },
  replyAction: { fontSize: 11, fontWeight: '600', color: '#507eaf', paddingVertical: 3 },
  composerWrapper:{backgroundColor:'#15161C',borderTopWidth:1,borderColor:'#292A36'},
  composerReply:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingTop:10,paddingBottom:9,gap:12,backgroundColor:'#322B3C'},
  replyUnavailable200:{backgroundColor:'#48323A',borderTopWidth:1,borderTopColor:'#80505B'},
  composerReplyText:{flex:1,borderLeftWidth:3,borderLeftColor:'#C4A4FF',paddingLeft:10},
  composerReplyTap264:{minHeight:48,justifyContent:'center',paddingVertical:5},
  composerReplyDisabled264:{opacity:0.8},
  composerReplyName:{fontSize:12,color:'#EDD9FF',fontWeight:'900'},
  composerReplyBody:{fontSize:12,color:'#C2B4C8'},
  cancelReply: { padding: 8 }, cancelReplyText: { fontSize: 16, color: '#687b93' },
  time:{alignSelf:'flex-end',color:'#A9ABB5',fontSize:10},
  ownTime:{color:'#E7DDF2'},
  jumpButton:{alignSelf:'center',minHeight:44,paddingHorizontal:16,paddingVertical:10,borderRadius:99,backgroundColor:'#393442',marginBottom:6,justifyContent:'center'},
  jumpText:{color:'#E4D2FF',fontWeight:'800',fontSize:12},
  composer:{flexDirection:'row',alignItems:'flex-end',paddingHorizontal:11,paddingVertical:10,gap:9,backgroundColor:'#15161C'},
  messageInput:{flex:1,minWidth:0,minHeight:48,maxHeight:140,borderWidth:1,borderColor:'#3B3E4D',borderRadius:24,paddingHorizontal:16,paddingVertical:11,color:'#F9F8FF',backgroundColor:'#23252E',fontSize:15},
  inputFocused135:{borderColor:'#8581FF',backgroundColor:'#292B39'},
  composerLimitHint130:{fontSize:11,color:AM108.muted,
    textAlign:'right',paddingHorizontal:14,paddingBottom:5},
  send:{backgroundColor:'#7677FF',minWidth:48,minHeight:48,borderRadius:24,paddingHorizontal:10,alignItems:'center',justifyContent:'center'},
  sendDisabled:{backgroundColor:'#4F4D56'},
  sendText:{color:'#FFFFFF',fontWeight:'900',fontSize:21},
  failedMessageAction: { alignSelf: 'flex-end', paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: '#3C2831', borderRadius: 10 },
  failedMessageText: { color: '#FFBBC4', fontSize: 12, fontWeight: '700' },
  memberScroll: { flex: 1, backgroundColor: '#f7f9fc' },
  memberContent: { padding: 15, gap: 10, paddingBottom: 36 },
  memberHeading: { fontSize: 20, fontWeight: '700', color: '#172b4d' },
  memberPager100:{flexDirection:'row',alignItems:'center',gap:8,
    backgroundColor:'#edf5ff',borderRadius:12,padding:7},
  memberPagerButton100:{minHeight:44,flex:1,alignItems:'center',
    justifyContent:'center',borderRadius:9,backgroundColor:'#dcecff',paddingHorizontal:5},
  memberPagerDisabled100:{opacity:0.35},
  memberPagerButtonText100:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  memberPagerCount100:{fontSize:12,color:'#355979',fontWeight:'800',textAlign:'center',
    minWidth:47},
  peopleSearchRow68:{flexDirection:'row',alignItems:'center',gap:8},
  peopleSearchInput68:{flex:1,minHeight:46,borderWidth:1,borderColor:'#d5e2f0',
    borderRadius:11,backgroundColor:'#fff',paddingHorizontal:13,
    color:'#1c304b',fontSize:14},
  peopleClear68:{minHeight:44,justifyContent:'center',
    borderRadius:10,paddingHorizontal:12,backgroundColor:'#eaf2fc'},
  peopleClearText68:{color:'#1769c2',fontSize:12,fontWeight:'800'},
  peopleFilters68:{flexDirection:'row',gap:7,flexWrap:'wrap'},
  peopleFilter68:{minHeight:44,flexGrow:1,alignItems:'center',
    justifyContent:'center',backgroundColor:'#eef3fa',
    borderRadius:11,paddingHorizontal:10},
  peopleFilterActive68:{backgroundColor:'#1769c2'},
  peopleFilterText68:{fontSize:12,fontWeight:'800',color:'#476a8c'},
  peopleFilterActiveText68:{color:'#fff'},
  peopleCount68:{fontSize:12,color:'#617993',fontWeight:'600'},
  peopleEmpty68:{alignItems:'flex-start',gap:10,paddingVertical:12},
  memberSubtitle: { color: '#5c7088', fontSize: 12 },
  memberError: { color: '#9f2d2d', fontSize: 13 },
  memberRetry: { alignSelf: 'flex-start', backgroundColor: '#e0eefd', borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 10 },
  memberRetryText: { color: '#1769c2', fontWeight: '700' },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e1e8f2',
    borderRadius: 12, padding: 11 },
  memberAvatar: { height: 42, width: 42, borderRadius: 21, backgroundColor: '#dfeafb',
    alignItems: 'center', justifyContent: 'center' },
  memberInitial: { color: '#1769c2', fontSize: 18, fontWeight: '700' },
  memberDetails: { flex: 1, gap: 3 },
  memberName: { fontSize: 15, fontWeight: '600', color: '#172b4d' },
  memberRole: { color: '#687b93', fontSize: 12 },
  memberArrow: { color: '#7c90ab', fontSize: 23 },
  closed:{backgroundColor:'#202126',padding:18,alignItems:'center',gap:10},
  closedText:{textAlign:'center',color:'#B8B8C0'},
  chatRetry242:{minHeight:44,minWidth:180,paddingHorizontal:18,borderRadius:14,
    backgroundColor:'#34385B',justifyContent:'center',alignItems:'center'},
  chatRetryText242:{color:'#E9E9FF',fontSize:13,fontWeight:'800'},
});
