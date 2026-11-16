import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Button, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { Platform } from 'react-native';
import { TILE_URL } from './mapTiles';
import { blankDraft, draftFromActivity, validateActivityDraft, withDemoSchedule } from './organizerValidation';
import type { Draft, ManagedActivity } from './organizerValidation';
import { dateTimeParts, displayEventTime, resolveLocalTime } from './timeUI';
import type { LocalTimeParts } from './timeUI';

type TimeKey = 'startAt' | 'endAt' | 'checkInOpensAt' | 'checkInClosesAt';
type TimeInputs = Record<TimeKey, LocalTimeParts>;
function toTimeInputs(draft: Draft): TimeInputs {
  return {
    startAt: dateTimeParts(draft.startAt),
    endAt: dateTimeParts(draft.endAt),
    checkInOpensAt: dateTimeParts(draft.checkInOpensAt),
    checkInClosesAt: dateTimeParts(draft.checkInClosesAt),
  };
}

type Attendee = {
  user_id: string;
  joined_at: string;
  left_at: string | null;
  attendance_status: 'JOINED' | 'CHECKED_IN';
  checked_in_at: string | null;
  check_in_method: 'RFID' | 'MANUAL' | null;
};

type Station = {
  id: string;
  label: string;
  activity_id: string | null;
  available: boolean;
};

type Request = <T>(path: string, token?: string, method?: string, body?: unknown) => Promise<T>;
type Props = {
  token: string;
  isForeground: boolean;
  request: Request;
  onSaved: (activity: ManagedActivity, openAfterSave?: boolean) => Promise<void> | void;
  unreadByActivity?: Record<string, number>;
  onOpenMessages?: (activity: ManagedActivity) => void;
};

