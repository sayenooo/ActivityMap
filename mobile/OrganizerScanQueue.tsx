import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AM108 } from './activityMapTheme108';
import { normalizeUsername } from './organizerStationsModel';
import { scanActionErrorMessage, scanRowLabel, shouldPollScanQueue } from './organizerParticipantsModel';
import type { ScanQueueRow } from './organizerParticipantsModel';

// Same shape as the `request` prop of OrganizerPanel (copied, not imported).
type RequestFn = <T>(path: string, token?: string, method?: string, body?: unknown) => Promise<T>;

type Props = {
  token: string;
  request: RequestFn;
  activity: { id: string; status: string; attendance_enabled: boolean; check_in_mode?: string };
  isForeground: boolean;
  onChanged: () => void;
};

const POLL_MS = 5000;

/** api.ts throws ApiHttpError (with .status) for 4xx; 401 and 5xx are plain Errors. */
function httpStatusOf(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : 0;
}

/**
 * Scans waiting for the organizer: a card linked to an account that is not registered
 * (add it to the event) and a card nobody owns yet (link an account, then register or not).
 * A card ID is shown on screen only; it is never logged.
 */
export default function OrganizerScanQueue({ token, request, activity, isForeground, onChanged }: Props) {
  const [rows, setRows] = useState<ScanQueueRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const mounted = useRef(true);
  const loadSequence = useRef(0);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const activityId = activity.id;
  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    try {
      const payload = await request<ScanQueueRow[]>(
        `/activities/${encodeURIComponent(activityId)}/scan-queue`, token);
      // A newer load, another event or an unmounted screen owns the state.
      if (!mounted.current || sequence !== loadSequence.current) return;
      setRows(Array.isArray(payload) ? payload : []);
      setLoaded(true);
      setLoadFailed(false);
    } catch {
      if (!mounted.current || sequence !== loadSequence.current) return;
      // Keep the last rows on screen: a network blip must not hide a pending scan.
      setLoadFailed(true);
    }
  }, [request, token, activityId]);

  // New event: forget the previous event's rows and any half-typed link.
  useEffect(() => {
    loadSequence.current += 1;
    setRows([]); setLoaded(false); setLoadFailed(false);
    setOpenId(null); setUsername(''); setBusyId(null); setNotes({});
  }, [activityId]);

  useEffect(() => {
    if (isForeground) void load();
  }, [load, isForeground]);

  const polling = shouldPollScanQueue(isForeground, activity);
  useEffect(() => {
    if (!polling) return undefined;
    const timer = setInterval(() => { void load(); }, POLL_MS);
    return () => clearInterval(timer);
  }, [polling, load]);

  function setNote(id: string, text: string | null) {
    setNotes(current => {
      if (text === null) { const { [id]: _gone, ...rest } = current; return rest; }
      return { ...current, [id]: text };
    });
  }

  async function act(row: ScanQueueRow, path: string, body?: unknown) {
    if (busyId) return;
    setBusyId(row.id);
    setNote(row.id, null);
    try {
      await request(
        `/activities/${encodeURIComponent(activityId)}/scan-queue/${encodeURIComponent(row.id)}/${path}`,
        token, 'POST', body);
      if (!mounted.current) return;
      setOpenId(null);
      setUsername('');
      onChanged();
      await load();
    } catch (error) {
      // The form stays open: after "event is full" the organizer can retry with "Link only".
      if (mounted.current) setNote(row.id, scanActionErrorMessage(httpStatusOf(error), error instanceof Error ? error.message : ''));
    } finally {
      if (mounted.current) setBusyId(null);
    }
  }

  function toggleRow(row: ScanQueueRow) {
    if (busyId) return;
    setNote(row.id, null);
    setUsername('');
    setOpenId(current => (current === row.id ? null : row.id));
  }

  const typedUsername = normalizeUsername(username.replace(/^@/, ''));

  return <View style={styles.box}>
    <View style={styles.titleRow}>
      <Text style={styles.title}>Scans to review{rows.length > 0 ? ` · ${rows.length}` : ''}</Text>
      {!loaded && !loadFailed && <ActivityIndicator />}
    </View>
    {loadFailed && <Text style={styles.warn}>Could not refresh the scans. Showing the last list.</Text>}
    {loaded && rows.length === 0 && <Text style={styles.hint}>No card waiting for review.</Text>}
    {rows.map(row => {
      const unknown = row.kind === 'UNKNOWN_CARD';
      const open = openId === row.id;
      const busy = busyId === row.id;
      const note = notes[row.id];
      const person = row.username ? `@${row.username}` : `Participant: ${(row.user_id ?? '').slice(0, 8)}…`;
      return <View key={row.id} style={styles.row}>
        {unknown ? <Pressable accessibilityRole="button"
          accessibilityLabel={`Link a card without account, ID ${row.card_uid ?? ''}`}
          accessibilityState={{ expanded: open }}
          disabled={!!busyId} onPress={() => toggleRow(row)} style={styles.rowHead}>
          <View style={styles.rowText}>
            <Text style={styles.name}>Participant without account</Text>
            <Text style={styles.uid}>{row.card_uid}</Text>
          </View>
          <Text style={styles.badge}>{scanRowLabel(row)}</Text>
        </Pressable> : <View style={styles.rowHead}>
          <View style={styles.rowText}>
            <Text style={styles.name}>{person}</Text>
          </View>
          <Text style={styles.badge}>{scanRowLabel(row)}</Text>
        </View>}
        <Text style={styles.hint}>
          {row.scan_count === 1 ? 'Scanned once' : `Scanned ${row.scan_count} times`} at {row.station_label}
        </Text>
        {!unknown && <Pressable accessibilityRole="button"
          accessibilityLabel={`Add ${person} to this event`}
          disabled={!!busyId}
          onPress={() => { void act(row, 'participant'); }}
          style={[styles.primary, !!busyId && styles.disabled]}>
          <Text style={styles.primaryText}>{busy ? 'Adding…' : 'Add to event'}</Text>
        </Pressable>}
        {unknown && open && <View style={styles.form}>
          <Text style={styles.hint}>Account to link to this card</Text>
          <TextInput accessibilityLabel="Username to link to this card"
            style={styles.input} value={username} placeholder="username"
            autoCapitalize="none" autoCorrect={false} maxLength={30}
            editable={!busyId} onChangeText={setUsername} />
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" accessibilityLabel="Link card and register to this event"
              disabled={!typedUsername || !!busyId}
              onPress={() => { if (typedUsername) void act(row, 'card-link', { username: typedUsername, register: true }); }}
              style={[styles.primary, styles.flex, (!typedUsername || !!busyId) && styles.disabled]}>
              <Text style={styles.primaryText}>{busy ? 'Saving…' : 'Link and register'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Link card without registering"
              disabled={!typedUsername || !!busyId}
              onPress={() => { if (typedUsername) void act(row, 'card-link', { username: typedUsername, register: false }); }}
              style={[styles.secondary, styles.flex, (!typedUsername || !!busyId) && styles.disabled]}>
              <Text style={styles.secondaryText}>Link only</Text>
            </Pressable>
          </View>
        </View>}
        {!!note && <Text accessibilityLiveRegion="polite" style={styles.warn}>{note}</Text>}
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  box: { gap: 9, padding: 12, borderRadius: 12, backgroundColor: '#fff9ec',
    borderWidth: 1, borderColor: '#f0dcae' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { color: '#7a5513', fontSize: 14, fontWeight: '900' },
  row: { padding: 10, borderRadius: 10, backgroundColor: AM108.surface, gap: 7,
    borderWidth: 1, borderColor: AM108.border },
  rowHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 40 },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: AM108.ink, fontSize: 14, fontWeight: '800' },
  uid: { color: '#536579', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  badge: { color: '#895d16', backgroundColor: '#fff4d9', overflow: 'hidden', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 3, fontSize: 11, fontWeight: '800' },
  hint: { color: '#536579', fontSize: 12 },
  warn: { color: '#9a472a', fontSize: 12, fontWeight: '700' },
  form: { gap: 7 },
  input: { minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: AM108.border,
    paddingHorizontal: 12, backgroundColor: '#fff' },
  buttons: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  primary: { minHeight: 44, borderRadius: 11, backgroundColor: '#167a51',
    paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  secondary: { minHeight: 44, borderRadius: 11, backgroundColor: '#e7f0fa',
    paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#2e618f', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.5 },
});
