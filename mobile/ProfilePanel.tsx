import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type Props = {
  email: string;
  displayName?: string | null;
  username?: string | null;
  userId?: string;
  activeEvents: number;
  checkedInEvents: number;
  onSignOut: () => void;
  onSwitchAccount: () => void;
  onSaveName: (displayName: string) => Promise<void>;
  onSaveUsername: (username: string) => Promise<void>;
};

export default function ProfilePanel({ email, displayName, userId, activeEvents, checkedInEvents, onSignOut, onSwitchAccount, onSaveName, username, onSaveUsername }: Props) {
  const [editing, setEditing] = useState(false);
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleDraft, setHandleDraft] = useState('');
  const [handleError, setHandleError] = useState('');
  const [savingHandle, setSavingHandle] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const preferredName = displayName?.trim() || '';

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
  const initial = (preferredName || email).trim().charAt(0).toUpperCase() || '?';
  return <View style={styles.panel}>
    <Text style={styles.heading}>Your profile</Text>
    <View style={styles.identity}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initial}</Text></View>
      <View style={styles.details}>
        <Text style={styles.identityLabel}>Signed in</Text>
        {!!preferredName && <Text style={styles.displayName} numberOfLines={2}>{preferredName}</Text>}
        {!!username && <Text style={styles.handle}>@{username}</Text>}
        <Text style={styles.email} numberOfLines={2}>{email.trim() || 'Your ActivityMap account'}</Text>
        <Text style={styles.hint}>{userId ? 'Account connected' : 'Checking your account…'}</Text>
      </View>
    </View>
    {editing ? <View style={styles.editor}>
      <Text style={styles.inputLabel}>Display name</Text>
      <TextInput style={styles.nameInput} autoCorrect={false} autoCapitalize="words"
        maxLength={80} value={draft} onChangeText={setDraft}
        placeholder="Your name" accessibilityLabel="Display name" />
      {!!error && <Text style={styles.error}>{error}</Text>}
      {saving && <ActivityIndicator />}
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
          onChangeText={setHandleDraft} />
        {!!handleError && <Text style={styles.error}>{handleError}</Text>}
        {savingHandle && <ActivityIndicator />}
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
    <View style={styles.stats}>
      <View style={styles.stat}>
        <Text style={styles.count}>{activeEvents}</Text>
        <Text style={styles.statLabel}>Joined events</Text>
      </View>
      <View style={styles.stat}>
        <Text style={styles.count}>{checkedInEvents}</Text>
        <Text style={styles.statLabel}>Check-ins</Text>
      </View>
    </View>
    <Text style={styles.hint}>New chat messages use your updated name after your session refreshes. Previous messages keep their original sender name.</Text>
    <Text style={styles.hint}>Profile photos are planned for a later version.</Text>
    <Pressable style={styles.switchAccount} accessibilityRole="button"
      accessibilityLabel="Switch account" onPress={onSwitchAccount}>
      <Text style={styles.switchText}>Switch account</Text>
    </Pressable>
    <Text style={styles.hint}>Switch account keeps encrypted sign-in tokens for quick testing on this phone. Sign out below removes all locally saved accounts.</Text>
    <Pressable style={styles.signOut} accessibilityRole="button" accessibilityLabel="Sign out and forget saved accounts"
      onPress={onSignOut}>
      <Text style={styles.signOutText}>Sign out · Forget saved accounts</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  panel: { gap: 18, backgroundColor: '#fff', padding: 14, borderColor: '#dce4ef', borderWidth: 1,
    borderRadius: 16 },
  heading: { fontSize: 20, fontWeight: '700', color: '#162b46' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 58, height: 58, backgroundColor: '#dcecff', borderRadius: 29,
    alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#1769c2', fontSize: 24, fontWeight: '700' },
  details: { flex: 1, gap: 3 },
  identityLabel: { fontSize: 12, color: '#56718c' },
  displayName: { fontSize: 18, fontWeight: '700', color: '#162b46' },
  handle: { fontSize: 14, color: '#1769c2', fontWeight: '700' },
  handleSection: { gap: 9, padding: 12, backgroundColor: '#f6f9fd', borderRadius: 12 },
  email: { fontSize: 14, fontWeight: '500', color: '#536b86' },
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
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: '#f4f8fd', padding: 14, borderRadius: 12, gap: 6 },
  count: { color: '#1769c2', fontWeight: '700', fontSize: 24 },
  statLabel: { color: '#5a6f85', fontSize: 12 },
  switchAccount: { borderColor: '#bcd3ed', borderWidth: 1, borderRadius: 11,
    backgroundColor: '#edf5ff', padding: 13, alignItems: 'center' },
  switchText: { color: '#1769c2', fontWeight: '700', fontSize: 14 },
  signOut: { borderColor: '#d6e0ea', borderWidth: 1, borderRadius: 11, padding: 13,
    alignItems: 'center' },
  signOutText: { color: '#a23838', fontWeight: '600', fontSize: 14 },
});
