import {NIGHT334} from './activityMapTheme108';
import React,{useEffect,useState} from 'react';
import {AM108,activityCategoryVisual108} from './activityMapTheme108';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { TILE_URL } from './mapTiles';
import { displayEventTime } from './timeUI';
import { buildActivityInvitation, canShareActivity } from './activityShare';
import { activityAvailability, canJoinActivity, canLeaveActivity, canShowChat, isJoinedToActivity } from './activityDetails';
import {chatWindowOpen119} from './chatWindow119';
import { activityJoinJourney } from './activityJoinJourney39';
import { activityOverview66 } from './activityOverview66';
import { activityJoinReadiness96 } from './activityJoinReadiness96';
import { postJoinChat97 } from './postJoinChat97';
import { directionsUrlForActivity } from './activityDirections';
import { calendarDraftUrlForActivity } from './activityCalendar';
import ActivityInvitePicker70 from './ActivityInvitePicker70';
import type {DirectPeer} from './directMessages';
import type { ActivityDetailData, ParticipationDetailData } from './activityDetails';

type ChatPreview = { status: 'ACTIVE' | 'READ_ONLY'; closes_at: string };
type Props = {
  activity: ActivityDetailData;
  membership: ParticipationDetailData | null;
  membershipReady: boolean;
  token?: string;
  userId?: string;
  chat: ChatPreview | null;
  unreadCount: number;
  busy: boolean;
  connectionError?: string;
  backLabel: string;
  onBack: () => void;
  onJoinLeave: () => void;
  onLeaveConfirmed: (activityId: string) => void;
  isFavorite: boolean;
  favoriteBusy: boolean;
  onToggleFavorite: () => void;
  onOpenChat: () => void;
  onOpenMyEvents97?: () => void;
  onOpenMembers67?: () => void;
  onInviteFriend70?: (peer:DirectPeer)=>void;
};

