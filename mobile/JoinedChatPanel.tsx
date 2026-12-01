import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import ChatScreen from './ChatScreen';
import {chatWindowOpen119} from './chatWindow119';
import type {ChatWindowActivity119} from './chatWindow119';
import {useGroupWindow309} from './useGroupWindow309';
import {joinedChatDenied118,nextJoinedChatRefresh118,safeJoinedChat118} from './joinedChatResilience118';
import {nextGroupSendOwner202,currentGroupSend202} from './groupSendOwner202';
import {nextGroupHistoryScope221,beginGroupHistoryRead221,acceptGroupHistory221,barrierGroupHistoryWrite221,revokeGroupHistory223} from './groupHistoryClock221';
import type {GroupHistoryClock221,GroupHistoryTicket221} from './groupHistoryClock221';
import {reactionWriteAndRefresh220} from './reactionWriteAndRefresh220';
import {verifiedGroupReactionAck241,verifiedQuickHeartAck245} from './groupReactionAck241';
import {canWriteJoinedChat230} from './joinedChatAuthorization230';
import {uploadGroupMedia} from './groupMedia';
import type * as ImagePicker from 'expo-image-picker';
import {useChatDraft} from './useChatDraft';
import type { ChatAccess, ChatMessage, ChatMember } from './ChatScreen';
import type { SharedSocialProfile } from './socialProfile';
import type { FriendAction, Friendship } from './friends';
import type { DirectPeer } from './directMessages';

type ActivitySummary = ChatWindowActivity119 & { id: string; title: string; location_name?:string|null };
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
 * RPC controls membership and read access; v300 also closes at event end.
 */
