import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import ChatScreen from './ChatScreen';
import type { ChatAccess, ChatMessage, ChatMember } from './ChatScreen';
import { ApiHttpError } from './api';
import { legacyQuotedReplyContent } from './chatMedia';

type ActivitySummary = { id: string; title: string };
type Request = <T>(path: string, token?: string, method?: string, body?: unknown) => Promise<T>;

type Props = {
  activity: ActivitySummary;
  token: string;
  userId: string;
  isForeground: boolean;
  request: Request;
  onBack: () => void;
  backAccessibilityLabel?: string;
  onIncomingRead: (activityId: string, newestIncomingAt: string) => void;
};

/**
 * A standalone chat entered from My Events. It intentionally does not touch
 * Explore's selected activity or scroll position. The server's chat-access
 * RPC controls membership, read-only status and the 20-hour closing rule.
 */
export default function JoinedChatPanel({
  activity, token, userId, isForeground, request, onBack,
  backAccessibilityLabel = 'Back to My Events', onIncomingRead,
}: Props) {
  const [chat, setChat] = useState<ChatAccess | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sendInFlight = useRef(false);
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

  async function send(replyToId?: string, media?: string): Promise<boolean> {
    const text = (media ?? draft).trim();
    if (!chat || chat.status !== 'ACTIVE' || !text || sendInFlight.current) return false;
    sendInFlight.current = true;
    setBusy(true);
    try {
      let usedLegacyQuote = false;
      try {
        await request(`/activities/${activity.id}/messages`, token, 'POST',
          replyToId ? { content: text, reply_to_id: replyToId } : { content: text });
      } catch (reason) {
        // Older API containers reject the new reply_to_id with HTTP 422.
        // Retry ONLY a definitive validation rejection, never a timeout or 5xx,
        // because those may have already saved the original message.
        if (!(replyToId && reason instanceof ApiHttpError && reason.status === 422)) throw reason;
        const original = messages.find(message => message.id === replyToId);
        const quoted = legacyQuotedReplyContent(text, original);
        if (!quoted) throw reason;
        await request(`/activities/${activity.id}/messages`, token, 'POST', { content: quoted });
        usedLegacyQuote = true;
      }
      if (media === undefined) setDraft(previous => previous.trim() === text ? '' : previous);
      if (usedLegacyQuote) Alert.alert('Reply sent as quote',
        'This server still needs the reply update. Your message was sent with a text quote instead.');
      const rows = await request<ChatMessage[]>(`/activities/${activity.id}/messages`, token);
      setMessages(rows);
      setError('');
      return true;
    } catch {
      Alert.alert('ActivityMap', 'Message could not be sent. Check your connection and chat access.');
      return false;
    } finally {
      setBusy(false);
      sendInFlight.current = false;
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
        messages={messages} draft={draft} busy={busy}
        onDraftChange={setDraft} onSend={send} onReact={react}
        onSendMedia={content => send(undefined, content)} onBack={onBack}
        backAccessibilityLabel={backAccessibilityLabel}
        onLoadMembers={() => request<ChatMember[]>(`/activities/${activity.id}/members`, token)} />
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
