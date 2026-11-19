import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import ChatScreen from './ChatScreen';
import {uploadGroupMedia} from './groupMedia';
import type * as ImagePicker from 'expo-image-picker';
import {useChatDraft} from './useChatDraft';
import type { ChatAccess, ChatMessage, ChatMember } from './ChatScreen';
import type { SharedSocialProfile } from './socialProfile';
import type { FriendAction, Friendship } from './friends';
import type { DirectPeer } from './directMessages';

type ActivitySummary = { id: string; title: string; start_at?:string|null; end_at?:string|null; location_name?:string|null; status?:string|null };
type Request = <T>(path: string, token?: string, method?: string, body?: unknown) => Promise<T>;

type Props = {
  activity: ActivitySummary;
  token: string;
  userId: string;
  isForeground: boolean;
  request: Request;
  onBack: () => void;
  onOpenDirectMessage: (peer: DirectPeer) => void;
  backAccessibilityLabel?: string;
  onIncomingRead: (activityId: string, newestIncomingAt: string) => void;
  onForwardText?: (text:string)=>void;
  onOpenActivityDetails99?: (activityId:string)=>void;
};

/**
 * A standalone chat entered from My Events. It intentionally does not touch
 * Explore's selected activity or scroll position. The server's chat-access
 * RPC controls membership, read-only status and the 20-hour closing rule.
 */
