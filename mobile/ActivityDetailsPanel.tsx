import React from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { TILE_URL } from './mapTiles';
import { displayEventTime } from './timeUI';
import { buildActivityInvitation, canShareActivity } from './activityShare';
import { activityAvailability, canJoinActivity, canShowChat, isJoinedToActivity } from './activityDetails';
import { directionsUrlForActivity } from './activityDirections';
import { calendarDraftUrlForActivity } from './activityCalendar';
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
  isFavorite: boolean;
  favoriteBusy: boolean;
  onToggleFavorite: () => void;
  onOpenChat: () => void;
};

/** Activity Details v19.0: safe native sharing with no fake deep link or private data. */
export default function ActivityDetailsPanel({
  activity, membership, membershipReady, token, userId, chat, unreadCount,
  busy, connectionError, backLabel, onBack, onJoinLeave,
  isFavorite,favoriteBusy,onToggleFavorite,onOpenChat,
}: Props) {
  const joined = isJoinedToActivity(membership);
  const organizer = !!userId && activity.organizer_id === userId;
  const canJoin = canJoinActivity(activity, Date.now());
  const chatAvailable = canShowChat(joined, organizer, chat !== null);
  const directionsUrl = directionsUrlForActivity(activity);
  const hasCoordinates = directionsUrl !== null;
  const calendarUrl = calendarDraftUrlForActivity(activity);

  // Directions v26.0: open a third-party maps destination only after a deliberate tap.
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
        <View style={styles.badgeRow}>
          <Text style={styles.category}>{activity.category}</Text>
          <Text style={styles.availability}>{activityAvailability(activity, Date.now())}</Text>
        </View>
        <Text accessibilityRole="header" style={styles.title}>{activity.title}</Text>
        <Text style={styles.locationSummary}>📍 {activity.location_name}</Text>
      </View>

      {canShareActivity(activity, Date.now()) && <Pressable
        accessibilityRole="button" accessibilityLabel="Share activity invitation"
        onPress={() => void shareInvitation()} style={styles.inviteButton}>
        <View style={styles.inviteCopy}>
          <Text style={styles.inviteText}>↗ Invite friends</Text>
          <Text style={styles.inviteHint}>Share the activity, time and place</Text>
        </View>
        <Text style={styles.inviteChevron}>›</Text>
      </Pressable>}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>When</Text>
        <Text style={styles.label}>Starts</Text>
        <Text style={styles.value}>{displayEventTime(activity.start_at)}</Text>
        <View style={styles.separator} />
        <Text style={styles.label}>Ends</Text>
        <Text style={styles.value}>{displayEventTime(activity.end_at)}</Text>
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
        {!token ? <Text style={styles.secondary}>Sign in to join this activity.</Text>
          : !userId || !membershipReady ? <View style={styles.loadingRow}>
              <ActivityIndicator size="small" />
              <Text style={styles.secondary}>Checking your participation…</Text>
            </View>
          : organizer ? <Text style={styles.statusGood}>You organize this activity.</Text>
          : joined ? <>
              <Text style={styles.statusGood}>You're attending this activity.</Text>
              {membership?.attendance_status === 'CHECKED_IN' && membership.checked_in_at ?
                <Text style={styles.secondary}>Arrival confirmed · {membership.check_in_method ?? 'MANUAL'} · {displayEventTime(membership.checked_in_at)}</Text>
                : activity.attendance_enabled ? <Text style={styles.secondary}>Arrival not yet confirmed.</Text> : null}
            </>
          : <Text style={styles.secondary}>
              {canJoin ? 'Join to meet the group and access its chat.' : 'Joining is not available for this activity.'}
            </Text>}
      </View>

      {!!connectionError && <Text style={styles.error}>{connectionError}</Text>}
    </ScrollView>

    <View style={styles.actions}>
      {!!token && !!userId && membershipReady && !organizer &&
        <Pressable accessibilityRole="button" accessibilityLabel={joined ? 'Leave activity' : 'Join activity'}
          onPress={onJoinLeave} disabled={busy || (!joined && !canJoin)}
          style={[styles.primaryButton, (busy || (!joined && !canJoin)) && styles.disabledButton]}>
          <Text style={styles.primaryText}>{busy ? 'Working…' : joined ? 'Leave activity' : 'Join activity'}</Text>
        </Pressable>}
      {!!token && !!userId && chatAvailable &&
        <Pressable accessibilityRole="button" accessibilityLabel="Open activity chat"
          onPress={onOpenChat} disabled={busy} style={[styles.chatButton, busy && styles.disabledButton]}>
          <Text style={styles.chatText}>Open group chat{unreadCount > 0 ? ` · ${unreadCount} new` : ''}</Text>
          <Text style={styles.chatHint}>{chat?.status === 'READ_ONLY' ? 'Read only' : '›'}</Text>
        </Pressable>}
      {!token && <Text style={styles.signInHint}>Return to Explore to sign in.</Text>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f7f9fc' },
  navigation: { paddingHorizontal: 16, paddingVertical: 13, flexDirection: 'row', gap: 14,
    alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e9f2' },
  back: { paddingVertical: 7, paddingRight: 5 },
  backText: { color: '#1769c2', fontWeight: '700', fontSize: 13 },
  navigationTitle: { color: '#192c46', fontSize: 16, fontWeight: '700', flex: 1 },
  favoriteButton:{paddingHorizontal:12,paddingVertical:9,borderRadius:10,backgroundColor:'#eaf3ff'},
  favoriteButtonText:{fontSize:12,fontWeight:'800',color:'#226eae'},
  scroll: { flex: 1 },
  content: { padding: 16, gap: 15, paddingBottom: 26 },
  hero: { backgroundColor: '#fff', borderRadius: 17, padding: 19, gap: 11 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  category: { color: '#1769c2', fontSize: 12, fontWeight: '700',
    backgroundColor: '#eaf3ff', paddingHorizontal: 11, paddingVertical: 6, overflow: 'hidden', borderRadius: 14 },
  availability: { color: '#54677e', fontSize: 12, fontWeight: '600' },
  title: { fontSize: 26, fontWeight: '800', color: '#1c2f49', lineHeight: 33 },
  locationSummary: { fontSize: 14, color: '#52647a' },
  inviteButton: { backgroundColor: '#eaf3ff', borderRadius: 15, paddingHorizontal: 17,
    paddingVertical: 13, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 },
  inviteCopy: { flex: 1, gap: 4 },
  inviteText: { color: '#1769c2', fontWeight: '800', fontSize: 15 },
  inviteHint: { color: '#516c8f', fontSize: 12 },
  inviteChevron: { color: '#1769c2', fontSize: 26 },
  calendarButton: { marginTop: 8, minHeight: 46, paddingHorizontal: 13,
    borderRadius: 11, backgroundColor: '#eef5ff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calendarText: { color: '#1769c2', fontSize: 13, fontWeight: '800' },
  calendarChevron: { color: '#1769c2', fontSize: 23 },
  calendarHint: { color: '#617893', fontSize: 11 },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 17, gap: 9 },
  cardTitle: { color: '#233853', fontSize: 16, fontWeight: '700', marginBottom: 3 },
  label: { fontSize: 11, color: '#7a8ba0', fontWeight: '600' },
  value: { fontSize: 15, fontWeight: '600', color: '#293e57' },
  separator: { height: 1, backgroundColor: '#e6ecf4', marginVertical: 4 },
  description: { fontSize: 14, lineHeight: 22, color: '#32465e' },
  secondary: { color: '#5c718a', fontSize: 13, lineHeight: 20 },
  statusGood: { color: '#176944', fontSize: 14, fontWeight: '700' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  map: { height: 185, width: '100%', borderRadius: 12, marginTop: 4 },
  attribution: { fontSize: 10, color: '#64758a' },
  directionsButton: { minHeight: 47, marginTop: 5, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, backgroundColor: '#eaf3ff', borderRadius: 11 },
  directionsText: { color: '#1769c2', fontSize: 14, fontWeight: '800' },
  directionsArrow: { color: '#1769c2', fontSize: 23 },
  directionsHint: { color: '#617893', fontSize: 11 },
  error: { color: '#a12c2c', fontSize: 13, padding: 10 },
  actions: { backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14,
    gap: 9, borderTopWidth: 1, borderTopColor: '#e0e9f2' },
  primaryButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center',
    borderRadius: 13, backgroundColor: '#1769c2', padding: 12 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  disabledButton: { opacity: 0.45 },
  chatButton: { minHeight: 48, backgroundColor: '#eef5ff', borderRadius: 13, paddingHorizontal: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chatText: { color: '#1769c2', fontWeight: '700', fontSize: 14, flex: 1 },
  chatHint: { color: '#4775a8', fontWeight: '700', fontSize: 13 },
  signInHint: { color: '#60728a', fontSize: 13, textAlign: 'center' },
});
