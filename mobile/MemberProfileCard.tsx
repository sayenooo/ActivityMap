import React from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { memberAvatarInitial } from './memberProfile';
import type { AuthorizedMember } from './memberProfile';
import { hasAvatar, visibleMemberBio } from './socialProfile';
import type { SharedSocialProfile } from './socialProfile';
import { friendActions, friendActionLabel, friendStatusCopy } from './friends';
import type { FriendAction, Friendship } from './friends';
import MemberReportPanel from './MemberReportPanel';
import type { ReportReason } from './reporting';

type Props = {
  member: AuthorizedMember;
  isSelf: boolean;
  activityTitle: string;
  socialProfile?: SharedSocialProfile | null;
  avatarUri?: string | null;
  avatarToken?: string;
  loadingBio?: boolean;
  friendship?: Friendship | null;
  friendshipLoading?: boolean;
  friendshipBusy?: boolean;
  friendshipError?: string;
  onFriendAction?: (action: FriendAction) => Promise<void>;
  onBlockMember?: (action: 'block' | 'unblock') => Promise<void>;
  onReportMember?: (reason: ReportReason, details: string) => Promise<void>;
  onMessageFriend?: () => void;
  backLabel: string;
  onBack: () => void;
};

/** Same-group member preview: no cross-event discovery or personal contacts. */
export default function MemberProfileCard({
  member, isSelf, activityTitle, socialProfile, avatarUri, avatarToken, loadingBio,
  friendship, friendshipLoading, friendshipBusy, friendshipError, onFriendAction, onMessageFriend,
  onBlockMember, onReportMember,
  backLabel, onBack,
}: Props) {
  const bio = visibleMemberBio(socialProfile);
  return <View style={styles.profile}>
    <Pressable accessibilityRole="button" accessibilityLabel={backLabel}
      onPress={onBack} style={styles.backButton}>
      <Text style={styles.backText}>‹ {backLabel}</Text>
    </Pressable>
    <View style={styles.hero}>
      <Text style={styles.eyebrow}>ACTIVITY MEMBER</Text>
      <View style={styles.avatar} accessibilityLabel={avatarUri && avatarToken && hasAvatar(socialProfile?.avatar_version)
        ? 'Shared member photo' : 'Member initials avatar'}>
        {avatarUri && avatarToken && hasAvatar(socialProfile?.avatar_version)
          ? <Image source={{uri: avatarUri, headers: {Authorization: `Bearer ${avatarToken}`}}}
              style={styles.avatarImage} resizeMode="cover" />
          : <Text style={styles.avatarText}>{memberAvatarInitial(member.display_name)}</Text>}
      </View>
      <Text accessibilityRole="header" style={styles.name} numberOfLines={2}>
        {member.display_name}{isSelf ? ' (You)' : ''}
      </Text>
      <Text style={styles.role}>{member.role}</Text>
    </View>
    <View style={styles.information}>
      <Text style={styles.informationTitle}>In this activity</Text>
      <Text style={styles.activityName} numberOfLines={3}>{activityTitle}</Text>
      <Text style={styles.explanation}>
        This is a group member preview. Only the name and role shared
        with people in this activity are visible.
      </Text>
    </View>
    <View style={styles.bioBox}>
      <Text style={styles.informationTitle}>About me</Text>
      <Text style={styles.explanation}>
        {loadingBio ? 'Checking what this member chose to share…' :
          bio || 'No shared introduction yet.'}
      </Text>
    </View>
    {!isSelf && onFriendAction && <View style={styles.friendCard}>
      <Text style={styles.informationTitle}>Connect</Text>
      <Text style={styles.explanation}>{friendshipLoading ? 'Checking friendship…'
        : friendship ? friendStatusCopy(friendship.status) : 'Friendship temporarily unavailable.'}</Text>
      {!!friendshipError && <Text style={styles.friendError}>{friendshipError}</Text>}
      {!!friendship && !friendshipLoading && <View style={styles.friendButtons}>
        {friendship.status === 'friends' && onMessageFriend &&
          <Pressable accessibilityRole="button" accessibilityLabel="Message friend"
            onPress={onMessageFriend} style={[styles.friendAction,styles.friendPrimary]}>
            <Text style={styles.friendPrimaryText}>Message</Text>
          </Pressable>}
        {onBlockMember && <Pressable accessibilityRole="button"
          accessibilityLabel={friendship.status === 'blocked' ? 'Unblock member' : 'Block member'}
          disabled={!!friendshipBusy}
          onPress={() => {
            if (friendship.status === 'blocked') {
              void onBlockMember('unblock'); return;
            }
            Alert.alert('Block this member?',
              'They will no longer be able to send you friend requests or private messages. Existing group chats remain unchanged.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Block', style: 'destructive', onPress: () => { void onBlockMember('block'); } },
            ]);
          }}
          style={[styles.friendAction,friendshipBusy&&styles.friendDisabled]}>
          <Text style={styles.dangerText}>
            {friendship.status === 'blocked' ? 'Unblock' : 'Block'}
          </Text>
        </Pressable>}
        {friendActions(friendship.status).map(action =>
          <Pressable key={action} accessibilityRole="button"
            accessibilityLabel={friendActionLabel(action)}
            disabled={!!friendshipBusy}
            onPress={() => { void onFriendAction(action); }}
            style={[styles.friendAction, (action === 'send' || action === 'accept') && styles.friendPrimary,
              friendshipBusy && styles.friendDisabled]}>
            <Text style={[(action === 'send' || action === 'accept') ? styles.friendPrimaryText
              : styles.friendActionText]}>{friendActionLabel(action)}</Text>
          </Pressable>)}
      </View>}
    </View>}
    {!isSelf && onReportMember && <MemberReportPanel key={member.user_id}
      onSubmit={onReportMember} />}
    <View style={styles.privacy}>
      <Text style={styles.privacyTitle}>Private by default</Text>
      <Text style={styles.privacyBody}>
        Email, phone, location history and personal contact details are not shared.
      </Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  profile: { paddingVertical: 3, gap: 14 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 4 },
  backText: { color: '#1769c2', fontSize: 14, fontWeight: '800' },
  hero: { alignItems: 'center', padding: 22, borderRadius: 18, gap: 10, backgroundColor: '#eaf3ff' },
  eyebrow: { color: '#3c72ac', letterSpacing: 1.5, fontSize: 10, fontWeight: '800' },
  avatar: { height: 84, width: 84, borderRadius: 42, justifyContent: 'center',
    alignItems: 'center', backgroundColor: '#1769c2' },
  avatarText: { fontSize: 35, color: '#fff', fontWeight: '800' },
  avatarImage: { width: 84, height: 84, borderRadius: 42 },
  name: { fontSize: 23, color: '#1c304b', fontWeight: '800', textAlign: 'center' },
  role: { fontSize: 12, fontWeight: '800', color: '#1769c2', backgroundColor: '#fff',
    overflow: 'hidden', paddingHorizontal: 13, paddingVertical: 7, borderRadius: 14 },
  information: { gap: 8, backgroundColor: '#fff', borderRadius: 15, padding: 17,
    borderWidth: 1, borderColor: '#dae6f1' },
  informationTitle: { color: '#60748a', fontSize: 12, fontWeight: '700' },
  activityName: { color: '#203754', fontSize: 17, fontWeight: '800' },
  explanation: { color: '#61758c', fontSize: 12, lineHeight: 19 },
  bioBox: { backgroundColor: '#f6f9fd', padding: 15, borderRadius: 13, gap: 7 },
  friendCard: { borderRadius: 13, backgroundColor: '#f4f8fe', padding: 15, gap: 9 },
  friendButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  friendAction: { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#e2ebf5' },
  friendPrimary: { backgroundColor: '#1769c2' },
  friendActionText: { color: '#1769c2', fontSize: 13, fontWeight: '800' },
  friendPrimaryText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  friendDisabled: { opacity: 0.5 },
  friendError: { color: '#a23838', fontSize: 12 },
  dangerText: { color: '#b53b4e', fontSize: 13, fontWeight: '800' },
  privacy: { backgroundColor: '#f2f6fb', borderRadius: 13, padding: 14, gap: 6 },
  privacyTitle: { color: '#314f6e', fontSize: 13, fontWeight: '800' },
  privacyBody: { color: '#61758c', fontSize: 12, lineHeight: 18 },
});