export default function JoinedChatPanel({
  activity, token, userId, isForeground, request, onBack, onOpenDirectMessage,
  backAccessibilityLabel = 'Back to My Events', onIncomingRead, onForwardText,
  onOpenActivityDetails99,
}: Props) {
  const [chat, setChat] = useState<ChatAccess | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useChatDraft(userId, 'group', activity.id);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latestReadReported = useRef('');

  useEffect(() => {
    if (!isForeground) return;
    let active = true;
    let inFlight = false;
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      try {
        const [access, rows] = await Promise.all([
          request<ChatAccess>(`/activities/${activity.id}/chat-access`, token),
          request<ChatMessage[]>(`/activities/${activity.id}/messages`, token),
        ]);
        if (!active) return;
        setChat(access);
        setMessages(rows);
        setError('');
      } catch (reason) {
        if (!active) return;
        const text = reason instanceof Error ? reason.message : '';
        if (text === 'Please sign in again.' ||
            text.includes('Operation rejected') || text.includes('Request rejected')) {
          setChat(null);
          setMessages([]);
          setError('Chat is unavailable. You may no longer have access to this activity.');
        } else {
          setError('Unable to refresh chat. Check your connection.');
        }
      } finally {
        if (active) setLoading(false);
        inFlight = false;
      }
    }
    void refresh();
    const interval = setInterval(() => { void refresh(); }, 2000);
    return () => { active = false; clearInterval(interval); };
  }, [activity.id, token, isForeground, request]);

  // Only a chat actually displayed to the member advances its read position.
  useEffect(() => {
    if (!chat || !isForeground) return;
    const latest = messages.filter(message => message.sender_id !== userId)
      .map(message => message.sent_at)
      .filter(time => Number.isFinite(Date.parse(time)))
      .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
    if (!latest || (latestReadReported.current &&
        Date.parse(latest) <= Date.parse(latestReadReported.current))) return;
    latestReadReported.current = latest;
    onIncomingRead(activity.id, latest);
  }, [activity.id, chat, isForeground, messages, userId, onIncomingRead]);

  async function send(content: string, replyToId?: string): Promise<ChatMessage> {
    const text = content.trim();
    if (!chat || chat.status !== 'ACTIVE' || !text || !isForeground) {
      throw new Error('Chat is not writable.');
    }
    // Do not quote-retry 422: that would silently change the meaning of Reply.
    // A reply is always persisted with its real source message UUID.
    const saved = await request<ChatMessage>(`/activities/${activity.id}/messages`, token, 'POST',
      replyToId ? { content: text, reply_to_id: replyToId } : { content: text });
    if (!saved?.id) throw new Error('Server did not confirm your message.');
    setMessages(previous => previous.some(message => message.id === saved.id)
      ? previous : [...previous, saved]);
    // Foreground polling will load the authoritative server snapshot.
    return saved;
  }

  async function editMessage(messageId:string,content:string):Promise<ChatMessage>{
    if(!chat||chat.status!=='ACTIVE'||!isForeground)throw Error('Chat is not writable.');
    const saved=await request<ChatMessage>(
      `/activities/${activity.id}/messages/${messageId}`,token,'PATCH',{content});
    if(!saved?.id||saved.id!==messageId)throw Error('Edit was not confirmed.');
    setMessages(old=>old.map(row=>row.id===messageId?{...row,...saved}:row));
    return saved;
  }
  async function deleteMessage(messageId:string):Promise<ChatMessage>{
    if(!chat||chat.status!=='ACTIVE'||!isForeground)throw Error('Chat is not writable.');
    const saved=await request<ChatMessage>(
      `/activities/${activity.id}/messages/${messageId}`,token,'DELETE');
    if(!saved?.id||saved.id!==messageId||!saved.deleted_at)throw Error('Deletion was not confirmed.');
    setMessages(old=>old.map(row=>row.id===messageId?{...row,...saved}:row));
    return saved;
  }
  async function sendUploadedMedia(asset: ImagePicker.ImagePickerAsset): Promise<void> {
    if(!chat||chat.status!=='ACTIVE'||!isForeground)throw Error('Chat is not writable.');
    const saved=await uploadGroupMedia<ChatMessage>(activity.id,token,asset);
    setMessages(previous=>previous.some(message=>message.id===saved.id)?previous:[...previous,saved]);
  }

  async function sendMedia(content: string): Promise<boolean> {
    try {
      await send(content);
      return true;
    } catch (reason) {
      Alert.alert('ActivityMap', reason instanceof Error ? reason.message : 'Unable to send media.');
      return false;
    }
  }

  async function react(messageId: string, emoji: string): Promise<boolean> {
    if (!chat || !isForeground) return false;
    try {
      await request(`/activities/${activity.id}/messages/reactions`, token, 'POST',
        { message_id: messageId, emoji });
      const rows = await request<ChatMessage[]>(`/activities/${activity.id}/messages`, token);
      setMessages(rows);
      return true;
    } catch {
      Alert.alert('ActivityMap', 'Reaction could not be saved. Please retry.');
      return false;
    }
  }

  if (chat) {
    return <View style={styles.root}>
      {!!error && <Text style={styles.notice}>{error}</Text>}
      <ChatScreen title={activity.title} userId={userId} chat={chat}
        activity99={activity}
        onOpenActivityDetails99={onOpenActivityDetails99
          ?()=>{if(chat&&isForeground)onOpenActivityDetails99(activity.id);}
          :undefined}
        messages={messages} draft={draft} busy={busy}
        onDraftChange={setDraft} onSend={send} onReact={react}
        onEditMessage={editMessage} onDeleteMessage={deleteMessage}
        onForwardText={onForwardText}
        onSendMedia={sendMedia} onUploadMedia={sendUploadedMedia} onBack={onBack}
        backAccessibilityLabel={backAccessibilityLabel}
        onLoadMembers={() => request<ChatMember[]>(`/activities/${activity.id}/members`, token)}
        activityId={activity.id} authToken={token}
        onOpenDirectMessage={onOpenDirectMessage}
        onLoadFriendStatus={memberId => request<Friendship>(
          `/me/friends/${encodeURIComponent(memberId)}`, token)}
        onFriendAction={(memberId: string, action: FriendAction) => request<Friendship>(
          '/me/friends/action', token, 'POST',
          { target_id: memberId, action, activity_id: activity.id })}
        onLoadSocialProfile={memberId => request<SharedSocialProfile>(
          `/activities/${activity.id}/members/${encodeURIComponent(memberId)}/social-profile`, token)} />
    </View>;
  }
  return <View style={styles.fallback}>
    <Pressable accessibilityRole="button" accessibilityLabel={backAccessibilityLabel}
      onPress={onBack} style={styles.back}>
      <Text style={styles.backText}>‹ Back to My Events</Text>
    </Pressable>
    {loading && <ActivityIndicator />}
    <Text style={styles.message}>
      {loading ? 'Opening group chat…' : error || 'Chat is unavailable.'}
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fallback: { flex: 1, padding: 22, gap: 18, backgroundColor: '#f7f9fc' },
  back: { alignSelf: 'flex-start', paddingVertical: 8 },
  backText: { color: '#1769c2', fontSize: 16, fontWeight: '600' },
  message: { color: '#536579', fontSize: 14 },
  notice: { padding: 8, fontSize: 12, color: '#9f2d2d', backgroundColor: '#fff4f1' },
});