export default function OrganizerPanel({
  token, isForeground, request, onSaved, unreadByActivity = {}, onOpenMessages,
}: Props) {
  const [organized, setOrganized] = useState<ManagedActivity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attendance, setAttendance] = useState<Attendee[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [editing, setEditing] = useState<ManagedActivity | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [timeInputs, setTimeInputs] = useState<TimeInputs | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');
  const detailsRequestId = useRef(0);
  const actionInFlight = useRef(false);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (!isForeground) return;
    setClock(Date.now());
    const interval = setInterval(() => setClock(Date.now()), 10000);
    return () => clearInterval(interval);
  }, [isForeground]);

  const selected = organized.find(activity => activity.id === selectedId) ?? null;
  const coordinate = draft ? { latitude: Number(draft.latitude), longitude: Number(draft.longitude) } : null;
  const validCoordinate = !!coordinate && Number.isFinite(coordinate.latitude) &&
    Number.isFinite(coordinate.longitude) && Math.abs(coordinate.latitude) <= 90 && Math.abs(coordinate.longitude) <= 180;

  // A rotated access token represents the SAME account. Reload the organizer
  // list without destroying an open form or a selected activity.
  useEffect(() => {
    let active = true;
    void request<ManagedActivity[]>('/me/organized', token)
      .then(rows => { if (active) setOrganized(rows); })
      .catch(() => { if (active) setError('Could not refresh organized activities.'); });
    return () => { active = false; };
  }, [token, request]);
  useEffect(() => () => { detailsRequestId.current += 1; }, []);

  function openEditor(next: Draft | null) {
    setDraft(next);
    setTimeInputs(next ? toTimeInputs(next) : null);
  }

  function changeTime(key: TimeKey, part: keyof LocalTimeParts, value: string) {
    setTimeInputs(previous => {
      if (!previous) return previous;
      const next = { ...previous, [key]: { ...previous[key], [part]: value } };
      // Check-in defaults follow a changed start, respecting the existing
      // -15/+30 minute backend policy. User may still adjust them afterward.
      if (key === 'startAt' && draft?.attendanceEnabled) {
        try {
          const iso = resolveLocalTime(next.startAt, draft.startAt, 'Start');
          const start = Date.parse(iso);
          if (Number.isFinite(start)) {
            next.checkInOpensAt = dateTimeParts(new Date(start - 15 * 60000).toISOString());
            next.checkInClosesAt = dateTimeParts(new Date(start + 30 * 60000).toISOString());
          }
        } catch { /* allow partially typed date/time until Save validates */ }
      }
      return next;
    });
  }

  function toggleAttendance(enabled: boolean) {
    if (enabled && !draft?.attendanceEnabled && timeInputs) {
      try {
        const start = Date.parse(resolveLocalTime(timeInputs.startAt, draft!.startAt, 'Start'));
        const end = Date.parse(resolveLocalTime(timeInputs.endAt, draft!.endAt, 'End'));
        if (Number.isFinite(start) && Number.isFinite(end)) {
          setTimeInputs(previous => previous ? {
            ...previous,
            checkInOpensAt: dateTimeParts(new Date(start - 15 * 60000).toISOString()),
            checkInClosesAt: dateTimeParts(new Date(Math.min(start + 30 * 60000, end)).toISOString()),
          } : previous);
        }
      } catch { /* incomplete input will produce a clear error on Save */ }
    }
    change('attendanceEnabled', enabled);
  }

  function renderTimeInput(key: TimeKey, label: string) {
    if (!timeInputs) return null;
    return <View style={styles.timeGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.hint}>Date · DD.MM.YYYY</Text>
          <TextInput style={styles.input} keyboardType="numbers-and-punctuation"
            autoCorrect={false} maxLength={10} placeholder="20.11.2026"
            value={timeInputs[key].date}
            onChangeText={value => changeTime(key, 'date', value)} />
        </View>
        <View style={styles.half}>
          <Text style={styles.hint}>Time · 24-hour</Text>
          <TextInput style={styles.input} keyboardType="numbers-and-punctuation"
            autoCorrect={false} maxLength={5} placeholder="15:00"
            value={timeInputs[key].time}
            onChangeText={value => changeTime(key, 'time', value)} />
        </View>
      </View>
    </View>;
  }

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(previous => previous ? { ...previous, [key]: value } : previous);
  }

  async function run(work: () => Promise<void>) {
    // Prevent duplicate publishes and lifecycle requests before a rerender.
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true); setError('');
    try { await work(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Request failed. Please retry.'); }
    finally { actionInFlight.current = false; setBusy(false); }
  }

  async function refreshOrganized() {
    setOrganized(await request<ManagedActivity[]>('/me/organized', token));
  }

  async function showDetails(activity: ManagedActivity) {
    const requestId = ++detailsRequestId.current;
    setSelectedId(activity.id); setAttendance([]); setStations([]); setLoadingDetails(true); setError('');
    try {
      // Station availability and participant attendance are separate features:
      // failure of one endpoint must not hide successful data from the other.
      const [attendeeResult, stationResult] = await Promise.allSettled([
        request<Attendee[]>('/activities/' + activity.id + '/attendance', token),
        request<Station[]>('/stations', token),
      ]);
      if (detailsRequestId.current !== requestId) return;
      setAttendance(attendeeResult.status === 'fulfilled' ? attendeeResult.value : []);
      setStations(stationResult.status === 'fulfilled' ? stationResult.value : []);
      if (attendeeResult.status === 'rejected' || stationResult.status === 'rejected') {
        setError('Some event details could not load. Refresh attendance / stations to retry.');
      }
    } finally { if (detailsRequestId.current === requestId) setLoadingDetails(false); }
  }

  async function save() {
    if (!draft) return;
    await run(async () => {
      if (!timeInputs) throw new Error('Date/time fields are unavailable. Reopen the editor.');
      // Only transform at submission: incomplete typing never corrupts the
      // stored event timestamp or its PostgreSQL microsecond precision.
      const normalized: Draft = {
        ...draft,
        startAt: resolveLocalTime(timeInputs.startAt, draft.startAt, 'Start'),
        endAt: resolveLocalTime(timeInputs.endAt, draft.endAt, 'End'),
        ...(draft.attendanceEnabled ? {
          checkInOpensAt: resolveLocalTime(timeInputs.checkInOpensAt, draft.checkInOpensAt, 'Check-in opens'),
          checkInClosesAt: resolveLocalTime(timeInputs.checkInClosesAt, draft.checkInClosesAt, 'Check-in closes'),
        } : {}),
      };
      const payload = validateActivityDraft(normalized, editing);
      const path = editing ? '/activities/' + editing.id : '/activities';
      const saved = await request<ManagedActivity>(path, token, editing ? 'PUT' : 'POST', payload);
      // Persist server-confirmed changes locally before any follow-up fetch.
      // A temporary discovery-network error must not invite a duplicate publish.
      setOrganized(previous => [saved, ...previous.filter(item => item.id !== saved.id)]
        .sort((left, right) => left.start_at.localeCompare(right.start_at)));
      openEditor(null); setEditing(null);
      Alert.alert('Saved', editing ? 'Activity updated.' : 'Your activity is published.');
      await onSaved(saved, true);
    });
  }

  function changeState(status: 'COMPLETED' | 'CANCELLED') {
    if (!selected) return;
    Alert.alert(status === 'CANCELLED' ? 'Cancel activity?' : 'Complete activity?',
      status === 'CANCELLED' ? 'Registration stops immediately. The chat becomes read-only.' :
        'Registration and check-in stop. The chat follows its scheduled closing time.',
      [{ text: 'Keep activity', style: 'cancel' }, { text: 'Confirm', style: 'destructive', onPress: () => {
        void run(async () => {
          await request('/activities/' + selected.id + '/state', token, 'PATCH', { status });
          // A successful state RPC is authoritative. Avoid a second GET that
          // could fail and falsely suggest the cancellation/completion failed.
          const changed: ManagedActivity = { ...selected, status, registration_open: false };
          setOrganized(previous => previous.map(item => item.id === changed.id ? changed : item));
          await onSaved(changed, false);
          await showDetails(changed);
        });
      } }]);
  }

  function confirmArrival(person: Attendee) {
    if (!selected) return;
    Alert.alert('Confirm arrival?', 'Confirm this participant is physically present. This action is recorded.',
      [{ text: 'Back', style: 'cancel' }, { text: 'Confirm', onPress: () => {
        void run(async () => {
          await request('/activities/' + selected.id + '/attendance/' + person.user_id, token, 'POST');
          await showDetails(selected);
        });
      } }]);
  }

  async function assignStation(station: Station) {
    if (!selected) return;
    await run(async () => {
      await request('/stations/' + station.id + '/assignment', token, 'PUT', { activity_id: selected.id });
      await showDetails(selected);
      Alert.alert('Station assigned', 'Check the station screen confirms the correct event before scans.');
    });
  }

  const canCheckIn = !!selected && selected.attendance_enabled && selected.status === 'ACTIVE' &&
    !!selected.check_in_opens_at && !!selected.check_in_closes_at &&
    clock >= Date.parse(selected.check_in_opens_at) &&
    clock < Date.parse(selected.check_in_closes_at) &&
    clock < Date.parse(selected.end_at) &&
    clock >= Date.parse(selected.start_at) - 15 * 60 * 1000 &&
    clock < Date.parse(selected.start_at) + 30 * 60 * 1000;

  return <View style={styles.section}>
    <Text style={styles.heading}>Organize activities</Text>
    <Text style={styles.hint}>Create campus events and manage attendance from your phone.</Text>
    <Button title={draft ? 'Close editor' : 'Create activity'} disabled={busy}
      onPress={() => { setEditing(null); openEditor(draft ? null : blankDraft()); setError(''); }} />
    <Button title="Refresh my events" disabled={busy}
      onPress={() => void run(refreshOrganized)} />
    {!!error && <Text style={styles.error}>{error}</Text>}
    {busy && <ActivityIndicator />}
    {draft && <View style={styles.editor}>
      <Text style={styles.heading}>{editing ? 'Edit activity' : 'New activity'}</Text>
      <TextInput style={styles.input} placeholder="Title" value={draft.title} maxLength={120}
        onChangeText={value => change('title', value)} />
      <TextInput style={styles.input} placeholder="Description" value={draft.description} multiline
        maxLength={3000} onChangeText={value => change('description', value)} />
      <TextInput style={styles.input} placeholder="Category (e.g. Sports)" value={draft.category}
        onChangeText={value => change('category', value)} maxLength={60} />
      <TextInput style={styles.input} placeholder="Location name" value={draft.locationName}
        onChangeText={value => change('locationName', value)} maxLength={200} />
      <Text style={styles.hint}>Tap the map to place your event pin.</Text>
      <MapView provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined} style={styles.map} mapType={Platform.OS === 'android' && TILE_URL ? 'none' : 'standard'} key={editing?.id ?? 'new'}
        initialRegion={{
          latitude: editing?.latitude ?? 37.5503, longitude: editing?.longitude ?? 127.0731,
          latitudeDelta: 0.02, longitudeDelta: 0.02,
        }}
        onPress={event => {
          const { latitude, longitude } = event.nativeEvent.coordinate;
          change('latitude', String(latitude));
          change('longitude', String(longitude));
        }}>
        {TILE_URL && <UrlTile urlTemplate={TILE_URL} tileSize={256} />}
        {validCoordinate && coordinate && <Marker coordinate={coordinate} />}
      </MapView>
      {TILE_URL && <Text style={styles.hint}>© OpenStreetMap contributors · Map tiles by configured provider</Text>}
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.half]} placeholder="Latitude" keyboardType="numbers-and-punctuation"
          value={draft.latitude} onChangeText={value => change('latitude', value)} />
        <TextInput style={[styles.input, styles.half]} placeholder="Longitude" keyboardType="numbers-and-punctuation"
          value={draft.longitude} onChangeText={value => change('longitude', value)} />
      </View>
      {!editing && <Button title="Quick test: event starts in 10 min" disabled={busy}
        onPress={() => openEditor(withDemoSchedule(draft))} />}
      <Text style={styles.hint}>Enter your local date and time (as shown on your phone). No UTC offset needed. Events can start within the next 14 days.</Text>
      {renderTimeInput('startAt', 'Starts')}
      {renderTimeInput('endAt', 'Ends')}
      <TextInput style={styles.input} placeholder="Capacity (blank means unlimited)" value={draft.capacity}
        keyboardType="number-pad" onChangeText={value => change('capacity', value)} />
      <View style={styles.row}>
        <Text>Registration open</Text>
        <Switch value={draft.registrationOpen} onValueChange={value => change('registrationOpen', value)} />
      </View>
      <View style={styles.row}>
        <Text>Enable RFID/manual attendance</Text>
        <Switch value={draft.attendanceEnabled} onValueChange={toggleAttendance} />
      </View>
      {draft.attendanceEnabled && <>
        <Text style={styles.hint}>Check-in defaults to 15 minutes before through 30 minutes after the start. You can adjust these times within that allowed window.</Text>
        {renderTimeInput('checkInOpensAt', 'Check-in opens')}
        {renderTimeInput('checkInClosesAt', 'Check-in closes')}
      </>}
      <Button title={editing ? 'Save changes' : 'Publish activity'} disabled={busy}
        onPress={() => void save()} />
    </View>}
    <Text style={styles.heading}>My organized events</Text>
    {organized.length === 0 && <Text style={styles.hint}>No events yet. Create one above.</Text>}
    {organized.map(activity => <View key={activity.id} style={styles.item}>
      <Text style={styles.label}>{activity.title}</Text>
      {!!unreadByActivity[activity.id] && <Text style={styles.unreadNote}>
        {unreadByActivity[activity.id] > 99 ? '99+' : unreadByActivity[activity.id]} unread group messages
      </Text>}
      <Text style={styles.hint}>{activity.status} · {displayEventTime(activity.start_at)}</Text>
      <View style={styles.row}>
        <Button title="Manage" disabled={busy} onPress={() => { void showDetails(activity); }} />
        {!!unreadByActivity[activity.id] && onOpenMessages &&
          <Button title="View messages" disabled={busy} onPress={() => onOpenMessages(activity)} />}
        {activity.status === 'ACTIVE' && <Button title="Edit" disabled={busy}
          onPress={() => { setEditing(activity); openEditor(draftFromActivity(activity)); setError(''); }} />}
      </View>
    </View>)}
    {selected && <View style={styles.editor}>
      <Text style={styles.heading}>Manage: {selected.title}</Text>
      <Text style={styles.hint}>Status: {selected.status}</Text>
      {selected.status === 'ACTIVE' && <View style={styles.row}>
        <Button title="Complete" disabled={busy} onPress={() => changeState('COMPLETED')} />
        <Button title="Cancel" color="#aa3333" disabled={busy} onPress={() => changeState('CANCELLED')} />
      </View>}
      {loadingDetails && <ActivityIndicator />}
      <Text style={styles.label}>Attendance ({attendance.filter(row => row.left_at === null).length} active)</Text>
      {!attendance.length && <Text style={styles.hint}>No participant records or not loaded yet.</Text>}
      {attendance.map(person => <View key={person.user_id} style={styles.item}>
        <Text>Participant: {person.user_id.slice(0, 8)}…</Text>
        <Text style={styles.hint}>{person.left_at ? 'Left activity' :
          person.attendance_status === 'CHECKED_IN' ? 'Checked in via ' + person.check_in_method : 'Joined · not confirmed'}</Text>
        {person.checked_in_at && <Text style={styles.hint}>Arrival: {displayEventTime(person.checked_in_at)}</Text>}
        {person.left_at === null && person.attendance_status === 'JOINED' && canCheckIn &&
          <Button title="Manually confirm arrival" disabled={busy}
            onPress={() => confirmArrival(person)} />}
      </View>)}
      <Button title="Refresh attendance / stations" disabled={busy}
        onPress={() => { void showDetails(selected); }} />
      {selected.attendance_enabled && <View style={styles.editor}>
        <Text style={styles.label}>RFID stations</Text>
        {stations.length === 0 && <Text style={styles.hint}>No enabled stations are configured.</Text>}
        {stations.map(station => <View key={station.id} style={styles.item}>
          <Text>{station.label}</Text>
          <Text style={styles.hint}>{station.activity_id === selected.id ? 'Assigned to this event' :
            station.available ? 'Available' : 'In use by another activity'}</Text>
          {selected.status === 'ACTIVE' && (station.available || station.activity_id === selected.id) &&
            <Button title={station.activity_id === selected.id ? 'Reconfirm assignment' : 'Assign station'}
              disabled={busy} onPress={() => void assignStation(station)} />}
        </View>)}
      </View>}
      <Button title="Close management" onPress={() => {
        detailsRequestId.current += 1;
        setSelectedId(null); setAttendance([]); setStations([]); setLoadingDetails(false);
      }} />
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  section: { padding: 12, borderWidth: 1, borderColor: '#dce4ed', borderRadius: 12, gap: 10 },
  editor: { padding: 12, borderRadius: 10, borderColor: '#e2e8f0', borderWidth: 1, gap: 10 },
  item: { padding: 10, backgroundColor: '#f5f8fc', borderRadius: 8, gap: 6 },
  heading: { fontWeight: '700', fontSize: 18 },
  label: { fontWeight: '600', fontSize: 14 },
  hint: { color: '#536579', fontSize: 12 },
  unreadNote: { color: '#ba3151', fontSize: 12, fontWeight: '700' },
  error: { color: '#9f2d2d' },
  input: { borderWidth: 1, borderColor: '#ccd6e0', borderRadius: 8, padding: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  half: { flexGrow: 1, flexBasis: '45%', minWidth: 110, gap: 4 },
  timeGroup: { gap: 6, padding: 10, backgroundColor: '#f6f9fd', borderRadius: 10 },
  map: { height: 220, width: '100%' },
});
