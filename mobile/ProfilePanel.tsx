import React, { useEffect, useRef, useState } from 'react';
import {ProfileWriteGate318} from './profileWriteGate318';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import MyRfidCard306 from './MyRfidCard306';
import { ActivityIndicator, Image, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { BASE_URL } from './api';
import FriendsPanel from './FriendsPanel';
import type { DirectPeer } from './directMessages';
import { displayEventTime } from './timeUI';
import { profileInitial } from './profileSummary';
import type { ProfileActivity } from './profileSummary';
import { normalizeBio, validateBio } from './socialProfile';
import type { SocialProfile, SocialProfileUpdate } from './socialProfile';
import { hasAvatar } from './socialProfile';

type Props = {
  email: string;
  displayName?: string | null;
  username?: string | null;
  userId?: string;
  activeEvents: number;
  checkedInEvents: number;
  upcomingEvents: number;
  nextEvent?: ProfileActivity | null;
  onOpenMyEvents: () => void;
  onExplore: () => void;
  onSignOut: () => void;
  onSwitchAccount: () => void;
  onSaveName: (displayName: string) => Promise<void>;
  onSaveUsername: (username: string) => Promise<void>;
  socialProfile: SocialProfile | null;
  onSaveSocial: (profile: SocialProfileUpdate) => Promise<void>;
  authToken?: string;
  onUploadAvatar: (base64: string) => Promise<void>;
  onDeleteAvatar: () => Promise<void>;
  onOpenDirectMessage: (peer: DirectPeer) => void;
  incomingRequests?: number | null;
  onFriendsChanged?: () => void;
  onScrollToRequests?: (sectionY: number) => void;
};

export default function ProfilePanel({ email, displayName, userId, activeEvents, checkedInEvents,
  upcomingEvents, nextEvent, onOpenMyEvents, onExplore,
  onSignOut, onSwitchAccount, onSaveName, username, onSaveUsername,
  socialProfile, onSaveSocial, authToken, onUploadAvatar, onDeleteAvatar,
  onOpenDirectMessage, incomingRequests = null, onFriendsChanged,
  onScrollToRequests }: Props) {
  const [editing, setEditing] = useState(false);
  const [friendRequestsFocusTick, setFriendRequestsFocusTick] = useState(0);
  const [friendSectionY, setFriendSectionY] = useState<number | null>(null);
  const [editingBio, setEditingBio] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [bioDraft, setBioDraft] = useState('');
  const [shareDraft, setShareDraft] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [bioError, setBioError] = useState('');
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleDraft, setHandleDraft] = useState('');
  const [handleError, setHandleError] = useState('');
  const [savingHandle, setSavingHandle] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const preferredName = displayName?.trim() || '';
  const photoGate318=useRef(new ProfileWriteGate318());
  const [socialBusy318,setSocialBusy318]=useState(false);
  const latestProfile318=useRef(socialProfile);latestProfile318.current=socialProfile;
  useEffect(()=>()=>{photoGate318.current.invalidate();},[]);
  function beginSocial318(){
    if(!userId||!authToken||!latestProfile318.current)return null;
    const ticket=photoGate318.current.acquire(0);
    if(ticket)setSocialBusy318(true);
    return ticket;
  }
  function finishSocial318(ticket:object){
    if(photoGate318.current.release(ticket))setSocialBusy318(false);
  }

  function closeAccountSettings329(){
    if(saving||savingHandle)return;
    setAccountSettingsOpen(false);setEditing(false);setEditingHandle(false);
    setError('');setHandleError('');
  }

  function startEditing() {
    setDraft(preferredName);
    setError('');
    setEditing(true);
  }

  async function save() {
    const value = draft.trim();
    if (!value || value.length > 80 || Array.from(value).some(c => /[\p{C}]/u.test(c))) {
      setError('Enter a name of 1–80 characters without control characters.');
      return;
    }
    setSaving(true); setError('');
    try {
      await onSaveName(value);
      setEditing(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save display name.');
    } finally { setSaving(false); }
  }
  async function saveHandle() {
    const value = handleDraft.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z][a-z0-9_]{2,29}$/.test(value)) {
      setHandleError('Use 3–30 letters, numbers or underscores. Start with a letter.');
      return;
    }
    setSavingHandle(true); setHandleError('');
    try { await onSaveUsername(value); setEditingHandle(false); }
    catch (reason) { setHandleError(reason instanceof Error ? reason.message : 'Username unavailable.'); }
    finally { setSavingHandle(false); }
  }
  async function chooseProfilePhoto() {
    const ticket=beginSocial318();if(!ticket)return;
    setPhotoBusy(true); setPhotoError('');
    try {
      // iOS system photo picker supports limited-library choice, without
      // requesting access to the entire personal photo library.
      const chosen = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1],
        quality: 0.75, base64: true, exif: false,
      });
      if (!photoGate318.current.owns(ticket)||chosen.canceled || !chosen.assets?.[0]) return;
      const asset = chosen.assets[0];
      // fileSize may describe the original iPhone HEIC, not the cropped
      // JPEG returned as base64. Validate the actual upload bytes instead.
      if (!asset.base64 || asset.base64.length > 2400000) {
        throw new Error('This photo is too large. Try another picture.');
      }
      await onUploadAvatar(asset.base64);
    } catch (reason) {
      if(photoGate318.current.owns(ticket))setPhotoError(reason instanceof Error ? reason.message : 'Could not upload photo.');
    } finally { if(photoGate318.current.owns(ticket))setPhotoBusy(false);finishSocial318(ticket); }
  }

  async function removeProfilePhoto() {
    const ticket=beginSocial318();if(!ticket)return;
    setPhotoBusy(true); setPhotoError('');
    try { await onDeleteAvatar(); }
    catch (reason) { if(photoGate318.current.owns(ticket))setPhotoError(reason instanceof Error ? reason.message : 'Could not remove photo.'); }
    finally { if(photoGate318.current.owns(ticket))setPhotoBusy(false);finishSocial318(ticket); }
  }

  async function saveBio() {
    const errorText = validateBio(bioDraft);
    if (errorText) { setBioError(errorText); return; }
    const ticket=beginSocial318();if(!ticket)return;
    setSavingBio(true); setBioError('');
    try {
      await onSaveSocial({ bio: normalizeBio(bioDraft), is_shared: shareDraft,
        avatar_is_shared: latestProfile318.current?.avatar_is_shared ?? false });
      if(photoGate318.current.owns(ticket))setEditingBio(false);
    } catch (reason) {
      if(photoGate318.current.owns(ticket))setBioError(reason instanceof Error ? reason.message : 'Unable to save About me.');
    } finally { if(photoGate318.current.owns(ticket))setSavingBio(false);finishSocial318(ticket); }
  }
  const initial = profileInitial(preferredName, email);
  const headline = preferredName || (username ? '@' + username : 'ActivityMap member');
  return <View style={styles.panel}>
    <View style={styles.profileHero}>
      <Text style={styles.heroEyebrow}>MY ACTIVITYMAP</Text>
      <Text accessibilityRole="header" style={styles.heading}>Your profile</Text>
      <View style={styles.identity}>
        <View style={styles.avatar} accessibilityLabel={hasAvatar(socialProfile?.avatar_version) ? 'Your profile photo' : `Avatar initials: ${initial}`}>
          {authToken && hasAvatar(socialProfile?.avatar_version)
            ? <Image key={String(socialProfile?.avatar_version)}
                source={{
                  uri: `${BASE_URL}/api/v1/me/avatar?uid=${encodeURIComponent(userId ?? '')}&v=${socialProfile?.avatar_version}`,
                  headers: { Authorization: `Bearer ${authToken}` },
                }}
                style={styles.avatarPhoto} resizeMode="cover" />
            : <Text style={styles.avatarText}>{initial}</Text>}
        </View>
        <View style={styles.details}>
          <Text style={styles.displayName} numberOfLines={2}>{headline}</Text>
          {!!username && !!preferredName && <Text style={styles.handle}>@{username}</Text>}
          <Text style={styles.email} numberOfLines={2}>{email.trim() || 'Your ActivityMap account'}</Text>
          <Text style={[styles.hint,styles.heroAccountHint108]}>
            {userId ? 'Account connected' : 'Checking your account…'}
          </Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Add or change profile photo"
        disabled={!userId || !socialProfile || socialBusy318}
        onPress={() => void chooseProfilePhoto()}
        style={[styles.heroPhotoAction, (!userId || photoBusy) && styles.disabled]}>
        <Text style={styles.heroPhotoActionText}>
          {hasAvatar(socialProfile?.avatar_version) ? '✎ Change profile photo' : '+ Add profile photo'}
        </Text>
      </Pressable>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.count}>{activeEvents}</Text>
          <Text style={styles.statLabel}>Joined now</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.count}>{checkedInEvents}</Text>
          <Text style={styles.statLabel}>Check-ins</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.count}>{upcomingEvents}</Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>
      </View>
      <Text style={styles.heroFootnote}>Counts reflect your current memberships, not lifetime achievements.</Text>
    </View>

    {/* Social Requests v38.0: a quick route into already-authorized requests. */}
    {typeof incomingRequests === 'number' && incomingRequests > 0 &&
      <Pressable accessibilityRole="button" accessibilityLabel="Review incoming friend requests"
        style={styles.friendRequestBanner}
        onPress={() => {
          setFriendRequestsFocusTick(tick => tick + 1);
          if (friendSectionY !== null) onScrollToRequests?.(friendSectionY);
        }}>
        <Text style={styles.friendRequestBannerTitle}>
          👋 {incomingRequests > 99 ? '99+' : incomingRequests} incoming friend {incomingRequests === 1 ? 'request' : 'requests'}
        </Text>
        <Text style={styles.friendRequestBannerCaption}>Review requests from people you met in activities ›</Text>
      </Pressable>}
    {/* Social Connections v37.0: reach friend requests before long profile settings. */}
    {authToken && userId && <View onLayout={event => setFriendSectionY(event.nativeEvent.layout.y)}>
      <FriendsPanel key={userId} token={authToken} userId={userId}
        initialView={incomingRequests !== null && incomingRequests > 0 ? 'requests' : 'all'}
        focusRequestsTick={friendRequestsFocusTick} onChanged={onFriendsChanged}
        onMessage={onOpenDirectMessage} />
    </View>}

    <View style={styles.actionsSection}>
      <Text style={styles.sectionTitle}>Your activities</Text>
      {nextEvent ? <Pressable accessibilityRole="button"
        accessibilityLabel={`View my next activity: ${nextEvent.title}`}
        onPress={onOpenMyEvents} style={styles.nextCard}>
        <Text style={styles.nextLabel}>NEXT ACTIVITY</Text>
        <Text style={styles.nextTitle} numberOfLines={2}>{nextEvent.title}</Text>
        <Text style={styles.nextMeta}>📅 {displayEventTime(nextEvent.start_at)}</Text>
        <Text style={styles.nextMeta} numberOfLines={2}>📍 {nextEvent.location_name}</Text>
        <Text style={styles.nextLink}>View in My Events ›</Text>
      </Pressable> :
        <View style={styles.emptyNext}>
          <Text style={styles.emptyNextTitle}>Your next adventure starts here</Text>
          <Text style={styles.hint}>Join an upcoming activity to see it in your profile.</Text>
        </View>}
      <View style={styles.quickActions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open My Events"
          onPress={onOpenMyEvents} style={styles.primaryQuickAction}>
          <Text style={styles.primaryQuickText}>▣ My Events</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Explore activities"
          onPress={onExplore} style={styles.secondaryQuickAction}>
          <Text style={styles.secondaryQuickText}>⌖ Explore</Text>
        </Pressable>
      </View>
    </View>

    <View style={styles.aboutCard}>
      <View style={styles.aboutHeader}>
        <View style={styles.aboutHeading}>
          <Text style={styles.sectionTitle}>About me</Text>
          <Text style={styles.hint}>Add a short introduction for activity members.</Text>
        </View>
        {socialProfile && !editingBio && <Pressable accessibilityRole="button"
          accessibilityLabel="Edit About me" style={styles.aboutEdit}
          onPress={() => {
            setBioDraft(socialProfile.bio);
            setShareDraft(socialProfile.is_shared);
            setBioError(''); setEditingBio(true);
          }}>
          <Text style={styles.editButtonText}>Edit</Text>
        </Pressable>}
      </View>
      {!socialProfile ? <ActivityIndicator color={NIGHT334.accent} size="small" /> : editingBio
        ? <View style={styles.editor}>
          <TextInput value={bioDraft} onChangeText={setBioDraft}
            accessibilityLabel="About me text"
            placeholder="E.g. Love hiking, coding and weekend adventures!"
            maxLength={160} editable={!savingBio} multiline style={[styles.nameInput, styles.bioInput]} placeholderTextColor={NIGHT334.muted} />
          <Text style={styles.bioLength}>{bioDraft.length}/160</Text>
          <View style={styles.shareRow}>
            <View style={styles.shareText}>
              <Text style={styles.shareTitle}>Show to members in my activities</Text>
              <Text style={styles.hint}>Off by default. Only people with access to the same group chat can see this bio.</Text>
            </View>
            <Switch accessibilityLabel="Share About me with activity members"
              value={shareDraft} onValueChange={setShareDraft} disabled={savingBio} />
          </View>
          {!!bioError && <Text style={styles.error}>{bioError}</Text>}
          {savingBio && <ActivityIndicator color={NIGHT334.accent} size="small" />}
          <View style={styles.row}>
            <Pressable accessibilityRole="button" disabled={savingBio}
              onPress={() => { setEditingBio(false); setBioError(''); }}
              style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Save About me"
              disabled={socialBusy318} onPress={() => void saveBio()}
              style={[styles.save, savingBio && styles.disabled]}>
              <Text style={styles.saveText}>Save About me</Text>
            </Pressable>
          </View>
        </View>
        : <>
          <Text style={styles.aboutBody}>
            {socialProfile.bio || 'Introduce yourself with a few words!'}
          </Text>
          <Text style={[styles.shareStatus, socialProfile.is_shared && styles.shareStatusActive]}>
            {socialProfile.is_shared ? 'Visible to members of your activity groups' : 'Private · only you can see your bio'}
          </Text>
        </>}
    </View>

    <View style={styles.photoCard}>
      <Text style={styles.sectionTitle}>Profile photo</Text>
      <Text style={styles.hint}>A private photo you control. Sharing with activity members is off by default.</Text>
      <View style={styles.photoActions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Choose profile photo"
          disabled={!userId || !socialProfile || socialBusy318} onPress={() => void chooseProfilePhoto()}
          style={[styles.photoPrimary, photoBusy && styles.disabled]}>
          <Text style={styles.primaryQuickText}>Choose photo</Text>
        </Pressable>
        {hasAvatar(socialProfile?.avatar_version) && <Pressable accessibilityRole="button"
          accessibilityLabel="Remove profile photo" disabled={socialBusy318}
          onPress={() => void removeProfilePhoto()} style={styles.photoRemove}>
          <Text style={styles.photoRemoveText}>Remove photo</Text>
        </Pressable>}
      </View>
      {photoBusy && <ActivityIndicator color={NIGHT334.accent} size="small" />}
      {!!photoError && <Text style={styles.error}>{photoError}</Text>}
      {hasAvatar(socialProfile?.avatar_version) && socialProfile && <View style={styles.shareRow}>
        <View style={styles.shareText}>
          <Text style={styles.shareTitle}>Show photo to members of my activities</Text>
          <Text style={styles.hint}>Only members with access to the same group chat. Saving is separate from About me visibility.</Text>
        </View>
        <Switch accessibilityLabel="Share profile photo with activity members"
          value={socialProfile.avatar_is_shared} disabled={socialBusy318}
          onValueChange={value => {
            const ticket=beginSocial318();if(!ticket)return;
            const latest=latestProfile318.current!;
            setPhotoError('');
            void onSaveSocial({
              bio: latest.bio, is_shared: latest.is_shared,
              avatar_is_shared: value,
            }).catch(reason => {
              if(photoGate318.current.owns(ticket))setPhotoError(reason instanceof Error ? reason.message : 'Could not update photo privacy.');
            }).finally(()=>finishSocial318(ticket));
          }} />
      </View>}
    </View>

    <Pressable accessibilityRole="button" accessibilityLabel="Edit profile settings"
      accessibilityState={{ expanded: accountSettingsOpen, disabled: saving||savingHandle }}
      disabled={saving||savingHandle}
      onPress={() => {
        if(accountSettingsOpen)closeAccountSettings329();
        else setAccountSettingsOpen(true);
      }} style={styles.settingsToggle}>
      <Text style={styles.settingsToggleText}>Edit profile & account</Text>
      <Text style={styles.settingsToggleArrow}>{accountSettingsOpen ? '⌃' : '⌄'}</Text>
    </Pressable>
    {accountSettingsOpen && <View style={styles.accountSettings}>
      <Text style={styles.sectionTitle}>Account settings</Text>
    {editing ? <View style={styles.editor}>
      <Text style={styles.inputLabel}>Display name</Text>
      <TextInput style={styles.nameInput} autoCorrect={false} autoCapitalize="words"
        maxLength={80} value={draft} onChangeText={setDraft}
        placeholder="Your name" accessibilityLabel="Display name" placeholderTextColor={NIGHT334.muted} />
      {!!error && <Text style={styles.error}>{error}</Text>}
      {saving && <ActivityIndicator color={NIGHT334.accent} />}
      <View style={styles.row}>
        <Pressable accessibilityRole="button" disabled={saving}
          onPress={() => { setEditing(false); setError(''); }}
          style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Save display name"
          disabled={saving || !draft.trim()} onPress={() => void save()}
          style={[styles.save, (saving || !draft.trim()) && styles.disabled]}>
          <Text style={styles.saveText}>Save name</Text>
        </Pressable>
      </View>
    </View> : <Pressable accessibilityRole="button" accessibilityLabel="Edit display name"
      disabled={!userId} onPress={startEditing} style={styles.editButton}>
      <Text style={styles.editButtonText}>Edit display name</Text>
    </Pressable>}
    <View style={styles.handleSection}>
      <Text style={styles.inputLabel}>Unique username</Text>
      <Text style={styles.hint}>{username ? '@' + username : 'Set a username to sign in without typing your email.'}</Text>
      {editingHandle ? <View style={styles.editor}>
        <TextInput style={styles.nameInput} placeholder="e.g. sayenooo"
          accessibilityLabel="Unique username" value={handleDraft}
          autoCapitalize="none" autoCorrect={false} maxLength={31}
          onChangeText={setHandleDraft} placeholderTextColor={NIGHT334.muted} />
        {!!handleError && <Text style={styles.error}>{handleError}</Text>}
        {savingHandle && <ActivityIndicator color={NIGHT334.accent} />}
        <View style={styles.row}>
          <Pressable accessibilityRole="button" disabled={savingHandle}
            onPress={() => { setEditingHandle(false); setHandleError(''); }}
            style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Save username"
            disabled={savingHandle || !handleDraft.trim()} onPress={() => void saveHandle()}
            style={[styles.save, (savingHandle || !handleDraft.trim()) && styles.disabled]}>
            <Text style={styles.saveText}>Save username</Text>
          </Pressable>
        </View>
      </View> : <Pressable accessibilityRole="button" accessibilityLabel="Edit username"
        disabled={!userId} onPress={() => {
          setHandleDraft(username ?? ''); setHandleError(''); setEditingHandle(true);
        }} style={styles.editButton}>
        <Text style={styles.editButtonText}>{username ? 'Change username' : 'Set username'}</Text>
      </Pressable>}
    </View>
    <Text style={styles.hint}>New chat messages use your updated name after your session refreshes. Previous messages keep their original sender name.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Close account settings"
      disabled={saving||savingHandle} onPress={closeAccountSettings329}
      style={[styles.editButton,(saving||savingHandle)&&styles.disabled]}>
      <Text style={styles.editButtonText}>Done · Back to profile</Text>
    </Pressable>
    </View>}
    {authToken&&userId&&<MyRfidCard306 key={userId} token={authToken}/>}
    <View style={styles.sessionSection}>
      <Text style={styles.sectionTitle}>Account & security</Text>
    <Pressable style={styles.switchAccount} accessibilityRole="button"
      accessibilityLabel="Switch account" onPress={onSwitchAccount}>
      <Text style={styles.switchText}>Switch account</Text>
    </Pressable>
    <Text style={styles.hint}>Switch account keeps encrypted sign-in tokens for quick testing on this phone. Sign out below removes all locally saved accounts.</Text>
    <Pressable style={styles.signOut} accessibilityRole="button" accessibilityLabel="Sign out and forget saved accounts"
      onPress={onSignOut}>
      <Text style={styles.signOutText}>Sign out · Forget saved accounts</Text>
    </Pressable>
    </View>
  </View>;
}

const baseStyles337=StyleSheet.create({
  panel:{gap:16,backgroundColor:AM108.canvas},
  friendRequestBanner: { minHeight: 64, borderRadius: 13,
    backgroundColor: '#e9f6ef', borderWidth: 1, borderColor: '#c8e7d7',
    paddingHorizontal: 14, paddingVertical: 11, justifyContent: 'center', gap: 4 },
  friendRequestBannerTitle: { fontSize: 14, fontWeight: '800', color: '#126943' },
  friendRequestBannerCaption: { fontSize: 11, color: '#396e58' },
  profileHero:{gap:15,borderRadius:24,backgroundColor:AM108.ink,
    padding:20,borderWidth:1,borderColor:'#2A3B63'},
  aboutCard:{borderRadius:21,borderWidth:1,borderColor:AM108.border,
    padding:17,gap:11,backgroundColor:AM108.surface},
  aboutHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aboutHeading: { flex: 1, gap: 4 },
  aboutEdit: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#ecf4ff', borderRadius: 10 },
  aboutBody: { fontSize: 14, color: '#2b405a', lineHeight: 21 },
  bioInput: { minHeight: 82, textAlignVertical: 'top' },
  bioLength: { alignSelf: 'flex-end', color: '#76869b', fontSize: 11 },
  shareRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shareText: { flex: 1, gap: 3 },
  shareTitle: { color: '#284b70', fontWeight: '700', fontSize: 13 },
  shareStatus: { alignSelf: 'flex-start', color: '#6a7890', fontSize: 11, fontWeight: '700' },
  shareStatusActive: { color: '#1c7958' },
  heroEyebrow:{color:AM108.lime,fontWeight:'900',fontSize:10,letterSpacing:1.8},
  heroFootnote:{color:'#CED7EC',fontSize:11,lineHeight:16},
  heroAccountHint108:{color:'#AFC5E8',fontWeight:'700'},
  heroPhotoAction: { alignSelf: 'flex-start', backgroundColor: '#fff',
    paddingVertical: 10, paddingHorizontal: 15, borderRadius: 11,
    borderWidth: 1, borderColor: '#bfd8f5' },
  heroPhotoActionText: { color: '#1769c2', fontSize: 13, fontWeight: '800' },
  heading:{fontSize:28,fontWeight:'900',color:'#FFFFFF',letterSpacing:-0.6},
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar:{width:75,height:75,backgroundColor:AM108.primary,borderRadius:24,
    alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#91A7FF'},
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '800' },
  avatarPhoto:{width:71,height:71,borderRadius:22},
  photoCard: { borderRadius: 16, borderWidth: 1, borderColor: '#dce6f2', padding: 15, gap: 12 },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoPrimary: { backgroundColor: '#1769c2', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 11 },
  photoRemove: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 11, backgroundColor: '#f9ecee' },
  photoRemoveText: { color: '#a43b4d', fontWeight: '700', fontSize: 13 },
  actionsSection: { gap: 11 },
  sectionTitle: { fontWeight: '800', color: '#223b58', fontSize: 16 },
  nextCard:{backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border,
    borderRadius:21,padding:17,gap:9},
  nextLabel: { color: '#1769c2', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  nextTitle: { color: '#182f4d', fontSize: 18, fontWeight: '800' },
  nextMeta: { color: '#5c718a', fontSize: 12 },
  nextLink: { color: '#1769c2', fontWeight: '800', fontSize: 13, marginTop: 4 },
  emptyNext: { padding: 16, borderRadius: 14, backgroundColor: '#f6f9fd', gap: 5 },
  emptyNextTitle: { color: '#253d58', fontSize: 15, fontWeight: '800' },
  quickActions: { flexDirection: 'row', gap: 10 },
  primaryQuickAction:{flex:1,backgroundColor:AM108.primary,borderRadius:15,
    minHeight:48,alignItems:'center',justifyContent:'center'},
  primaryQuickText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  secondaryQuickAction: { flex: 1, backgroundColor: '#e9f2fc', borderRadius: 13,
    minHeight: 45, alignItems: 'center', justifyContent: 'center' },
  secondaryQuickText: { color: '#1769c2', fontWeight: '800', fontSize: 13 },
  settingsToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 15, borderWidth: 1, borderColor: '#dce8f4', borderRadius: 13 },
  settingsToggleText: { color: '#253e5b', fontSize: 15, fontWeight: '800' },
  settingsToggleArrow: { color: '#1769c2', fontSize: 20 },
  accountSettings: { gap: 13, borderWidth: 1, borderColor: '#dae6f2', padding: 14,
    borderRadius: 14 },
  sessionSection: { gap: 12, padding: 12 },

  details: { flex: 1, gap: 3 },
  identityLabel: { fontSize: 12, color: '#56718c' },
  displayName:{fontSize:21,fontWeight:'900',color:'#FFFFFF'},
  handle:{fontSize:14,color:AM108.lime,fontWeight:'800'},
  handleSection: { gap: 9, padding: 12, backgroundColor: '#f6f9fd', borderRadius: 12 },
  email:{fontSize:12,fontWeight:'600',color:'#CFDAED'},
  hint: { color: '#6b7c8f', fontSize: 12, lineHeight: 17 },
  editor: { backgroundColor: '#f4f8fd', padding: 12, borderRadius: 12, gap: 9 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#243953' },
  nameInput: { backgroundColor: '#fff', borderColor: '#c6d6e8', borderWidth: 1,
    borderRadius: 9, fontSize: 15, padding: 12, color: '#182d49' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  cancel: { padding: 11 },
  cancelText: { color: '#516886', fontWeight: '600' },
  save: { backgroundColor: '#1769c2', padding: 12, borderRadius: 10 },
  disabled: { opacity: 0.5 },
  saveText: { color: '#fff', fontWeight: '700' },
  editButton: { alignSelf: 'flex-start', backgroundColor: '#eef4fb',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  editButtonText: { color: '#1769c2', fontWeight: '700' },
  error: { color: '#a23838', fontSize: 12 },
  stats: { flexDirection: 'row', gap: 7 },
  stat:{flex:1,alignItems:'center',backgroundColor:'#263452',
    paddingVertical:14,borderRadius:16,gap:4},
  count:{color:AM108.lime,fontWeight:'900',fontSize:26},
  statLabel:{color:'#D3DAEB',fontSize:10,fontWeight:'700'},
  switchAccount: { borderColor: '#bcd3ed', borderWidth: 1, borderRadius: 11,
    backgroundColor: '#edf5ff', padding: 13, alignItems: 'center' },
  switchText: { color: '#1769c2', fontWeight: '700', fontSize: 14 },
  signOut: { borderColor: '#d6e0ea', borderWidth: 1, borderRadius: 11, padding: 13,
    alignItems: 'center' },
  signOutText: { color: '#a23838', fontWeight: '600', fontSize: 14 },
});

// v337: shared night presentation, no account or friendship behavior changes.
const styles={...baseStyles337,...StyleSheet.create({
  panel:{...baseStyles337.panel,backgroundColor:NIGHT334.canvas,gap:12},
  friendRequestBanner:{...baseStyles337.friendRequestBanner,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  friendRequestBannerTitle:{...baseStyles337.friendRequestBannerTitle,color:NIGHT334.greenText},
  friendRequestBannerCaption:{...baseStyles337.friendRequestBannerCaption,color:NIGHT334.greenText},
  profileHero:{...baseStyles337.profileHero,backgroundColor:NIGHT334.canvas,borderWidth:0,borderRadius:0,padding:4,gap:10},
  aboutCard:{...baseStyles337.aboutCard,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:18},
  aboutEdit:{...baseStyles337.aboutEdit,backgroundColor:NIGHT334.control},
  aboutBody:{...baseStyles337.aboutBody,color:NIGHT334.text},
  bioLength:{...baseStyles337.bioLength,color:NIGHT334.muted},
  shareTitle:{...baseStyles337.shareTitle,color:NIGHT334.text},
  shareStatus:{...baseStyles337.shareStatus,color:NIGHT334.muted},
  shareStatusActive:{...baseStyles337.shareStatusActive,color:NIGHT334.greenText},
  heroEyebrow:{...baseStyles337.heroEyebrow,color:NIGHT334.accent},
  heroFootnote:{...baseStyles337.heroFootnote,color:NIGHT334.muted},
  heroAccountHint108:{...baseStyles337.heroAccountHint108,color:NIGHT334.muted},
  heroPhotoAction:{...baseStyles337.heroPhotoAction,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border,minHeight:44,justifyContent:'center',alignSelf:'stretch',alignItems:'center'},
  heroPhotoActionText:{...baseStyles337.heroPhotoActionText,color:NIGHT334.accent},
  heading:{...baseStyles337.heading,color:NIGHT334.text},
  avatar:{...baseStyles337.avatar,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.accent,borderRadius:38},
  avatarText:{...baseStyles337.avatarText,color:NIGHT334.accent},
  avatarPhoto:{...baseStyles337.avatarPhoto,borderRadius:36},
  photoCard:{...baseStyles337.photoCard,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:18},
  photoPrimary:{...baseStyles337.photoPrimary,backgroundColor:NIGHT334.accent},
  photoRemove:{...baseStyles337.photoRemove,backgroundColor:NIGHT334.dangerSurface},
  photoRemoveText:{...baseStyles337.photoRemoveText,color:NIGHT334.dangerText},
  sectionTitle:{...baseStyles337.sectionTitle,color:NIGHT334.text},
  nextCard:{...baseStyles337.nextCard,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  nextLabel:{...baseStyles337.nextLabel,color:NIGHT334.accent},
  nextTitle:{...baseStyles337.nextTitle,color:NIGHT334.text},
  nextMeta:{...baseStyles337.nextMeta,color:NIGHT334.muted},
  nextLink:{...baseStyles337.nextLink,color:NIGHT334.accent},
  emptyNext:{...baseStyles337.emptyNext,backgroundColor:NIGHT334.surface},
  emptyNextTitle:{...baseStyles337.emptyNextTitle,color:NIGHT334.text},
  primaryQuickAction:{...baseStyles337.primaryQuickAction,backgroundColor:NIGHT334.accent},
  primaryQuickText:{...baseStyles337.primaryQuickText,color:NIGHT334.onAccent},
  secondaryQuickAction:{...baseStyles337.secondaryQuickAction,backgroundColor:NIGHT334.control},
  secondaryQuickText:{...baseStyles337.secondaryQuickText,color:NIGHT334.accent},
  settingsToggle:{...baseStyles337.settingsToggle,borderColor:NIGHT334.border},
  settingsToggleText:{...baseStyles337.settingsToggleText,color:NIGHT334.text},
  settingsToggleArrow:{...baseStyles337.settingsToggleArrow,color:NIGHT334.accent},
  accountSettings:{...baseStyles337.accountSettings,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:18},
  identityLabel:{...baseStyles337.identityLabel,color:NIGHT334.muted},
  displayName:{...baseStyles337.displayName,color:NIGHT334.text},
  handle:{...baseStyles337.handle,color:NIGHT334.accent},
  handleSection:{...baseStyles337.handleSection,backgroundColor:NIGHT334.control},
  email:{...baseStyles337.email,color:NIGHT334.muted},
  hint:{...baseStyles337.hint,color:NIGHT334.muted},
  editor:{...baseStyles337.editor,backgroundColor:NIGHT334.control},
  inputLabel:{...baseStyles337.inputLabel,color:NIGHT334.text},
  nameInput:{...baseStyles337.nameInput,backgroundColor:NIGHT334.search,borderColor:NIGHT334.border,color:NIGHT334.text},
  cancelText:{...baseStyles337.cancelText,color:NIGHT334.muted},
  save:{...baseStyles337.save,backgroundColor:NIGHT334.accent,minHeight:44,justifyContent:'center'},
  saveText:{...baseStyles337.saveText,color:NIGHT334.onAccent},
  editButton:{...baseStyles337.editButton,backgroundColor:NIGHT334.control},
  editButtonText:{...baseStyles337.editButtonText,color:NIGHT334.accent},
  error:{...baseStyles337.error,color:NIGHT334.dangerText},
  stat:{...baseStyles337.stat,backgroundColor:NIGHT334.canvas,paddingVertical:9},
  count:{...baseStyles337.count,color:NIGHT334.accent,fontSize:23},
  statLabel:{...baseStyles337.statLabel,color:NIGHT334.muted},
  switchAccount:{...baseStyles337.switchAccount,borderColor:NIGHT334.border,backgroundColor:NIGHT334.control},
  switchText:{...baseStyles337.switchText,color:NIGHT334.accent},
  signOut:{...baseStyles337.signOut,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  signOutText:{...baseStyles337.signOutText,color:NIGHT334.dangerText},
})};