export default function JoinedChatPanel({
  activity, token, userId, isForeground, request, onBack, onOpenDirectMessage,
  backAccessibilityLabel = 'Back to My Events', onIncomingRead, onForwardText,
  onOpenActivityDetails99,
}: Props) {
  const [chat, setChat] = useState<ChatAccess | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft, draftReady250, draftError250, retryDraft250] =
    useChatDraft(userId, 'group', activity.id);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryRequest118, setRetryRequest118] = useState(0);
  const latestReadReported = useRef('');
  const windowOpen309=useGroupWindow309(activity,isForeground);
  const currentWindow309=()=>chatWindowOpen119(activity,Date.now());
  // Reusing the standalone screen for A -> B -> A must never show previous
  // group's history or apply a late fetch/POST to the new instance.
  // A return from the background is a new authorization session. Avoid
  // displaying cached private history even for one frame before revalidation.
  const currentScope204=[activity.id,userId,token,
    isForeground?'foreground':'background',windowOpen309?'live':'expired'].join('|');
  const currentOwner204=useRef({scope:currentScope204,revision:0});
  currentOwner204.current=nextGroupSendOwner202(currentOwner204.current,currentScope204);
  const historyClock221=useRef<GroupHistoryClock221>({
    scope:currentScope204,revision:0,lastStarted:0,lastApplied:0,writeBarrier:0,
  });
  historyClock221.current=nextGroupHistoryScope221(historyClock221.current,currentScope204);
  function startHistoryRead221():GroupHistoryTicket221{
    const value=beginGroupHistoryRead221(historyClock221.current);
    historyClock221.current=value.clock;return value.ticket;
  }
  function applyHistoryRead221(ticket:GroupHistoryTicket221,rows:ChatMessage[]):boolean{
    const before=historyClock221.current;
    const after=acceptGroupHistory221(before,ticket);
    if(after===before)return false;
    historyClock221.current=after;setMessages(rows);return true;
  }
  function noteHistoryWrite221(){
    historyClock221.current=barrierGroupHistoryWrite221(historyClock221.current);
  }
  const verifiedHistoryRevision230=useRef<number|null>(null);
  function joinedWritesVerified230():boolean{
    if(!currentWindow309())return false;
    return canWriteJoinedChat230({
      status:chat?.status??null,hasError:!!error,loading,isForeground,
      verifiedOwnerRevision:verifiedRevision204,
      currentOwnerRevision:currentOwner204.current.revision,
      verifiedHistoryRevision:verifiedHistoryRevision230.current,
      currentHistoryRevision:historyClock221.current.revision,
    });
  }
  function revokeHistory223(){
    historyClock221.current=revokeGroupHistory223(historyClock221.current);
    verifiedHistoryRevision230.current=null;
  }

  const [verifiedRevision204,setVerifiedRevision204]=useState<number|null>(null);
  useEffect(()=>{latestReadReported.current='';},[activity.id,userId,token]);

  useEffect(()=>{
    if(windowOpen309)return;
    revokeHistory223();setChat(null);setMessages([]);
    setVerifiedRevision204(null);setLoading(false);
    setError('This activity chat is closed.');
  },[activity.id,windowOpen309]);

  useEffect(() => {
    if (!isForeground || !windowOpen309) return;
    let active = true;
    const startedRevision204=currentOwner204.current.revision;
    let consecutiveFailures118 = 0;
    let accessDenied118 = false;
    let timer118: ReturnType<typeof setTimeout> | undefined;
    // Expire previous write access synchronously before React rerenders.
    verifiedHistoryRevision230.current=null;
    setLoading(true);
    setError('Verifying chat access…');
    async function refresh() {
      if (!active || !currentWindow309()) return;
      try {
        const ticket221=startHistoryRead221();
        const [access, rows] = await Promise.all([
          request<ChatAccess>(`/activities/${activity.id}/chat-access`, token),
          request<ChatMessage[]>(`/activities/${activity.id}/messages`, token),
        ]);
        if (!active || !currentWindow309() || !currentGroupSend202(startedRevision204,currentOwner204.current)) return;
        if (!access || !['ACTIVE', 'READ_ONLY'].includes(access.status) || !Array.isArray(rows)) {
          throw new Error('Invalid verified chat response');
        }
        // Authorization is independent from snapshot ordering. A confirmed
        // READ_ONLY transition must apply even if this GET began before a
        // local Send/reaction and its history is rejected by the write barrier.
        if(historyClock221.current.revision!==ticket221.revision)return;
        verifiedHistoryRevision230.current=ticket221.revision;
        setChat(access);
        applyHistoryRead221(ticket221,rows);
        setVerifiedRevision204(startedRevision204);
        setError('');
        consecutiveFailures118 = 0;
        accessDenied118 = false;
      } catch (reason) {
        if (!active || !currentWindow309() || !currentGroupSend202(startedRevision204,currentOwner204.current)) return;
        // A timeout does not erase messages but immediately suspends writes.
        verifiedHistoryRevision230.current=null;
        consecutiveFailures118 = Math.min(4, consecutiveFailures118 + 1);
        accessDenied118 = joinedChatDenied118(reason);
        if (accessDenied118) {
          // Expire all pending reaction/history and Send/Edit/Delete callbacks
          // before clearing private UI. A stale completion cannot repopulate it.
          revokeHistory223();
          setChat(null);
          setMessages([]);
          setVerifiedRevision204(null);
          setError('Chat is unavailable. You may no longer have access to this activity.');
        } else {
          // Keep confirmed history, but no further writes until revalidated.
          setError('Unable to verify chat access. Messages are temporarily read-only.');
        }
      } finally {
        if (active && currentWindow309() && currentGroupSend202(startedRevision204,currentOwner204.current)) {
          setLoading(false);
          timer118 = setTimeout(() => { void refresh(); },
            nextJoinedChatRefresh118(consecutiveFailures118, accessDenied118));
        }
      }
    }
    void refresh();
    return () => { active = false; if (timer118) clearTimeout(timer118); };
  }, [activity.id, activity.start_at, activity.end_at, activity.status, userId, token, isForeground, request, retryRequest118, windowOpen309]);

  // Only a chat actually displayed to the member advances its read position.
  useEffect(() => {
    if(!currentWindow309())return;
    if (!chat || !isForeground ||
      !currentGroupSend202(verifiedRevision204??-1,currentOwner204.current)) return;
    const latest = messages.filter(message => message.sender_id !== userId)
      .map(message => message.sent_at)
      .filter(time => Number.isFinite(Date.parse(time)))
      .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
    if (!latest || (latestReadReported.current &&
        Date.parse(latest) <= Date.parse(latestReadReported.current))) return;
    latestReadReported.current = latest;
    onIncomingRead(activity.id, latest);
  }, [activity.id, token, chat, isForeground, messages, userId, onIncomingRead,verifiedRevision204]);

  async function send(content: string, replyToId?: string): Promise<ChatMessage> {
    const text = content.trim();
    if(!text||!joinedWritesVerified230()){
      throw new Error('Chat is not writable.');
    }
    // Do not quote-retry 422: that would silently change the meaning of Reply.
    // A reply is always persisted with its real source message UUID.
    const startedRevision204=currentOwner204.current.revision;
    const startedHistoryRevision223=historyClock221.current.revision;
    const saved = await request<ChatMessage>(`/activities/${activity.id}/messages`, token, 'POST',
      replyToId ? { content: text, reply_to_id: replyToId } : { content: text });
    if (!saved?.id) throw new Error('Server did not confirm your message.');
    if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)){
      if(historyClock221.current.revision===startedHistoryRevision223){
        noteHistoryWrite221();
        setMessages(previous => previous.some(message => message.id === saved.id)
          ? previous : [...previous, saved]);
      }
    }
    // Foreground polling will load the authoritative server snapshot.
    return saved;
  }

  async function editMessage(messageId:string,content:string):Promise<ChatMessage>{
    if(!joinedWritesVerified230())throw Error('Chat is not writable.');
    const startedRevision204=currentOwner204.current.revision;
    const startedHistoryRevision223=historyClock221.current.revision;
    const saved=await request<ChatMessage>(
      `/activities/${activity.id}/messages/${messageId}`,token,'PATCH',{content});
    if(!saved?.id||saved.id!==messageId)throw Error('Edit was not confirmed.');
    if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)){
      if(historyClock221.current.revision===startedHistoryRevision223){
        noteHistoryWrite221();
        setMessages(old=>old.map(row=>row.id===messageId?{...row,...saved}:row));
      }
    }
    return saved;
  }
  async function deleteMessage(messageId:string):Promise<ChatMessage>{
    if(!joinedWritesVerified230())throw Error('Chat is not writable.');
    const startedRevision204=currentOwner204.current.revision;
    const startedHistoryRevision223=historyClock221.current.revision;
    const saved=await request<ChatMessage>(
      `/activities/${activity.id}/messages/${messageId}`,token,'DELETE');
    if(!saved?.id||saved.id!==messageId||!saved.deleted_at)throw Error('Deletion was not confirmed.');
    if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)){
      if(historyClock221.current.revision===startedHistoryRevision223){
        noteHistoryWrite221();
        setMessages(old=>old.map(row=>row.id===messageId?{...row,...saved}:row));
      }
    }
    return saved;
  }
  async function sendUploadedMedia(asset: ImagePicker.ImagePickerAsset,stillAuthorized:()=>boolean): Promise<void> {
    if(!joinedWritesVerified230())throw Error('Chat is not writable.');
    const startedRevision204=currentOwner204.current.revision;
    const startedHistoryRevision223=historyClock221.current.revision;
    const canDispatch327=()=>stillAuthorized()&&currentWindow309()&&
      currentGroupSend202(startedRevision204,currentOwner204.current)&&
      historyClock221.current.revision===startedHistoryRevision223&&joinedWritesVerified230();
    const saved=await uploadGroupMedia<ChatMessage>(activity.id,token,asset,canDispatch327);
    if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)){
      if(historyClock221.current.revision===startedHistoryRevision223){
        noteHistoryWrite221();
        setMessages(previous=>previous.some(message=>message.id===saved.id)?previous:[...previous,saved]);
      }
    }
  }

  async function sendMedia(content: string): Promise<boolean> {
    if(!joinedWritesVerified230())return false;
    const startedRevision204=currentOwner204.current.revision;
    const startedHistoryRevision223=historyClock221.current.revision;
    try {
      await send(content);
      return currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)&&
        historyClock221.current.revision===startedHistoryRevision223;
    } catch (reason) {
      if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)&&
         historyClock221.current.revision===startedHistoryRevision223)
        Alert.alert('ActivityMap', reason instanceof Error ? reason.message : 'Unable to send media.');
      return false;
    }
  }

  async function react(messageId: string, emoji: string, quickAdd245=false): Promise<boolean> {
    if(quickAdd245&&emoji!=='❤️')return false;
    if(!joinedWritesVerified230())return false;
    const startedRevision204=currentOwner204.current.revision;
    const historyRevision221=historyClock221.current.revision;
    const stillCurrent=()=>currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)&&
      historyClock221.current.revision===historyRevision221&&isForeground;
    try {
      return await reactionWriteAndRefresh220(
        () => request(`/activities/${activity.id}/messages/reactions${quickAdd245?'/quick-heart':''}`, token, 'POST',
          quickAdd245?{message_id:messageId}:{message_id:messageId,emoji}).then(result=>{
            if(!verifiedGroupReactionAck241(result,messageId,emoji)||
               (quickAdd245&&!verifiedQuickHeartAck245(result,messageId)))
              throw new Error('Reaction was not confirmed by the server.');
            if(stillCurrent())noteHistoryWrite221();
            return result;
          }),
        () => {
          const ticket=startHistoryRead221();
          return request<ChatMessage[]>(`/activities/${activity.id}/messages`, token)
            .then(rows=>({ticket,rows}));
        },
        snapshot=>{applyHistoryRead221(snapshot.ticket,snapshot.rows);},
        stillCurrent,
      );
    } catch {
      if(stillCurrent())
        Alert.alert('ActivityMap', 'Reaction could not be saved. Please retry.');
      return false;
    }
  }

  const verifiedChat118 =
    currentGroupSend202(verifiedRevision204??-1,currentOwner204.current)
      ?safeJoinedChat118(chat, !error && !loading && isForeground):null;
  if (!windowOpen309) return <View style={styles.fallback}>
    <Pressable accessibilityRole="button" accessibilityLabel={backAccessibilityLabel}
      onPress={onBack} style={styles.back}>
      <Text style={styles.backText}>‹ {backAccessibilityLabel}</Text>
    </Pressable>
    <Text accessibilityLiveRegion="polite" style={styles.message}>This activity chat is closed.</Text>
  </View>;
  if (verifiedChat118) {
    return <View style={styles.root}>
      {!!error && <View style={styles.retryBar118}>
        <Text style={styles.notice}>{error}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Retry chat connection"
          onPress={() => setRetryRequest118(value => value + 1)} disabled={loading}
          style={styles.retryButton118}>
          <Text style={styles.retryText118}>{loading ? 'Checking…' : 'Retry now'}</Text>
        </Pressable>
      </View>}
      <ChatScreen title={activity.title} userId={userId} isForeground={isForeground} chat={verifiedChat118}
        historyReadSeq248={historyClock221.current.lastApplied}
            historyWriteBarrier248={()=>historyClock221.current.writeBarrier}
        activity99={activity}
        onOpenActivityDetails99={onOpenActivityDetails99
          ?()=>{if(chat&&isForeground)onOpenActivityDetails99(activity.id);}
          :undefined}
        messages={messages} draft={draft} busy={busy}
        onDraftChange={setDraft}
        draftReady250={draftReady250} draftError250={draftError250}
        onRetryDraft250={retryDraft250}
        onSend={send} onReact={react}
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
      <Text style={styles.backText}>‹ {backAccessibilityLabel}</Text>
    </Pressable>
    {loading && <ActivityIndicator color="#AAAFFF" />}
    <Text style={styles.message}>
      {loading ? 'Opening group chat…' : error || 'Chat is unavailable.'}
    </Text>
    {!loading && !!error && <Pressable accessibilityRole="button"
      accessibilityLabel="Retry chat connection"
      onPress={() => setRetryRequest118(value => value + 1)}
      style={styles.retryButton118}>
      <Text style={styles.retryText118}>Retry now</Text>
    </Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fallback: { flex: 1, padding: 22, gap: 18, backgroundColor: '#101116' },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 5 },
  backText: { color: '#C6C8FF', fontSize: 16, fontWeight: '700' },
  message: { color: '#D6D8E7', fontSize: 14, lineHeight: 21 },
  retryBar118: { flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 10, backgroundColor: '#34252D' },
  retryButton118: { minHeight: 44, minWidth: 96, alignItems: 'center',
    justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10,
    backgroundColor: '#34385B' },
  retryText118: { color: '#F1F1FF', fontWeight: '700' },
  notice: { flex: 1, paddingVertical: 8, fontSize: 12, color: '#FFC4C9' },
});