/** Activity Details v19.0: safe native sharing with no fake deep link or private data. */
export default function ActivityDetailsPanel({
  activity, membership, membershipReady, token, userId, chat, unreadCount,
  busy, connectionError, backLabel, onBack, onJoinLeave, onLeaveConfirmed,
  isFavorite,favoriteBusy,onToggleFavorite,onOpenChat,onOpenMyEvents97,onOpenMembers67,onInviteFriend70,
}: Props) {
  const [invitePicker70,setInvitePicker70]=useState(false);
  // Refresh eligibility while the details screen stays open. Server checks
  // remain authoritative and action handlers recheck the wall clock.
  const [clock307,setClock307]=useState(Date.now);
  useEffect(()=>{
    setClock307(Date.now());
    const timer=setInterval(()=>setClock307(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[activity.id]);
  const joined = isJoinedToActivity(membership);
  const organizer = !!userId && activity.organizer_id === userId;
  const canJoin = canJoinActivity(activity, clock307);
  const canLeave = canLeaveActivity(activity, clock307);
  const chatWindowOpen300 = chatWindowOpen119(activity, clock307);
  const chatAvailable = canShowChat(joined, organizer, chat?.status==='ACTIVE') && chatWindowOpen300;
  // Joining Journey v39.0: only verified membership can claim attendance.
  const journey = activityJoinJourney(activity, membership, membershipReady,
    !!token, organizer, clock307);
  const overview66 = activityOverview66(activity,journey.status,clock307);
  const readiness96 = activityJoinReadiness96(activity,journey,busy,clock307);
  const postJoin97 = postJoinChat97(activity.id,membership,membershipReady,
    !!token&&!!userId,organizer,chatAvailable?chat:null,busy);
  const directionsUrl = directionsUrlForActivity(activity);
  const hasCoordinates = directionsUrl !== null;
  const calendarUrl = calendarDraftUrlForActivity(activity);
  const categoryVisual110=activityCategoryVisual108(activity.category);
  const registrationLabel110=activityAvailability(activity,clock307);

  // Directions v26.0: open a third-party maps destination only after a deliberate tap.
  function openCurrentChat307(){
    if(!token||!userId||busy||!chatAvailable||!chatWindowOpen119(activity,Date.now()))return;
    onOpenChat();
  }
  async function openDirections() {
    const url = directionsUrlForActivity(activity);
    if (!url) {
      Alert.alert('Map unavailable', 'This activity has no valid destination coordinates.');
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open maps', 'Please try again or use another maps app.');
    }
  }

  // Calendar v27.0: opens a prefilled external form; saving requires user review.
  async function openCalendarDraft() {
    const url = calendarDraftUrlForActivity(activity, Date.now());
    if (!url) {
      Alert.alert('Calendar unavailable', 'This activity has no valid future calendar time.');
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open calendar', 'Please try again in your browser.');
    }
  }

  function joinOrConfirmLeave() {
    if (busy || !token || !userId || !membershipReady || organizer) return;
    if (!joined) {
      if (!canJoinActivity(activity, Date.now())) {
        Alert.alert('Registration unavailable', 'This event is no longer accepting participants.');
        return;
      }
      onJoinLeave();
      return;
    }
    if (!canLeaveActivity(activity, Date.now())) {
      Alert.alert('Leaving unavailable', 'You can leave an active event only before it starts.');
      return;
    }
    Alert.alert('Leave this activity?',
      'You will leave the participant list and lose member-only access. Rejoining depends on registration availability.',
      [{ text: 'Stay joined', style: 'cancel' },
        { text: 'Leave activity', style: 'destructive',
          onPress: () => onLeaveConfirmed(activity.id) }]);
  }

  async function shareInvitation() {
    // Recheck at tap time; event validity may change while the screen is open.
    if (!canShareActivity(activity, Date.now())) {
      Alert.alert('Activity unavailable', 'This activity can no longer be shared.');
      return;
    }
    try {
      await Share.share({ title: 'ActivityMap invitation',
        message: buildActivityInvitation(activity, Date.now()) });
      // The native dialog can be dismissed. Do not claim an invitation was sent.
    } catch {
      Alert.alert('Could not share', 'Try opening the share sheet again.');
    }
  }

  return <View style={styles.root}>
    <View style={styles.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel}
        onPress={onBack} style={styles.back}>
        <Text style={styles.backText}>‹ {backLabel}</Text>
      </Pressable>
      <Text style={styles.navigationTitle}>Activity details</Text>
      {!!token&&!!userId&&<Pressable accessibilityRole="button"
        accessibilityLabel={isFavorite?'Remove activity from favorites':'Save activity to favorites'}
        accessibilityState={{disabled:favoriteBusy}}
        onPress={onToggleFavorite} disabled={favoriteBusy}
        style={[styles.favoriteButton,favoriteBusy&&styles.disabledButton]}>
        <Text style={styles.favoriteButtonText}>{isFavorite?'★ Saved':'☆ Save'}</Text>
      </Pressable>}
    </View>

    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <View style={styles.heroFeature110}>
          <View pointerEvents="none" style={styles.heroOrbit110}/>
          <View pointerEvents="none" style={styles.heroOrbitSmall110}/>
          <View style={styles.heroEyebrow110}>
            <Text style={styles.heroEyebrowText110}>ACTIVITYMAP  /  EXPERIENCE</Text>
            <Text style={styles.heroEyebrowMark110}>✦</Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.categoryBadge110,{backgroundColor:categoryVisual110.tint}]}>
              <Text style={styles.categoryEmoji110}>{categoryVisual110.symbol}</Text>
              <Text numberOfLines={1} style={[styles.category,{color:categoryVisual110.accent}]}>{activity.category}</Text>
            </View>
            <Text style={[styles.availability,canJoin&&styles.availabilityOpen110]}>
              {registrationLabel110}
            </Text>
          </View>
          <Text accessibilityRole="header" style={styles.title}>{activity.title}</Text>
          <Text style={styles.locationSummary}>⌖  {activity.location_name}</Text>
        </View>

        <View style={styles.overviewGrid66}>
          <View style={styles.overviewDate66}>
            <Text style={styles.overviewLabel66}>WHEN</Text>
            <Text style={styles.overviewPrimary66}>{overview66.dateLabel}</Text>
            <Text style={styles.overviewSecondary66}>{overview66.timeLabel}</Text>
          </View>
          <View style={styles.overviewDuration66}>
            <Text style={styles.overviewLabel66}>DURATION</Text>
            <Text style={styles.overviewPrimary66}>{overview66.durationLabel}</Text>
            <Text style={styles.overviewSecondary66}>{overview66.phaseLabel}</Text>
          </View>
        </View>
        <View style={styles.overviewStatus66}>
          <View style={styles.participationPill66}>
            <Text style={styles.participationText66}>{overview66.participationLabel}</Text>
          </View>
          <Text style={styles.overviewCapacity66}>{overview66.capacityLabel}</Text>
          {!!token && !!userId && membershipReady && chatAvailable &&
            onOpenMembers67 && <Pressable accessibilityRole="button"
              accessibilityLabel="View event participants"
              accessibilityHint="Opens the server-authorized group member directory"
              disabled={busy}
              onPress={onOpenMembers67}
              style={[styles.peopleShortcut67,busy&&styles.disabledButton]}>
              <Text style={styles.peopleText67}>♧ People ›</Text>
            </Pressable>}
        </View>
        {/* v96: explain Join eligibility near the event facts without changing
            the v39 server-verified membership or Join/Leave actions. */}
        <View style={[styles.joinReadiness96,
          readiness96.tone==='ready'&&styles.joinReadinessReady96,
          readiness96.tone==='confirmed'&&styles.joinReadinessConfirmed96,
          readiness96.tone==='warning'&&styles.joinReadinessWarning96]}>
          <Text style={styles.joinReadinessTitle96}>{readiness96.title}</Text>
          <Text style={styles.joinReadinessBody96}>{readiness96.description}</Text>
        </View>
        {/* v97: this shortcut is visible only after server-confirmed membership.
            A missing chat-access response never produces a clickable chat. */}
        {chatWindowOpen300 && postJoin97.kind!=='hidden' && <View style={styles.postJoinCard97}>
          <Text style={styles.postJoinTitle97}>{postJoin97.title}</Text>
          <Text style={styles.postJoinDescription97}>{postJoin97.description}</Text>
          <View style={styles.postJoinActions97}>
            {postJoin97.canOpen && <Pressable accessibilityRole="button"
              accessibilityLabel={postJoin97.buttonLabel ?? 'Open group chat'}
              accessibilityHint="Opens the server-authorized conversation for this activity"
              disabled={busy}
              onPress={openCurrentChat307}
              style={[styles.postJoinChatButton97,busy&&styles.disabledButton]}>
              <Text style={styles.postJoinChatText97}>{postJoin97.buttonLabel} ›</Text>
            </Pressable>}
            {!!onOpenMyEvents97 && <Pressable accessibilityRole="button"
              accessibilityLabel="Go to My Events after joining"
              onPress={onOpenMyEvents97} disabled={busy}
              style={[styles.postJoinMyEventsButton97,busy&&styles.disabledButton]}>
              <Text style={styles.postJoinMyEventsText97}>My Events ›</Text>
            </Pressable>}
          </View>
        </View>}
        <View style={styles.heroShortcuts66}>
          {hasCoordinates && <Pressable accessibilityRole="button"
            accessibilityLabel="Quick directions to activity"
            accessibilityHint="Opens external maps without requesting your location"
            onPress={() => void openDirections()} style={styles.heroShortcut66}>
            <Text style={styles.heroShortcutIcon66}>⌖</Text>
            <Text style={styles.heroShortcutLabel66}>Directions</Text>
          </Pressable>}
          {calendarUrl && <Pressable accessibilityRole="button"
            accessibilityLabel="Quick add to Google Calendar"
            accessibilityHint="Opens an external draft; nothing is saved automatically"
            onPress={() => void openCalendarDraft()} style={styles.heroShortcut66}>
            <Text style={styles.heroShortcutIcon66}>▦</Text>
            <Text style={styles.heroShortcutLabel66}>Calendar</Text>
          </Pressable>}
          {canShareActivity(activity, Date.now()) && <Pressable
            accessibilityRole="button" accessibilityLabel="Share activity invitation"
            accessibilityHint="Opens the system share sheet; no invitation is sent automatically"
            onPress={() => void shareInvitation()} style={styles.heroShortcut66}>
            <Text style={styles.heroShortcutIcon66}>↗</Text>
            <Text style={styles.heroShortcutLabel66}>Share invite</Text>
          </Pressable>}
          {canShareActivity(activity,Date.now()) && !!token && !!userId &&
            onInviteFriend70 && <Pressable accessibilityRole="button"
              accessibilityLabel="Invite an ActivityMap friend"
              accessibilityHint="Choose an accepted friend and review an unsent direct message"
              onPress={()=>setInvitePicker70(true)} style={styles.heroShortcut66}>
              <Text style={styles.heroShortcutIcon66}>✉</Text>
              <Text style={styles.heroShortcutLabel66}>Message friend</Text>
            </Pressable>}
        </View>
        <Text style={styles.heroDisclaimer66}>
          Calendar opens a draft for review · Capacity is not a live attendee count
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>When</Text>
        <Text style={styles.label}>Starts</Text>
        <Text style={styles.value}>{displayEventTime(activity.start_at)}</Text>
        <View style={styles.separator} />
        <Text style={styles.label}>Ends</Text>
        <Text style={styles.value}>{displayEventTime(activity.end_at)}</Text>
        {!!token && !!userId && calendarUrl && <Pressable accessibilityRole="button"
          accessibilityLabel={isFavorite ? 'Remove planned activity from My Calendar' : 'Add activity to My Calendar'}
          accessibilityState={{disabled:favoriteBusy}}
          disabled={favoriteBusy} onPress={onToggleFavorite}
          style={[styles.calendarButton,favoriteBusy&&styles.disabledButton]}>
          <Text style={styles.calendarText}>
            {isFavorite?'✓ Saved in My Calendar':'▦ Add to My Calendar'}
          </Text>
          <Text style={styles.calendarChevron}>›</Text>
        </Pressable>}
        {!!token && !!userId && calendarUrl && <Text style={styles.calendarHint}>
          Saving a plan also adds it to Favorites; joining is a separate action.
        </Text>}
        {calendarUrl && <Pressable accessibilityRole="button"
          accessibilityLabel="Add activity to Google Calendar"
          accessibilityHint="Opens a Google Calendar draft for review; it does not save automatically"
          onPress={() => void openCalendarDraft()} style={styles.calendarButton}>
          <Text style={styles.calendarText}>▦ Add to Google Calendar</Text>
          <Text style={styles.calendarChevron}>›</Text>
        </Pressable>}
        {calendarUrl && <Text style={styles.calendarHint}>
          Opens Google Calendar · review and save there
        </Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>About this activity</Text>
        <Text style={styles.description}>{activity.description?.trim() || 'No description provided.'}</Text>
        <View style={styles.separator} />
        <Text style={styles.secondary}>Capacity: {activity.capacity ?? 'No limit'}</Text>
        <Text style={styles.secondary}>
          {activity.attendance_enabled ? 'Organizer may confirm your arrival at the event.' : 'No check-in required for this activity.'}
        </Text>
      </View>

      {hasCoordinates && <View style={styles.card}>
        <Text style={styles.cardTitle}>Where</Text>
        <Text style={styles.secondary}>{activity.location_name}</Text>
        <MapView
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={styles.map}
          mapType={Platform.OS === 'android' && TILE_URL ? 'none' : 'standard'}
          initialRegion={{ latitude: activity.latitude, longitude: activity.longitude, latitudeDelta: 0.015, longitudeDelta: 0.015 }}
          scrollEnabled={false} zoomEnabled={false} rotateEnabled={false} pitchEnabled={false}>
          {TILE_URL && <UrlTile urlTemplate={TILE_URL} tileSize={256} />}
          <Marker coordinate={{ latitude: activity.latitude, longitude: activity.longitude }}
            title={activity.title} description={activity.location_name} />
        </MapView>
        {!!TILE_URL && <Text style={styles.attribution}>© OpenStreetMap contributors · Map tiles by configured provider</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Get directions to activity"
          accessibilityHint="Opens external maps with the activity destination"
          onPress={() => void openDirections()} style={styles.directionsButton}>
          <Text style={styles.directionsText}>↗ Get directions</Text>
          <Text style={styles.directionsArrow}>›</Text>
        </Pressable>
        <Text style={styles.directionsHint}>Opens an external maps app · choose your route there</Text>
      </View>}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your participation</Text>
        <View style={[styles.joinJourneyCard,
          journey.status === 'joined' && styles.joinJourneyConfirmed]}>
          <Text style={[styles.joinJourneyTitle,
            journey.status === 'joined' && styles.statusGood]}>
            {journey.status === 'joined' ? '✓ ' : ''}{journey.title}
          </Text>
          <Text style={styles.secondary}>{journey.explanation}</Text>
          {!token && <Text style={styles.secondary}>Sign in to join this activity.</Text>}
          {!!token && (!userId || !membershipReady) &&
            <View style={styles.loadingRow}>
              <ActivityIndicator color={NIGHT334.accent} size="small" />
              <Text style={styles.secondary}>Checking your participation…</Text>
            </View>}
          {journey.status === 'available' && <View style={styles.joinSteps}>
            <Text style={styles.joinStep}>1 · Review the activity details and meeting place</Text>
            <Text style={styles.joinStep}>2 · Join — the server confirms registration</Text>
            <Text style={styles.joinStep}>3 · Open the group chat after membership is verified</Text>
          </View>}
          {journey.status === 'joined' && <>
            <Text style={styles.joinChatStatus}>
              {!chatWindowOpen300 ? 'Event chat is closed.' : chatAvailable ?
                '✓ Group chat available — open below' : 'Group chat access is being checked.'}
            </Text>
            {membership?.attendance_status === 'CHECKED_IN' && membership.checked_in_at ?
              <Text style={styles.secondary}>Arrival confirmed · {membership.check_in_method ?? 'MANUAL'} · {displayEventTime(membership.checked_in_at)}</Text>
              : activity.attendance_enabled ? <Text style={styles.secondary}>Arrival not yet confirmed.</Text> : null}
          </>}
        </View>
        <Text style={styles.joinDisclosure}>Open registration does not guarantee available capacity.</Text>
      </View>

      {!!connectionError && <Text style={styles.error}>{connectionError}</Text>}
    </ScrollView>
    {invitePicker70 && !!token && !!userId && onInviteFriend70 &&
      <ActivityInvitePicker70 key={userId+':'+activity.id}
        token={token} onClose={()=>setInvitePicker70(false)}
        onChoose={peer=>{
          if(!canShareActivity(activity,Date.now())){
            setInvitePicker70(false);
            Alert.alert('Activity unavailable','This event can no longer be shared.');
            return;
          }
          setInvitePicker70(false);
          onInviteFriend70(peer);
        }}/>}


    <View style={styles.actions}>
      <View style={styles.actionHeading110}>
        <View style={styles.actionHeadingCopy110}>
          <Text style={styles.actionEyebrow110}>YOUR NEXT MOVE</Text>
          <Text style={styles.actionHeadline110}>
            {membershipReady&&joined?'You’re on the list':organizer?'Your activity':'Make it happen'}
          </Text>
        </View>
        <View style={styles.actionAccent110}/>
      </View>
      {!!token && !!userId && chatAvailable &&
        <Pressable accessibilityRole="button" accessibilityLabel="Open activity chat"
          onPress={openCurrentChat307} disabled={busy} style={[styles.chatButton, busy && styles.disabledButton]}>
          <Text style={styles.chatText}>Open group chat{unreadCount > 0 ? ` · ${unreadCount} new` : ''}</Text>
          <Text style={styles.chatHint}>›</Text>
        </Pressable>}
      {!!token && !!userId && membershipReady && !organizer &&
        <Pressable accessibilityRole="button" accessibilityLabel={joined ? 'Leave activity' : 'Join activity'}
          onPress={joinOrConfirmLeave} disabled={busy || (joined ? !canLeave : !canJoin)}
          style={[styles.primaryButton, joined && styles.leaveSecondaryButton,
            (busy || (joined ? !canLeave : !canJoin)) && styles.disabledButton]}>
          <Text style={[styles.primaryText, joined && styles.leaveSecondaryText]}>
            {busy ? 'Working…' : joined ? 'Leave activity' : 'Join activity'}
          </Text>
        </Pressable>}
      {!!token && !!userId && <Text accessibilityLiveRegion="polite"
        style={styles.joinFooterHint96}>{readiness96.footerHint}</Text>}
      {!token && <Text style={styles.signInHint}>Return to Explore to sign in.</Text>}
    </View>
  </View>;
}

const baseStyles338=StyleSheet.create({
  root:{flex:1,backgroundColor:AM108.canvas},
  navigation:{paddingHorizontal:16,paddingVertical:12,flexDirection:'row',gap:10,
    alignItems:'center',backgroundColor:AM108.surface,borderBottomWidth:1,
    borderBottomColor:AM108.border},
  back: { minHeight:44,justifyContent:'center',paddingRight:5 },
  backText:{color:AM108.primaryDark,fontWeight:'800',fontSize:13},
  navigationTitle:{color:AM108.ink,fontSize:16,fontWeight:'900',flex:1},
  favoriteButton:{minHeight:44,paddingHorizontal:13,borderRadius:15,
    backgroundColor:AM108.primarySoft,alignItems:'center',justifyContent:'center'},
  favoriteButtonText:{fontSize:12,fontWeight:'900',color:AM108.primaryDark},
  scroll: { flex: 1 },
  content:{padding:AM108.spacing.lg,gap:AM108.spacing.lg,paddingBottom:28},
  hero:{backgroundColor:AM108.surface,borderRadius:24,padding:13,gap:13,
    borderWidth:1,borderColor:AM108.border,overflow:'hidden'},
  heroFeature110:{position:'relative',overflow:'hidden',borderRadius:20,
    backgroundColor:AM108.ink,padding:AM108.spacing.lg,gap:10,minHeight:160},
  heroOrbit110:{position:'absolute',width:176,height:176,borderRadius:90,
    top:-89,right:-64,backgroundColor:AM108.primary,opacity:0.91},
  heroOrbitSmall110:{position:'absolute',width:70,height:70,borderRadius:36,
    top:20,right:21,borderWidth:1,borderColor:AM108.lime,opacity:0.4},
  heroEyebrow110:{flexDirection:'row',justifyContent:'space-between',
    alignItems:'center',gap:8},
  heroEyebrowText110:{fontSize:9,color:'#E0E9FF',letterSpacing:1.2,fontWeight:'900'},
  heroEyebrowMark110:{fontSize:17,color:AM108.lime,fontWeight:'900'},
  categoryBadge110:{flexDirection:'row',alignItems:'center',gap:6,
    borderRadius:99,paddingHorizontal:10,paddingVertical:6},
  categoryEmoji110:{fontSize:16},
  availabilityOpen110:{color:AM108.lime},
  overviewGrid66:{flexDirection:'row',gap:8},
  overviewDate66:{flex:1.35,backgroundColor:'#E9EEFF',
    borderRadius:17,padding:14,gap:6,minWidth:0},
  overviewDuration66:{flex:1,backgroundColor:'#F1F4FA',
    borderRadius:17,padding:14,gap:6,minWidth:0},
  overviewLabel66:{color:AM108.muted,fontSize:10,fontWeight:'900',letterSpacing:.8},
  overviewPrimary66:{color:AM108.ink,fontSize:15,fontWeight:'900'},
  overviewSecondary66:{color:AM108.inkSoft,fontSize:11,lineHeight:17},
  overviewStatus66:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8},
  participationPill66:{backgroundColor:'#e6f5ed',borderRadius:10,
    paddingHorizontal:11,paddingVertical:8},
  participationText66:{color:'#236e4b',fontSize:12,fontWeight:'800'},
  overviewCapacity66:{color:'#566f8b',fontSize:12,fontWeight:'700',flexShrink:1},
  peopleShortcut67:{minHeight:44,borderRadius:11,backgroundColor:'#eaf2fc',
    paddingHorizontal:13,alignItems:'center',justifyContent:'center'},
  peopleText67:{color:'#1769c2',fontSize:12,fontWeight:'800'},
  heroShortcuts66:{flexDirection:'row',flexWrap:'wrap',gap:8},
  heroShortcut66:{flexGrow:1,flexBasis:'46%',minWidth:120,minHeight:56,
    backgroundColor:'#F0F3FA',borderRadius:15,paddingHorizontal:8,
    alignItems:'center',justifyContent:'center',gap:5},
  heroShortcutIcon66:{color:AM108.primary,fontSize:19,fontWeight:'900'},
  heroShortcutLabel66:{color:AM108.primaryDark,fontSize:11,fontWeight:'900'},
  heroDisclaimer66:{color:'#6c7e91',fontSize:10,lineHeight:15},
  joinReadiness96:{padding:11,borderRadius:12,borderWidth:1,
    borderColor:'#e0e9f3',backgroundColor:'#f6f8fc',gap:4},
  joinReadinessReady96:{backgroundColor:'#edf7ff',borderColor:'#cfe5fa'},
  joinReadinessConfirmed96:{backgroundColor:'#edf8f1',borderColor:'#ccead6'},
  joinReadinessWarning96:{backgroundColor:'#fff6ed',borderColor:'#f3e1c8'},
  joinReadinessTitle96:{fontSize:12,fontWeight:'800',color:'#274767'},
  joinReadinessBody96:{fontSize:11,lineHeight:17,color:'#536f88'},
  postJoinCard97:{backgroundColor:'#f1f8ff',borderColor:'#d6e9fa',
    borderWidth:1,borderRadius:12,padding:11,gap:7},
  postJoinTitle97:{fontSize:13,fontWeight:'800',color:'#244f79'},
  postJoinDescription97:{fontSize:11,lineHeight:17,color:'#506d8c'},
  postJoinActions97:{flexDirection:'row',flexWrap:'wrap',gap:8},
  postJoinChatButton97:{flex:1.5,minWidth:138,minHeight:44,justifyContent:'center',
    alignItems:'center',backgroundColor:'#1769c2',borderRadius:10,paddingHorizontal:8},
  postJoinChatText97:{color:'#fff',fontSize:12,fontWeight:'800'},
  postJoinMyEventsButton97:{flex:1,minWidth:99,minHeight:44,justifyContent:'center',
    alignItems:'center',borderRadius:10,backgroundColor:'#dcecff',paddingHorizontal:8},
  postJoinMyEventsText97:{fontSize:12,fontWeight:'800',color:'#1769c2'},
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  category:{fontSize:11,fontWeight:'900',maxWidth:145},
  availability:{color:'#E5EAF6',fontSize:11,fontWeight:'800',flexShrink:1},
  title:{fontSize:29,fontWeight:'900',color:'#FFFFFF',lineHeight:35,
    letterSpacing:-0.55,maxWidth:'100%'},
  locationSummary:{fontSize:13,color:'#D5DFFA',fontWeight:'700',lineHeight:19},
  calendarButton: { marginTop: 8, minHeight: 46, paddingHorizontal: 13,
    borderRadius: 11, backgroundColor: '#eef5ff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calendarText: { color: '#1769c2', fontSize: 13, fontWeight: '800' },
  calendarChevron: { color: '#1769c2', fontSize: 23 },
  calendarHint: { color: '#617893', fontSize: 11 },
  card:{backgroundColor:AM108.surface,borderRadius:22,padding:18,gap:11,
    borderWidth:1,borderColor:AM108.border},
  cardTitle:{color:AM108.ink,fontSize:AM108.type.title,fontWeight:'800',marginBottom:4},
  label: { fontSize: 11, color: '#7a8ba0', fontWeight: '600' },
  value: { fontSize: 15, fontWeight: '600', color: '#293e57' },
  separator: { height: 1, backgroundColor: '#e6ecf4', marginVertical: 4 },
  description: { fontSize: 14, lineHeight: 22, color: '#32465e' },
  secondary: { color: '#5c718a', fontSize: 13, lineHeight: 20 },
  statusGood: { color: '#176944', fontSize: 14, fontWeight: '700' },
  joinJourneyCard: { padding: 14, borderRadius: 12, backgroundColor: '#f4f8ff',
    borderColor: '#e0eafd', borderWidth: 1, gap: 9 },
  joinJourneyConfirmed: { backgroundColor: '#edf9f2', borderColor: '#c5e9d2' },
  joinJourneyTitle: { color: '#253c59', fontSize: 16, fontWeight: '800' },
  joinSteps: { gap: 6, paddingTop: 3 },
  joinStep: { color: '#496683', fontSize: 12, lineHeight: 18 },
  joinChatStatus: { color: '#226749', fontSize: 12, fontWeight: '700', lineHeight: 18 },
  joinDisclosure: { color: '#64768c', fontSize: 11, lineHeight: 16 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  map:{height:210,width:'100%',borderRadius:AM108.radius.button,marginTop:5,overflow:'hidden'},
  attribution: { fontSize: 10, color: '#64758a' },
  directionsButton:{minHeight:48,marginTop:6,flexDirection:'row',
    alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,
    backgroundColor:AM108.primarySoft,borderRadius:15},
  directionsText: { color: '#1769c2', fontSize: 14, fontWeight: '800' },
  directionsArrow: { color: '#1769c2', fontSize: 23 },
  directionsHint: { color: '#617893', fontSize: 11 },
  error: { color: '#a12c2c', fontSize: 13, padding: 10 },
  actions:{backgroundColor:AM108.surface,paddingHorizontal:16,
    paddingTop:12,paddingBottom:14,gap:9,borderTopWidth:1,
    borderTopColor:AM108.border,
    shadowColor:'#182B48',shadowOpacity:0.07,shadowRadius:9,
    shadowOffset:{width:0,height:-3},elevation:5},
  actionHeading110:{flexDirection:'row',justifyContent:'space-between',
    alignItems:'center',gap:12},
  actionHeadingCopy110:{gap:1,flex:1},
  actionEyebrow110:{color:AM108.primary,fontSize:9,fontWeight:'900',letterSpacing:1.2},
  actionHeadline110:{color:AM108.ink,fontSize:16,fontWeight:'900'},
  actionAccent110:{width:29,height:5,borderRadius:4,backgroundColor:AM108.lime},
  primaryButton:{minHeight:52,alignItems:'center',justifyContent:'center',
    borderRadius:17,backgroundColor:AM108.primary,padding:13},
  primaryText:{color:'#FFFFFF',fontWeight:'900',fontSize:15},
  disabledButton: { opacity: 0.45 },
  leaveSecondaryButton:{backgroundColor:'#F1F4FA',borderWidth:1,
    borderColor:AM108.border,minHeight:48},
  leaveSecondaryText: { color: '#52647d' },
  chatButton:{minHeight:50,backgroundColor:AM108.primarySoft,
    borderRadius:17,paddingHorizontal:14,flexDirection:'row',
    alignItems:'center',justifyContent:'space-between',gap:10},
  chatText:{color:AM108.primaryDark,fontWeight:'900',fontSize:14,flex:1},
  chatHint: { color: '#4775a8', fontWeight: '700', fontSize: 13 },
  signInHint: { color: '#60728a', fontSize: 13, textAlign: 'center' },
  joinFooterHint96:{fontSize:12,lineHeight:18,color:AM108.textSecondary,textAlign:'center'},
});

// v338: match the shared night design for details and invitations.
const styles={...baseStyles338,...StyleSheet.create({
  root:{...baseStyles338.root,backgroundColor:NIGHT334.canvas},
  navigation:{...baseStyles338.navigation,backgroundColor:NIGHT334.surface,borderBottomColor:NIGHT334.border},
  backText:{...baseStyles338.backText,color:NIGHT334.accent},
  navigationTitle:{...baseStyles338.navigationTitle,color:NIGHT334.text},
  favoriteButton:{...baseStyles338.favoriteButton,backgroundColor:NIGHT334.control},
  favoriteButtonText:{...baseStyles338.favoriteButtonText,color:NIGHT334.accent},
  hero:{...baseStyles338.hero,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  heroFeature110:{...baseStyles338.heroFeature110,backgroundColor:NIGHT334.surface,minHeight:0,padding:8},
  heroOrbit110:{...baseStyles338.heroOrbit110,backgroundColor:NIGHT334.surface,opacity:0},
  heroOrbitSmall110:{...baseStyles338.heroOrbitSmall110,borderColor:NIGHT334.border,opacity:0},
  heroEyebrowText110:{...baseStyles338.heroEyebrowText110,color:NIGHT334.accent},
  heroEyebrowMark110:{...baseStyles338.heroEyebrowMark110,color:NIGHT334.accent},
  availabilityOpen110:{...baseStyles338.availabilityOpen110,color:NIGHT334.greenText},
  overviewDate66:{...baseStyles338.overviewDate66,backgroundColor:NIGHT334.control},
  overviewDuration66:{...baseStyles338.overviewDuration66,backgroundColor:NIGHT334.control},
  overviewLabel66:{...baseStyles338.overviewLabel66,color:NIGHT334.muted},
  overviewPrimary66:{...baseStyles338.overviewPrimary66,color:NIGHT334.text},
  overviewSecondary66:{...baseStyles338.overviewSecondary66,color:NIGHT334.muted},
  participationPill66:{...baseStyles338.participationPill66,backgroundColor:NIGHT334.greenSurface},
  participationText66:{...baseStyles338.participationText66,color:NIGHT334.greenText},
  overviewCapacity66:{...baseStyles338.overviewCapacity66,color:NIGHT334.muted},
  peopleShortcut67:{...baseStyles338.peopleShortcut67,backgroundColor:NIGHT334.control},
  peopleText67:{...baseStyles338.peopleText67,color:NIGHT334.accent},
  heroShortcut66:{...baseStyles338.heroShortcut66,backgroundColor:NIGHT334.control},
  heroShortcutIcon66:{...baseStyles338.heroShortcutIcon66,color:NIGHT334.accent},
  heroShortcutLabel66:{...baseStyles338.heroShortcutLabel66,color:NIGHT334.accent},
  heroDisclaimer66:{...baseStyles338.heroDisclaimer66,color:NIGHT334.muted},
  joinReadiness96:{...baseStyles338.joinReadiness96,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  joinReadinessReady96:{...baseStyles338.joinReadinessReady96,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.border},
  joinReadinessConfirmed96:{...baseStyles338.joinReadinessConfirmed96,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  joinReadinessWarning96:{...baseStyles338.joinReadinessWarning96,backgroundColor:NIGHT334.notice,borderColor:NIGHT334.border},
  joinReadinessTitle96:{...baseStyles338.joinReadinessTitle96,color:NIGHT334.text},
  joinReadinessBody96:{...baseStyles338.joinReadinessBody96,color:NIGHT334.text},
  postJoinCard97:{...baseStyles338.postJoinCard97,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.border},
  postJoinTitle97:{...baseStyles338.postJoinTitle97,color:NIGHT334.text},
  postJoinDescription97:{...baseStyles338.postJoinDescription97,color:NIGHT334.muted},
  postJoinChatButton97:{...baseStyles338.postJoinChatButton97,backgroundColor:NIGHT334.accent},
  postJoinChatText97:{...baseStyles338.postJoinChatText97,color:NIGHT334.onAccent},
  postJoinMyEventsButton97:{...baseStyles338.postJoinMyEventsButton97,backgroundColor:NIGHT334.control},
  postJoinMyEventsText97:{...baseStyles338.postJoinMyEventsText97,color:NIGHT334.accent},
  availability:{...baseStyles338.availability,color:NIGHT334.muted},
  title:{...baseStyles338.title,color:NIGHT334.text},
  locationSummary:{...baseStyles338.locationSummary,color:NIGHT334.muted},
  calendarButton:{...baseStyles338.calendarButton,backgroundColor:NIGHT334.control},
  calendarText:{...baseStyles338.calendarText,color:NIGHT334.accent},
  calendarChevron:{...baseStyles338.calendarChevron,color:NIGHT334.accent},
  calendarHint:{...baseStyles338.calendarHint,color:NIGHT334.muted},
  card:{...baseStyles338.card,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  cardTitle:{...baseStyles338.cardTitle,color:NIGHT334.text},
  label:{...baseStyles338.label,color:NIGHT334.muted},
  value:{...baseStyles338.value,color:NIGHT334.text},
  separator:{...baseStyles338.separator,backgroundColor:NIGHT334.border},
  description:{...baseStyles338.description,color:NIGHT334.text},
  secondary:{...baseStyles338.secondary,color:NIGHT334.muted},
  statusGood:{...baseStyles338.statusGood,color:NIGHT334.greenText},
  joinJourneyCard:{...baseStyles338.joinJourneyCard,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  joinJourneyConfirmed:{...baseStyles338.joinJourneyConfirmed,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  joinJourneyTitle:{...baseStyles338.joinJourneyTitle,color:NIGHT334.text},
  joinStep:{...baseStyles338.joinStep,color:NIGHT334.muted},
  joinChatStatus:{...baseStyles338.joinChatStatus,color:NIGHT334.greenText},
  joinDisclosure:{...baseStyles338.joinDisclosure,color:NIGHT334.muted},
  attribution:{...baseStyles338.attribution,color:NIGHT334.muted},
  directionsButton:{...baseStyles338.directionsButton,backgroundColor:NIGHT334.control},
  directionsText:{...baseStyles338.directionsText,color:NIGHT334.accent},
  directionsArrow:{...baseStyles338.directionsArrow,color:NIGHT334.accent},
  directionsHint:{...baseStyles338.directionsHint,color:NIGHT334.muted},
  error:{...baseStyles338.error,color:NIGHT334.dangerText},
  actions:{...baseStyles338.actions,backgroundColor:NIGHT334.surface,borderTopColor:NIGHT334.border},
  actionEyebrow110:{...baseStyles338.actionEyebrow110,color:NIGHT334.accent},
  actionHeadline110:{...baseStyles338.actionHeadline110,color:NIGHT334.text},
  actionAccent110:{...baseStyles338.actionAccent110,backgroundColor:NIGHT334.accent},
  primaryButton:{...baseStyles338.primaryButton,backgroundColor:NIGHT334.accent},
  primaryText:{...baseStyles338.primaryText,color:NIGHT334.onAccent},
  leaveSecondaryButton:{...baseStyles338.leaveSecondaryButton,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border},
  leaveSecondaryText:{...baseStyles338.leaveSecondaryText,color:NIGHT334.text},
  chatButton:{...baseStyles338.chatButton,backgroundColor:NIGHT334.control},
  chatText:{...baseStyles338.chatText,color:NIGHT334.accent},
  chatHint:{...baseStyles338.chatHint,color:NIGHT334.accent},
  signInHint:{...baseStyles338.signInHint,color:NIGHT334.muted},
  joinFooterHint96:{...baseStyles338.joinFooterHint96,color:NIGHT334.muted},
})};
