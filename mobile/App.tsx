import React, { useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { ActivityIndicator, Alert, AppState, Button, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { Platform } from 'react-native';
import { TILE_URL } from './mapTiles';
import OrganizerPanel from './OrganizerPanel';
import ChatScreen from './ChatScreen';
import type { ChatMember } from './ChatScreen';
import JoinedChatPanel from './JoinedChatPanel';
import ChatInboxPanel from './ChatInboxPanel';
import { buildChatInbox } from './chatInbox';
import type { InboxRow } from './chatInbox';
import BottomTabs from './BottomTabs';
import type { MainTab } from './BottomTabs';
import ProfilePanel from './ProfilePanel';
import { displayEventTime } from './timeUI';
import { api, ApiHttpError } from './api';
import { legacyQuotedReplyContent } from './chatMedia';
import { SessionEpoch } from './sessionEpoch';
import { SessionVault } from './sessionVault';
import { QuickAccountVault } from './quickAccountVault';
import { ReadTracker, unreadByActivity, unreadCount } from './unreadTracker';
import type { IncomingChatEvent, ReadMarkers } from './unreadTracker';
import { filterDiscoverableActivities } from './discovery';

type Activity = {
  id: string; organizer_id?: string; title: string; description: string; category: string; latitude: number; longitude: number;
  location_name: string; start_at: string; end_at: string; capacity: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'; attendance_enabled: boolean; registration_open: boolean;
};
type Participation = {
  activity_id: string; left_at: string | null; attendance_status: 'JOINED' | 'CHECKED_IN';
  checked_in_at: string | null; check_in_method: 'RFID' | 'MANUAL' | null; activity?: Activity | null;
};
type Chat = { chat_id: string; status: 'ACTIVE' | 'READ_ONLY'; closes_at: string; notice: string | null };
type Message = { id: string; sender_id: string; content: string; sent_at: string; sender_name?: string | null; reply_to_id?: string | null; reactions?: { emoji: string; count: number; mine: boolean }[] };
type AuthSession = { access_token: string; refresh_token: string; expires_in: number; token_type: string; email?: string };

export default function App() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [registrationUsername, setRegistrationUsername] = useState('');
  const [username, setUsername] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [quickEmails, setQuickEmails] = useState<string[]>([]);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [token, setToken] = useState<string>();
  const [userId, setUserId] = useState<string>();
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string>();
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number>();
  const [items, setItems] = useState<Activity[]>([]);
  const [mine, setMine] = useState<Participation[]>([]);
  const [organizedChats, setOrganizedChats] = useState<Activity[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxError, setInboxError] = useState('');
  const [inboxRefreshTick, setInboxRefreshTick] = useState(0);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Activity | null>(null);
  const [membership, setMembership] = useState<Participation | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [joinedChatActivity, setJoinedChatActivity] = useState<Activity | null>(null);
  const [joinedChatOrigin, setJoinedChatOrigin] = useState<'joined' | 'chats' | 'organize'>('joined');
  const [busy, setBusy] = useState(false);
  const [restoringSession, setRestoringSession] = useState(true);
  const sessionVault = useRef(new SessionVault(SecureStore));
  const quickVault = useRef(new QuickAccountVault(SecureStore));
  const readTracker = useRef(new ReadTracker(SecureStore));
  const [readMarkers, setReadMarkers] = useState<ReadMarkers | null>(null);
  const [incomingEvents, setIncomingEvents] = useState<IncomingChatEvent[]>([]);
  const actionInFlight = useRef(false);
  const sessionEpoch = useRef(new SessionEpoch());
  const selectedEventId = useRef<string | null>(null);
  const [connection, setConnection] = useState('');
  const [screen, setScreen] = useState<MainTab>('explore');
  const [isForeground, setIsForeground] = useState(AppState.currentState !== 'background');
  const [discoveryNow, setDiscoveryNow] = useState(Date.now());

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
    setDiscoveryNow(Date.now());
    const interval = setInterval(() => setDiscoveryNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, [isForeground]);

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
          if (reason instanceof Error && reason.message === 'Please sign in again.') {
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
    if (freshLogin) {
      sessionEpoch.current.invalidate();
      // Login intentionally advances the generation while inside action().
      // Release its busy lock here, otherwise the old action's finally ignores it.
      actionInFlight.current = false;
      setBusy(false);
      setUserId(undefined); setDisplayName(null); setUsername(null); setMine([]); setSelected(null);
      setMembership(null); setChat(null); setMessages([]); setDraft(''); setChatOpen(false);
      setJoinedChatActivity(null);
      setJoinedChatOrigin('joined');
      setOrganizedChats([]); setInboxError('');
    }
    if (sessionEmail.trim()) setEmail(sessionEmail.trim());
    setRefreshToken(session.refresh_token);
    setSessionExpiresAt(Date.now() + Math.max(30, session.expires_in) * 1000);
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
  async function loadActivities() { setItems(await api<Activity[]>('/activities')); }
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
    void api<Activity[]>('/activities')
      .then(rows => {
        if (!active) return;
        setItems(rows);
        setConnection(previous => previous === 'Unable to load activities. Tap Refresh.' ? '' : previous);
      })
      .catch(() => {
        if (active) setConnection('Unable to load activities. Tap Refresh.');
      });
    return () => { active = false; };
  }, [isForeground]);
  useEffect(() => {
    let active = true;
    const generation = sessionEpoch.current.snapshot();
    if (!token) { setUserId(undefined); setDisplayName(null); setUsername(null); return; }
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
    let inFlight = false;
    const generation = sessionEpoch.current.snapshot();
    async function poll() {
      if (inFlight) return;
      inFlight = true;
      try {
        const rows = await api<IncomingChatEvent[]>('/me/chat-notifications', token);
        if (active && sessionEpoch.current.isCurrent(generation)) setIncomingEvents(rows);
      } catch {
        // Keep the last known state instead of fabricating a zero unread count.
      } finally { inFlight = false; }
    }
    void poll();
    const timer = setInterval(() => { void poll(); }, 15_000);
    return () => { active = false; clearInterval(timer); };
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
    if (!token || !refreshToken || !sessionExpiresAt) return;
    let cancelled = false;
    const generation = sessionEpoch.current.snapshot();
    const delay = Math.max(10_000, sessionExpiresAt - Date.now() - 90_000);
    const timeout = setTimeout(() => {
      void api<AuthSession>('/auth/refresh', undefined, 'POST', { refresh_token: refreshToken })
        .then(session => {
          if (!cancelled && sessionEpoch.current.isCurrent(generation)) {
            acceptSession(session); setConnection('');
          }
        })
        .catch(reason => {
          if (cancelled || !sessionEpoch.current.isCurrent(generation)) return;
          if (reason instanceof Error && reason.message === 'Please sign in again.') {
            void expireSession(email);
            Alert.alert('Session ended', 'Your saved login expired. Choose another saved account or sign in with your password.');
          } else {
            setConnection('Connection unavailable; retrying session refresh shortly.');
            setSessionExpiresAt(Date.now() + 25_000);
          }
        });
    }, delay);
    return () => { cancelled = true; clearTimeout(timeout); };
  }, [token, refreshToken, sessionExpiresAt]);

  // A refreshed JWT is still the same user's session. Keep an in-progress
  // chat message through refresh and temporary navigation to Organize.
  // Clear per-activity state only when the selected event changes.
  useEffect(() => {
    setMembership(null); setChat(null); setMessages([]); setDraft(''); setChatOpen(false);
  }, [selected?.id]);

  selectedEventId.current = selected?.id ?? null;

  // Poll the displayed activity so hardware confirmation becomes visible in the app.
  // Cleanup prevents responses for the previous account/event from overwriting the current view.
  useEffect(() => {
    if (!token || !selected || screen !== 'explore' || !isForeground) return;
    let active = true;
    let inFlight = false;
    const generation = sessionEpoch.current.snapshot();
    const id = selected.id;
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      try {
        const [p, details] = await Promise.all([
          api<Participation | null>(`/activities/${id}/participation`, token),
          api<Activity>(`/activities/${id}`, token),
        ]);
        if (!active || !sessionEpoch.current.isCurrent(generation)) return;
        setMembership(p); setSelected(details); setConnection('');
        // Keep the Explore list in sync with changes observed in a selected event.
        setItems(previous => previous.map(item => item.id === details.id ? details : item));
        try {
          const access = await api<Chat>(`/activities/${id}/chat-access`, token);
          const rows = await api<Message[]>(`/activities/${id}/messages`, token);
          if (active && sessionEpoch.current.isCurrent(generation)) { setChat(access); setMessages(rows); }
        } catch {
          if (active && sessionEpoch.current.isCurrent(generation)) { setChat(null); setMessages([]); }
        }
      } catch {
        if (active && sessionEpoch.current.isCurrent(generation)) {
          setConnection('Connection unavailable. Status may be out of date.');
          setChat(null); setMessages([]);
        }
      }
      finally { inFlight = false; }
    }
    void refresh();
    const timer = setInterval(() => { void refresh(); }, 2000);
    return () => { active = false; clearInterval(timer); };
  }, [token, selected?.id, screen, isForeground]);

  function clearLiveAccount() {
    sessionEpoch.current.invalidate();
    actionInFlight.current = false;
    setBusy(false);
    setConnection('');
    setToken(undefined); setUserId(undefined); setDisplayName(null); setUsername(null); setRefreshToken(undefined); setSessionExpiresAt(undefined);
    setReadMarkers(null); setIncomingEvents([]);
    setEmail(''); setName(''); setPassword(''); setSelected(null); setMine([]); setMembership(null); setChat(null); setMessages([]); setChatOpen(false);
    setJoinedChatActivity(null);
    setJoinedChatOrigin('joined'); setOrganizedChats([]); setInboxError('');
    setAuthMode('signin');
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
    void action(async () => {
      const saved = await quickVault.current.get(savedEmail);
      if (!saved) throw new Error('This account is no longer saved on this device.');
      setEmail(saved.email);
      try {
        const renewed = await api<AuthSession>('/auth/refresh', undefined, 'POST',
          { refresh_token: saved.refreshToken });
        acceptSession(renewed, true, saved.email);
        setPassword('');
      } catch (reason) {
        if (reason instanceof Error && reason.message === 'Please sign in again.') {
          const emails = await quickVault.current.forget(saved.email);
          setQuickEmails(emails);
          throw new Error('This saved login expired. Use your password once to sign in again.');
        }
        throw reason;
      }
    });
  }
  const visible = filterDiscoverableActivities(items, category, search, discoveryNow);
  const availableCategories = Array.from(new Map(
    filterDiscoverableActivities(items, '', '', discoveryNow)
      .map(activity => activity.category.trim())
      .filter(Boolean)
      .map(name => [name.toLocaleLowerCase(), name] as const)
  ).values()).sort((a, b) => a.localeCompare(b));
  const joined = membership !== null && membership.left_at === null;
  const unreadCounts = unreadByActivity(incomingEvents, readMarkers);
  const allUnread = unreadCount(unreadCounts);
  const inboxRows = buildChatInbox(mine, organizedChats, incomingEvents, unreadCounts, discoveryNow);
  const joinedIds = new Set(mine.map(row => row.activity_id));
  const joinedUnread = Object.entries(unreadCounts)
    .filter(([id]) => joinedIds.has(id)).reduce((sum, [, count]) => sum + count, 0);
  const organizerUnread = allUnread - joinedUnread;
  const newMessageActivity = Object.entries(unreadCounts).find(([, count]) => count > 0)?.[0];
  // The organizer callback must retain the account generation of this render,
  // not capture a newer generation after an old request eventually finishes.
  const renderedGeneration = sessionEpoch.current.snapshot();

  async function saveProfileName(value: string): Promise<void> {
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
        const renewed = await api<AuthSession>('/auth/refresh', undefined, 'POST',
          { refresh_token: refreshToken });
        if (sessionEpoch.current.isCurrent(generation)) {
          acceptSession(renewed);
          setConnection('');
        }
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
    if (!token || !userId) throw new Error('Sign in to set your username.');
    const generation = sessionEpoch.current.snapshot();
    const result = await api<{username: string}>('/me/username', token, 'PUT',
      { username: value });
    if (!sessionEpoch.current.isCurrent(generation)) throw new Error('Account changed. Try again.');
    setUsername(result.username);
  }

  function openChatFromInbox(row: InboxRow) {
    const activity = organizedChats.find(item => item.id === row.activity.id) ??
      mine.find(item => item.activity_id === row.activity.id)?.activity;
    if (!activity) return;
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

  async function sendChatMessage(replyToId?: string, media?: string): Promise<boolean> {
    if (!token || !selected || chat?.status !== 'ACTIVE' || !(media ?? draft).trim() || actionInFlight.current) return false;
    const text = (media ?? draft).trim();
    let sent = false;
    await action(async () => {
      const eventId = selected.id;
      const generation = sessionEpoch.current.snapshot();
      let usedLegacyQuote = false;
      try {
        await api(`/activities/${eventId}/messages`, token, 'POST',
          replyToId ? { content: text, reply_to_id: replyToId } : { content: text });
      } catch (reason) {
        if (!(replyToId && reason instanceof ApiHttpError && reason.status === 422)) throw reason;
        const original = messages.find(message => message.id === replyToId);
        const quoted = legacyQuotedReplyContent(text, original);
        if (!quoted) throw reason;
        await api(`/activities/${eventId}/messages`, token, 'POST', { content: quoted });
        usedLegacyQuote = true;
      }
      if (!sessionEpoch.current.isCurrent(generation) || selectedEventId.current !== eventId) return;
      if (usedLegacyQuote) Alert.alert('Reply sent as quote',
        'The backend still needs the reply update. Your reply was sent as quoted text.');
      sent = true;
      if (media === undefined) setDraft(current => current.trim() === text ? '' : current);
      const updated = await api<Message[]>(`/activities/${eventId}/messages`, token);
      if (sessionEpoch.current.isCurrent(generation) && selectedEventId.current === eventId) {
        setMessages(updated);
      }
    });
    return sent;
  }

  async function reactChatMessage(messageId: string, emoji: string): Promise<boolean> {
    if (!token || !selected || actionInFlight.current) return false;
    let saved = false;
    await action(async () => {
      const eventId = selected.id;
      const generation = sessionEpoch.current.snapshot();
      await api(`/activities/${eventId}/messages/reactions`, token, 'POST',
        { message_id: messageId, emoji });
      if (!sessionEpoch.current.isCurrent(generation) || selectedEventId.current !== eventId) return;
      saved = true;
      const updated = await api<Message[]>(`/activities/${eventId}/messages`, token);
      if (sessionEpoch.current.isCurrent(generation) && selectedEventId.current === eventId) {
        setMessages(updated);
      }
    });
    return saved;
  }

  return (
    <SafeAreaView style={styles.container}>
      {joinedChatActivity && token && userId
        ? <JoinedChatPanel key={userId + ':' + joinedChatActivity.id}
            activity={joinedChatActivity} token={token} userId={userId}
            isForeground={isForeground} request={api}
            onIncomingRead={markJoinedChatRead}
            backAccessibilityLabel={joinedChatOrigin === 'chats' ? 'Back to Chats' :
              joinedChatOrigin === 'organize' ? 'Back to Organize' : 'Back to My Events'}
            onBack={() => setJoinedChatActivity(null)} />
        : chatOpen && selected && chat && token
        ? <ChatScreen title={selected.title} userId={userId} chat={chat} messages={messages}
            draft={draft} busy={busy} onDraftChange={setDraft}
            onSend={sendChatMessage} onReact={reactChatMessage}
            onSendMedia={content => sendChatMessage(undefined, content)}
            onBack={() => setChatOpen(false)}
            onLoadMembers={() => api<ChatMember[]>(`/activities/${selected.id}/members`, token)} />
        : <>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>ActivityMap</Text>
        <Text style={styles.muted}>Discover campus activities. Join and meet up.</Text>
        {token && newMessageActivity && <Pressable accessibilityRole="button"
          accessibilityLabel="View new group messages" style={styles.unreadBanner}
          onPress={() => void action(async () => {
            const id = newMessageActivity;
            const generation = sessionEpoch.current.snapshot();
            const known = organizedChats.find(row => row.id === id) ??
              mine.find(row => row.activity_id === id)?.activity ??
              items.find(row => row.id === id);
            const activity = known ?? await api<Activity>(`/activities/${id}`, token);
            if (!sessionEpoch.current.isCurrent(generation)) return;
            setJoinedChatOrigin('chats');
            setScreen('chats');
            setJoinedChatActivity(activity);
          })}>
          <Text style={styles.unreadBannerText}>🔔 {allUnread > 99 ? '99+' : allUnread} new group messages · View</Text>
        </Pressable>}
        {restoringSession || switchingAccount ? <View style={styles.section}>
          <ActivityIndicator />
          <Text style={styles.muted}>Restoring your secure sign-in…</Text>
        </View> : !token ? <View style={styles.section}>
          <Text style={styles.subtitle}>{authMode === 'signin' ? 'Welcome back' : 'Create an account'}</Text>
          {authMode === 'signin' && quickEmails.length > 0 && <View style={styles.quickAccounts}>
            <Text style={styles.quickTitle}>Saved test accounts</Text>
            <Text style={styles.muted}>Choose a saved account to sign in without a password.</Text>
            {quickEmails.map(savedEmail => <Pressable key={savedEmail}
              accessibilityRole="button" accessibilityLabel={`Sign in as ${savedEmail}`}
              style={styles.quickAccount} disabled={busy}
              onPress={() => signInWithSavedAccount(savedEmail)}>
              <Text style={styles.quickAccountEmail} numberOfLines={1}>{savedEmail}</Text>
              <Text style={styles.quickAccountArrow}>›</Text>
            </Pressable>)}
          </View>}
          {authMode === 'register' && <TextInput style={styles.input}
            placeholder="Display name for registration" value={name} onChangeText={setName}
            autoCapitalize="words" autoComplete="name" />}
          {authMode === 'register' && <TextInput style={styles.input}
            placeholder="Choose username (e.g. sayenooo)" value={registrationUsername}
            onChangeText={setRegistrationUsername} autoCapitalize="none"
            autoCorrect={false} maxLength={30} />}
          <TextInput style={styles.input}
            placeholder={authMode === 'signin' ? 'Email or username' : 'Email'}
            autoCapitalize="none"
            keyboardType="default" autoCorrect={false}
            autoComplete="email" textContentType="username"
            value={email} onChangeText={setEmail} />
          <TextInput style={styles.input} placeholder="Password" secureTextEntry
            autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
            textContentType={authMode === 'register' ? 'newPassword' : 'password'}
            value={password} onChangeText={setPassword} />
          {authMode === 'signin' ? <View style={styles.buttons}>
            <Button title="Sign in" disabled={busy} onPress={() => void action(async () => {
              const normalizedEmail = email.trim();
              const result = await api<AuthSession>('/auth/login', undefined, 'POST',
                { identifier: normalizedEmail, password });
              acceptSession(result, true, result.email ?? normalizedEmail); setPassword('');
            })} />
            <Button title="Forgot password?" disabled={busy} onPress={() => void action(async () => {
              if (!email.trim()) throw new Error('Enter your account email above first.');
              if (email.trim().startsWith('@') || !email.includes('@')) {
                throw new Error('For password recovery, enter your email address rather than username.');
              }
              await api('/auth/forgot-password', undefined, 'POST', { email: email.trim() });
              Alert.alert('Check your email', 'If an account exists, you may receive a password reset link. Check spam too.');
            })} />
            <Button title="Create account" disabled={busy} onPress={() => {
              setAuthMode('register'); setPassword('');
            }} />
          </View> : <View style={styles.buttons}>
            <Button title="Register" disabled={busy} onPress={() => void action(async () => {
              const requestedHandle = registrationUsername.trim().toLowerCase().replace(/^@/, '');
              if (!/^[a-z][a-z0-9_]{2,29}$/.test(requestedHandle)) {
                throw new Error('Username must have 3–30 letters, numbers or underscores.');
              }
              await api('/auth/register', undefined, 'POST', {
                display_name: name, email: email.trim(), password, username: requestedHandle,
              });
              Alert.alert('Registration requested', 'Check your email if verification is enabled.');
              setAuthMode('signin'); setPassword('');
            })} />
            <Button title="Back to sign in" disabled={busy} onPress={() => {
              setAuthMode('signin'); setPassword('');
            }} />
          </View>}
          <Text style={styles.muted}>Only refresh tokens are saved in iPhone secure storage, never passwords. Use Switch account in Profile to change test accounts without typing again.</Text>
        </View> : null}
        {busy && <ActivityIndicator />}

        {(!token || screen === 'explore') && <View style={styles.section}>
          <View style={styles.buttons}>
            <Text style={styles.subtitle}>Explore</Text>
            <Button title="Refresh" disabled={busy} onPress={() => void action(async () => { await loadActivities(); await loadMine(); setConnection(''); })} />
          </View>
          <TextInput style={styles.input} placeholder="Search activities or places" value={search}
            onChangeText={setSearch} autoCapitalize="none" />
          <TextInput style={styles.input} placeholder="Filter by category" value={category} onChangeText={setCategory} />
          {availableCategories.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={styles.chips} contentContainerStyle={styles.chipContent}>
            <Pressable accessibilityRole="button" accessibilityLabel="All categories"
              onPress={() => setCategory('')} style={[styles.chip, !category && styles.activeChip]}>
              <Text style={[styles.chipLabel, !category && styles.activeChipLabel]}>All</Text>
            </Pressable>
            {availableCategories.map(option => {
              const selectedChip = option.toLocaleLowerCase() === category.trim().toLocaleLowerCase();
              return <Pressable key={option} accessibilityRole="button"
                accessibilityLabel={`Filter by ${option}`}
                onPress={() => setCategory(option)} style={[styles.chip, selectedChip && styles.activeChip]}>
                <Text style={[styles.chipLabel, selectedChip && styles.activeChipLabel]}>{option}</Text>
              </Pressable>;
            })}
          </ScrollView>}
          <MapView provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined} style={styles.map} mapType={Platform.OS === 'android' && TILE_URL ? 'none' : 'standard'} initialRegion={{ latitude: 37.5503, longitude: 127.0731, latitudeDelta: 0.04, longitudeDelta: 0.04 }}>
            {TILE_URL && <UrlTile urlTemplate={TILE_URL} tileSize={256} />}
            {visible.map(a => <Marker key={a.id} coordinate={{ latitude: a.latitude, longitude: a.longitude }}
              title={a.title} description={a.location_name} onPress={() => setSelected(a)} />)}
          </MapView>
          {TILE_URL && <Text style={styles.muted}>© OpenStreetMap contributors · Map tiles by configured provider</Text>}
          {!visible.length && <Text>No matching activities.</Text>}
          {visible.slice(0, 20).map(activity => <View key={activity.id} style={styles.message}>
            <Text style={styles.subtitle}>{activity.title}</Text>
            <Text style={styles.muted}>{activity.category} · {activity.location_name}</Text>
            <Text style={styles.muted}>{displayEventTime(activity.start_at)}</Text>
            <Button title="View activity" onPress={() => setSelected(activity)} />
          </View>)}
          {visible.length > 20 && <Text style={styles.muted}>Showing 20 of {visible.length} events. Narrow your search to find more.</Text>}
        </View>}
        {token && screen === 'joined' && <View style={styles.section}>
          <Text style={styles.subtitle}>My Activities</Text>
          {!mine.length && <Text>Activities you join appear here.</Text>}
          {mine.map(p => p.activity && <View key={p.activity_id} style={styles.message}>
            <View style={styles.activityTitleRow}>
              <Text style={styles.subtitle}>{p.activity.title}</Text>
              {!!unreadCounts[p.activity_id] &&
                <Text style={styles.unreadInline}>{unreadCounts[p.activity_id] > 99 ? '99+' : unreadCounts[p.activity_id]} new</Text>}
            </View>
            <Text style={styles.muted}>{displayEventTime(p.activity.start_at)} · {p.attendance_status}</Text>
            <View style={styles.buttons}>
              {p.left_at === null && <Button title="Open chat" disabled={!userId || busy}
                onPress={() => { setJoinedChatOrigin('joined'); setJoinedChatActivity(p.activity!); }} />}
              <Button title="Event details"
                onPress={() => { setSelected(p.activity!); setScreen('explore'); }} />
            </View>
          </View>)}
        </View>}
        {token && screen === 'chats' && <ChatInboxPanel rows={inboxRows}
          loading={inboxLoading} error={inboxError}
          onRefresh={() => setInboxRefreshTick(value => value + 1)}
          onOpen={openChatFromInbox} />}
        {token && screen === 'profile' && <ProfilePanel email={email} displayName={displayName} userId={userId}
          activeEvents={mine.filter(event => event.left_at === null).length}
          checkedInEvents={mine.filter(event => event.left_at === null && event.attendance_status === 'CHECKED_IN').length}
          onSaveName={saveProfileName} onSaveUsername={saveUsername} username={username} onSignOut={logout}
          onSwitchAccount={() => { void switchAccount(); }} />}
        {token && screen === 'organize' && <OrganizerPanel token={token}
          isForeground={isForeground} request={api} unreadByActivity={unreadCounts}
          onOpenMessages={activity => {
            setJoinedChatOrigin('organize'); setJoinedChatActivity(activity);
          }}
          onSaved={async (activity, openAfterSave = true) => {
            if (!sessionEpoch.current.isCurrent(renderedGeneration)) return;
            const generation = renderedGeneration;
            const refreshes = await Promise.allSettled([loadActivities(), loadMine()]);
            if (!sessionEpoch.current.isCurrent(generation)) return;
            if (refreshes.some(result => result.status === 'rejected')) {
              setConnection('Activity saved. Some lists could not refresh; try Refresh later.');
            }
            setSelected(previous => openAfterSave || previous?.id === activity.id ? activity : previous);
            if (openAfterSave) setScreen('explore');
          }} />}
        {!!connection && <Text style={styles.error}>{connection}</Text>}
        {selected && (!token || screen === 'explore') && <View style={styles.section}>
          <View style={styles.buttons}>
            <Text style={styles.subtitle}>{selected.title}</Text>
            <Button title="Close" onPress={() => setSelected(null)} />
          </View>
          <Text>{selected.description}</Text>
          <Text>{selected.category} · {selected.location_name}</Text>
          <Text>{displayEventTime(selected.start_at)} – {displayEventTime(selected.end_at)}</Text>
          <Text>Capacity: {selected.capacity ?? 'No limit'} · {selected.status}</Text>
          <Text>{selected.attendance_enabled ? 'Arrival confirmation available at this event.' : 'No arrival check-in required.'}</Text>
          {membership?.attendance_status === 'CHECKED_IN' && <Text style={styles.confirmed}>
            Checked-In · {membership.check_in_method} · {displayEventTime(membership.checked_in_at!)}
          </Text>}
          {joined && membership.attendance_status === 'JOINED' && <Text>Joined{selected.attendance_enabled ? ' · arrival unconfirmed' : ''}</Text>}
          {!token ? <Text>Sign in to join and access participant chat.</Text>
            : !userId ? <Text>Checking your account…</Text>
            : selected.organizer_id === userId ? <Text>You organize this event and already have chat access.</Text>
            : <View style={styles.buttons}>
            <Button title={joined ? 'Leave activity' : 'Join activity'} disabled={busy || (!joined && (!selected.registration_open || selected.status !== 'ACTIVE' || Date.parse(selected.end_at) <= Date.now()))}
              onPress={() => void action(async () => {
                const eventId = selected.id;
                const generation = sessionEpoch.current.snapshot();
                await api(`/activities/${eventId}/join`, token, joined ? 'DELETE' : 'POST');
                if (!sessionEpoch.current.isCurrent(generation)) return;
                if (joined && selectedEventId.current === eventId) { setChat(null); setMessages([]); setChatOpen(false); }
                const updated = await api<Participation | null>(`/activities/${eventId}/participation`, token);
                if (sessionEpoch.current.isCurrent(generation) && selectedEventId.current === eventId) {
                  setMembership(updated);
                }
                await loadMine();
              })} />
          </View>}
          {chat && <View style={styles.chatEntry}>
            <View style={styles.chatEntryText}>
              <Text style={styles.subtitle}>Group chat{!!unreadCounts[selected.id] ? ` · ${unreadCounts[selected.id]} new` : ''}</Text>
              <Text style={styles.muted}>{messages.length} messages · {chat.status === 'ACTIVE' ? 'Open for messaging' : 'Read-only'}</Text>
            </View>
            <Button title="Open chat" onPress={() => setChatOpen(true)} />
          </View>}
        </View>}
      </ScrollView>
      {token && <BottomTabs active={screen} onSelect={setScreen}
        joinedUnread={joinedUnread} organizerUnread={organizerUnread} totalUnread={allUnread} />}
      </>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' }, scroll: { flex: 1 },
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
  chips: { flexGrow: 0 }, chipContent: { gap: 8, paddingRight: 8, paddingVertical: 2 },
  chip: { backgroundColor: '#f2f6fb', paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18 },
  activeChip: { backgroundColor: '#1769c2' },
  chipLabel: { fontSize: 12, fontWeight: '600', color: '#536b86' },
  activeChipLabel: { color: '#fff' },
  heading: { fontWeight: '700', fontSize: 28 }, subtitle: { fontWeight: '600', fontSize: 18 },
  section: { gap: 10, padding: 12, borderWidth: 1, borderColor: '#dce4ed', borderRadius: 12 },
  input: { padding: 10, borderWidth: 1, borderColor: '#ccd6e0', borderRadius: 8 },
  buttons: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 },
  muted: { color: '#586574', fontSize: 12 }, error: { color: '#9f2d2d' }, confirmed: { color: '#17653d', fontWeight: '600' },
  map: { height: 300, width: '100%' }, message: { padding: 10, backgroundColor: '#f1f5f9', borderRadius: 8 },
  chatEntry: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#eef4fc', gap: 8 },
  chatEntryText: { flex: 1, gap: 4 },
});
