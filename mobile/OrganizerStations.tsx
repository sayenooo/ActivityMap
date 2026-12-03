import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AM108 } from './activityMapTheme108';
import {
  enrollErrorMessage,
  enrollmentSecondsLeft,
  formatCountdown,
  normalizeCardUid,
  normalizeUsername,
  shouldPollStations,
  stationEventsLabel,
  unassignErrorMessage,
} from './organizerStationsModel';
import type { AdminStation, AdminStationsPayload, StationEvent } from './organizerStationsModel';

// Same shape as the `request` prop of OrganizerPanel (copied, not imported).
type RequestFn = <T>(path: string, token?: string, method?: string, body?: unknown) => Promise<T>;

type Props = { token: string; request: RequestFn; isForeground: boolean };
type Note = { kind: 'ok' | 'error'; text: string };

const POLL_MS = 3000;

/** api.ts throws ApiHttpError (with .status) for 4xx; 401 and 5xx are plain Errors. */
function httpStatusOf(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : 0;
}

function failureText(error: unknown): string {
  const status = httpStatusOf(error);
  if (status > 0) return enrollErrorMessage(status);
  return error instanceof Error && error.message ? error.message : enrollErrorMessage(0);
}

function clockLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export default function OrganizerStations({ token, request, isForeground }: Props) {
  const [stations, setStations] = useState<AdminStation[]>([]);
  const [serverNow, setServerNow] = useState('');
  const [fetchedAt, setFetchedAt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  // Card ID pinned per station once the admin starts typing a username.
  const [frozenUids, setFrozenUids] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualUid, setManualUid] = useState('');
  const [manualUsername, setManualUsername] = useState('');
  const [manualNote, setManualNote] = useState<Note | null>(null);

  const mounted = useRef(true);
  const loadSequence = useRef(0);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    try {
      const payload = await request<AdminStationsPayload>('/admin/stations', token);
      // A newer load, or an unmounted screen, owns the state.
      if (!mounted.current || sequence !== loadSequence.current) return;
      setStations(Array.isArray(payload?.stations)
        ? payload.stations.map(station => ({ ...station, activities: station.activities ?? [] }))
        : []);
      setServerNow(typeof payload?.server_now === 'string' ? payload.server_now : '');
      const received = Date.now();
      setFetchedAt(received);
      setNow(received);  // Countdown is right from the first render, not after the first tick.
      setLoadError(null);
    } catch (error) {
      if (!mounted.current || sequence !== loadSequence.current) return;
      setLoadError(failureText(error));
    } finally {
      if (mounted.current && sequence === loadSequence.current) setLoading(false);
    }
  }, [request, token]);

  // Initial load, and a refresh each time the app comes back to the foreground.
  useEffect(() => {
    if (isForeground) void load();
  }, [load, isForeground]);

  // Poll every 3 s while an enrollment is running and the app is visible.
  const polling = shouldPollStations(stations, isForeground);
  useEffect(() => {
    if (!polling) return undefined;
    const timer = setInterval(() => { void load(); }, POLL_MS);
    return () => clearInterval(timer);
  }, [polling, load]);

  // One-second tick for the countdown, only while it is visible.
  useEffect(() => {
    if (!polling) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [polling]);

  async function changeMode(station: AdminStation) {
    if (busy) return;
    const next = station.mode === 'ENROLLMENT' ? 'EVENT' : 'ENROLLMENT';
    setBusy(station.id);
    setNotes(current => { const { [station.id]: _gone, ...rest } = current; return rest; });
    setFrozenUids(current => { const { [station.id]: _gone, ...rest } = current; return rest; });
    try {
      await request(`/admin/stations/${encodeURIComponent(station.id)}/mode`, token, 'PUT', { mode: next });
      await load();
    } catch (error) {
      if (mounted.current) {
        setNotes(current => ({ ...current, [station.id]: { kind: 'error', text: failureText(error) } }));
      }
    } finally {
      if (mounted.current) setBusy(null);
    }
  }

  function askStartEnrollment(station: AdminStation) {
    if (busy) return;
    if (station.mode !== 'ENROLLMENT' && station.activities.length > 0) {
      Alert.alert(
        'Start enrollment?',
        'Check-ins on this station pause for up to 15 min.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Start enrollment', onPress: () => { void changeMode(station); } },
        ],
      );
      return;
    }
    void changeMode(station);
  }

  async function removeEvent(station: AdminStation, event: StationEvent) {
    if (busy) return;
    setBusy(station.id);
    setNotes(current => { const { [station.id]: _gone, ...rest } = current; return rest; });
    try {
      await request(
        `/stations/${encodeURIComponent(station.id)}/assignment/${encodeURIComponent(event.id)}`,
        token, 'DELETE',
      );
      await load();
    } catch (error) {
      if (mounted.current) {
        const text = unassignErrorMessage(httpStatusOf(error));
        setNotes(current => ({ ...current, [station.id]: { kind: 'error', text } }));
        await load();
      }
    } finally {
      if (mounted.current) setBusy(null);
    }
  }

  function askRemoveEvent(station: AdminStation, event: StationEvent) {
    if (busy) return;
    Alert.alert(
      'Remove event?',
      `"${event.title}" will no longer accept scans on ${station.label}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => { void removeEvent(station, event); } },
      ],
    );
  }

  function editUsername(station: AdminStation, raw: string) {
    const value = raw.replace(/^@/, '');
    setUsernames(current => ({ ...current, [station.id]: value }));
    const scanned = station.last_scan?.card_uid;
    setFrozenUids(current => {
      if (!value) {
        const { [station.id]: _gone, ...rest } = current;
        return rest;
      }
      if (current[station.id] || !scanned) return current;
      return { ...current, [station.id]: scanned };
    });
  }

  async function linkScanned(station: AdminStation) {
    const scan = station.last_scan;
    const cardUid = frozenUids[station.id] ?? scan?.card_uid;
    const username = normalizeUsername(usernames[station.id] ?? '');
    if (busy || !scan || !cardUid) return;
    if (cardUid !== scan.card_uid) return;  // A newer card arrived: the admin must take it first.
    if (!username) {
      setNotes(current => ({ ...current, [station.id]: { kind: 'error', text: 'Enter the exact username (3 to 30 characters).' } }));
      return;
    }
    setBusy(station.id);
    try {
      // The server expects the username without "@" (normalizeUsername never keeps one).
      await request('/admin/cards', token, 'POST', { card_uid: cardUid, username });
      if (!mounted.current) return;
      setUsernames(current => ({ ...current, [station.id]: '' }));
      setFrozenUids(current => { const { [station.id]: _gone, ...rest } = current; return rest; });
      setNotes(current => ({ ...current, [station.id]: { kind: 'ok', text: `✓ Card linked to @${username}` } }));
      await load();
    } catch (error) {
      if (mounted.current) {
        setNotes(current => ({ ...current, [station.id]: { kind: 'error', text: failureText(error) } }));
      }
    } finally {
      if (mounted.current) setBusy(null);
    }
  }

  const manualUidValue = normalizeCardUid(manualUid);
  const manualUsernameValue = normalizeUsername(manualUsername.replace(/^@/, ''));
  const manualReady = manualUidValue !== null && manualUsernameValue !== null && busy === null;

  async function linkManual() {
    if (!manualUidValue || !manualUsernameValue || busy) return;
    setBusy('manual');
    setManualNote(null);
    try {
      await request('/admin/cards', token, 'POST', { card_uid: manualUidValue, username: manualUsernameValue });
      if (!mounted.current) return;
      setManualUid('');
      setManualUsername('');
      setManualNote({ kind: 'ok', text: `✓ Card linked to @${manualUsernameValue}` });
      await load();
    } catch (error) {
      if (mounted.current) setManualNote({ kind: 'error', text: failureText(error) });
    } finally {
      if (mounted.current) setBusy(null);
    }
  }

  const secondsLeft = useMemo(() => {
    const result: Record<string, number> = {};
    for (const station of stations) {
      result[station.id] = enrollmentSecondsLeft(station, serverNow, fetchedAt, now);
    }
    return result;
  }, [stations, serverNow, fetchedAt, now]);

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={styles.heading} accessibilityRole="header">Stations</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh stations"
          onPress={() => { void load(); }}
          style={styles.ghostButton}
        >
          <Text style={styles.ghostText}>↻ Refresh</Text>
        </Pressable>
      </View>

      {loading ? <ActivityIndicator color={AM108.primary} /> : null}
      {loadError ? <Text style={styles.error} accessibilityRole="alert">{loadError}</Text> : null}
      {!loading && !loadError && stations.length === 0 ? (
        <Text style={styles.muted}>No station assigned to you yet.</Text>
      ) : null}

      {stations.map(station => {
        const enrolling = station.mode === 'ENROLLMENT';
        const scan = station.last_scan;
        const note = notes[station.id];
        const working = busy === station.id;
        const username = usernames[station.id] ?? '';
        const shownUid = frozenUids[station.id] ?? scan?.card_uid ?? '';
        const newCardScanned = Boolean(scan) && shownUid !== scan?.card_uid;
        const linkDisabled = busy !== null || !normalizeUsername(username) || newCardScanned;
        return (
          <View key={station.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.stationLabel} numberOfLines={1}>{station.label}</Text>
              <View style={[styles.badge, enrolling ? styles.badgeEnroll : styles.badgeEvent]}>
                <Text style={[styles.badgeText, enrolling ? styles.badgeTextEnroll : styles.badgeTextEvent]}>
                  {enrolling ? `Enrollment · ${formatCountdown(secondsLeft[station.id] ?? 0)}` : 'Event mode'}
                </Text>
              </View>
            </View>
            <Text style={styles.muted}>{stationEventsLabel(station.activities)}</Text>
            {station.activities.map(event => (
              <View key={event.id} style={styles.cardTop}>
                <Text style={styles.eventTitle} numberOfLines={2}>
                  {event.check_in_mode === 'TEST' ? `${event.title} · User check (test)` : event.title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${event.title} from ${station.label}`}
                  accessibilityState={{ disabled: busy !== null }}
                  disabled={busy !== null}
                  onPress={() => { askRemoveEvent(station, event); }}
                  style={[styles.ghostButton, busy !== null && styles.disabled]}
                >
                  <Text style={styles.ghostText}>Remove</Text>
                </Pressable>
              </View>
            ))}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={enrolling ? `Back to event mode for ${station.label}` : `Start enrollment on ${station.label}`}
              accessibilityState={{ disabled: busy !== null, busy: working }}
              disabled={busy !== null}
              onPress={() => { askStartEnrollment(station); }}
              style={[enrolling ? styles.secondaryButton : styles.primaryButton, busy !== null && styles.disabled]}
            >
              <Text style={enrolling ? styles.secondaryText : styles.primaryText}>
                {working ? 'Please wait…' : enrolling ? 'Back to event mode' : 'Start enrollment'}
              </Text>
            </Pressable>

            {enrolling && !scan ? (
              <Text style={styles.muted}>
                Waiting for a badge… Ask the person to scan their card on {station.label}.
              </Text>
            ) : null}

            {enrolling && scan ? (
              <View style={styles.scanBox}>
                <Text style={styles.scanTitle}>Card scanned at {clockLabel(scan.scanned_at)}</Text>
                <Text style={styles.uid} selectable>{shownUid}</Text>
                {scan.already_linked && !newCardScanned ? (
                  <Text style={styles.warn}>Already linked to an account</Text>
                ) : null}
                {newCardScanned ? (
                  <>
                    <Text style={styles.warn} accessibilityRole="alert">A new card was scanned</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Use the new card scanned on ${station.label}`}
                      onPress={() => setFrozenUids(current => { const { [station.id]: _gone, ...rest } = current; return rest; })}
                      style={styles.secondaryButton}
                    >
                      <Text style={styles.secondaryText}>Use new card</Text>
                    </Pressable>
                  </>
                ) : null}
                <TextInput
                  value={username}
                  onChangeText={value => editUsername(station, value)}
                  placeholder="Username (without @)"
                  placeholderTextColor={AM108.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={30}
                  accessibilityLabel={`Username to link to the card scanned on ${station.label}`}
                  style={styles.input}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Link card"
                  accessibilityState={{ disabled: linkDisabled }}
                  disabled={linkDisabled}
                  onPress={() => { void linkScanned(station); }}
                  style={[styles.primaryButton, linkDisabled && styles.disabled]}
                >
                  <Text style={styles.primaryText}>Link card</Text>
                </Pressable>
              </View>
            ) : null}

            {note ? (
              <Text
                style={note.kind === 'ok' ? styles.success : styles.error}
                accessibilityRole={note.kind === 'ok' ? undefined : 'alert'}
              >
                {note.text}
              </Text>
            ) : null}
          </View>
        );
      })}

      <View style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Link a card manually"
          accessibilityState={{ expanded: manualOpen }}
          onPress={() => setManualOpen(open => !open)}
          style={styles.cardTop}
        >
          <Text style={styles.stationLabel}>Link a card manually</Text>
          <Text style={styles.ghostText}>{manualOpen ? '▲' : '▼'}</Text>
        </Pressable>
        {manualOpen ? (
          <View style={styles.scanBox}>
            <Text style={styles.muted}>
              Enter the card ID exactly as the station reads it (hex, 8, 14 or 20 characters). An ID
              read by a phone NFC app may be reversed or in decimal: it will be accepted but the card
              will still show as unknown at the station.
            </Text>
            <TextInput
              value={manualUid}
              onChangeText={setManualUid}
              placeholder="Card ID (e.g. 04:A1:B2:C3)"
              placeholderTextColor={AM108.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={40}
              accessibilityLabel="Card ID"
              style={[styles.input, styles.mono]}
            />
            <TextInput
              value={manualUsername}
              onChangeText={setManualUsername}
              placeholder="Username (without @)"
              placeholderTextColor={AM108.muted}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={30}
              accessibilityLabel="Username to link"
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Link card"
              accessibilityState={{ disabled: !manualReady }}
              disabled={!manualReady}
              onPress={() => { void linkManual(); }}
              style={[styles.primaryButton, !manualReady && styles.disabled]}
            >
              <Text style={styles.primaryText}>Link card</Text>
            </Pressable>
            {manualNote ? (
              <Text
                style={manualNote.kind === 'ok' ? styles.success : styles.error}
                accessibilityRole={manualNote.kind === 'ok' ? undefined : 'alert'}
              >
                {manualNote.text}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontSize: 20, fontWeight: '900', color: AM108.ink },
  ghostButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: AM108.primarySoft },
  ghostText: { color: AM108.primary, fontWeight: '800', fontSize: 13 },
  card: {
    padding: 15, borderWidth: 1, borderColor: AM108.border, borderRadius: 21,
    gap: 10, backgroundColor: AM108.surface,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stationLabel: { flexShrink: 1, fontSize: 16, fontWeight: '900', color: AM108.ink },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  badgeEvent: { backgroundColor: AM108.primarySoft },
  badgeEnroll: { backgroundColor: AM108.mint },
  badgeText: { fontSize: 12, fontWeight: '800' },
  badgeTextEvent: { color: AM108.primary },
  badgeTextEnroll: { color: AM108.teal },
  muted: { color: AM108.muted, fontSize: 13, lineHeight: 18 },
  eventTitle: { flex: 1, color: AM108.inkSoft, fontSize: 13, fontWeight: '700' },
  primaryButton: { backgroundColor: AM108.primary, borderRadius: 15, paddingVertical: 13, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  secondaryButton: {
    borderWidth: 1, borderColor: AM108.border, borderRadius: 15, paddingVertical: 13,
    alignItems: 'center', backgroundColor: AM108.surface,
  },
  secondaryText: { color: AM108.ink, fontWeight: '800', fontSize: 14 },
  disabled: { opacity: 0.45 },
  scanBox: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: AM108.canvas },
  scanTitle: { color: AM108.inkSoft, fontWeight: '800', fontSize: 14 },
  uid: { fontFamily: 'monospace', fontSize: 18, fontWeight: '700', color: AM108.ink, letterSpacing: 1 },
  mono: { fontFamily: 'monospace' },
  warn: { color: AM108.coral, fontWeight: '800', fontSize: 13 },
  success: { color: AM108.teal, fontWeight: '800', fontSize: 13 },
  error: { color: '#C0392B', fontWeight: '700', fontSize: 13 },
  input: {
    borderWidth: 1, borderColor: AM108.border, borderRadius: 15,
    backgroundColor: AM108.surface, padding: 13, color: AM108.ink, fontSize: 14,
  },
});
