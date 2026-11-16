import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Button, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export type ManagedActivity = {
  id: string;
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  location_name: string;
  start_at: string;
  end_at: string;
  capacity: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  registration_open: boolean;
  attendance_enabled: boolean;
  check_in_opens_at?: string | null;
  check_in_closes_at?: string | null;
};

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
  request: Request;
  onSaved: (activity: ManagedActivity) => Promise<void> | void;
};

type Draft = {
  title: string;
  description: string;
  category: string;
  latitude: string;
  longitude: string;
  locationName: string;
  startAt: string;
  endAt: string;
  capacity: string;
  registrationOpen: boolean;
  attendanceEnabled: boolean;
  checkInOpensAt: string;
  checkInClosesAt: string;
};

function localTimestamp(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const pad = (num: number) => String(Math.abs(num)).padStart(2, '0');
  return local.toISOString().slice(0, 19) + sign + pad(Math.floor(Math.abs(offset) / 60)) + ':' + pad(offset % 60);
}

function blankDraft(): Draft {
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return {
    title: '', description: '', category: 'Campus', locationName: '',
    latitude: '37.5503', longitude: '127.0731',
    startAt: localTimestamp(start), endAt: localTimestamp(end), capacity: '',
    registrationOpen: true, attendanceEnabled: false,
    checkInOpensAt: localTimestamp(new Date(start.getTime() - 15 * 60 * 1000)),
    checkInClosesAt: localTimestamp(end),
  };
}

function draftFromActivity(activity: ManagedActivity): Draft {
  return {
    title: activity.title, description: activity.description ?? '', category: activity.category,
    locationName: activity.location_name, latitude: String(activity.latitude),
    longitude: String(activity.longitude), startAt: activity.start_at, endAt: activity.end_at,
    capacity: activity.capacity === null ? '' : String(activity.capacity),
    registrationOpen: activity.registration_open, attendanceEnabled: activity.attendance_enabled,
    checkInOpensAt: activity.check_in_opens_at ?? '',
    checkInClosesAt: activity.check_in_closes_at ?? '',
  };
}

function timestamp(value: string, field: string): number {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value.trim())) {
    throw new Error(field + ': enter ISO date/time with timezone, e.g. 2026-11-20T15:00:00+09:00');
  }
  const parsed = Date.parse(value.trim());
  if (!Number.isFinite(parsed)) throw new Error(field + ': invalid date or time');
  return parsed;
}

export function validateActivityDraft(draft: Draft, editing: ManagedActivity | null, now = Date.now()) {
  const title = draft.title.trim();
  const category = draft.category.trim();
  const locationName = draft.locationName.trim();
  if (!title || title.length > 120) throw new Error('Title is required (maximum 120 characters).');
  if (!category || category.length > 60) throw new Error('Category is required (maximum 60 characters).');
  if (!locationName || locationName.length > 200) throw new Error('Location name is required (maximum 200 characters).');
  if (draft.description.length > 3000) throw new Error('Description is too long.');
  const latitude = Number(draft.latitude);
  const longitude = Number(draft.longitude);
  if (!draft.latitude.trim() || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !draft.longitude.trim() || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('Choose a valid map location or enter valid coordinates.');
  }
  const start = timestamp(draft.startAt, 'Start');
  const end = timestamp(draft.endAt, 'End');
  if (end <= start) throw new Error('End must be later than start.');
  // Existing events can be edited without rescheduling an already-started event.
  if (!editing || start !== Date.parse(editing.start_at)) {
    if (start <= now || start > now + 14 * 24 * 60 * 60 * 1000) {
      throw new Error('Start must be in the future and no more than 14 days away.');
    }
  }
  let capacity: number | null = null;
  if (draft.capacity.trim()) {
    capacity = Number(draft.capacity);
    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
      throw new Error('Capacity must be a positive whole number or left empty.');
    }
  }
  let opens: string | null = null;
  let closes: string | null = null;
  if (draft.attendanceEnabled) {
    const openTime = timestamp(draft.checkInOpensAt, 'Check-in opens');
    const closeTime = timestamp(draft.checkInClosesAt, 'Check-in closes');
    if (openTime >= closeTime || closeTime > end) {
      throw new Error('Check-in must open before it closes and end no later than the activity.');
    }
    opens = new Date(openTime).toISOString();
    closes = new Date(closeTime).toISOString();
  }
  return {
    title, description: draft.description.trim(), category, latitude, longitude,
    location_name: locationName, start_at: new Date(start).toISOString(),
    end_at: new Date(end).toISOString(), capacity,
    registration_open: draft.registrationOpen, attendance_enabled: draft.attendanceEnabled,
    check_in_opens_at: opens, check_in_closes_at: closes,
  };
}

export default function OrganizerPanel({ token, request, onSaved }: Props) {
  const [organized, setOrganized] = useState<ManagedActivity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attendance, setAttendance] = useState<Attendee[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [editing, setEditing] = useState<ManagedActivity | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');

  const selected = organized.find(activity => activity.id === selectedId) ?? null;
  const coordinate = draft ? { latitude: Number(draft.latitude), longitude: Number(draft.longitude) } : null;
  const validCoordinate = !!coordinate && Number.isFinite(coordinate.latitude) &&
    Number.isFinite(coordinate.longitude) && Math.abs(coordinate.latitude) <= 90 && Math.abs(coordinate.longitude) <= 180;

  useEffect(() => {
    let active = true;
    setOrganized([]); setSelectedId(null); setDraft(null); setError('');
    void request<ManagedActivity[]>('/me/organized', token)
      .then(rows => { if (active) setOrganized(rows); })
      .catch(() => { if (active) setError('Could not load organized activities.'); });
    return () => { active = false; };
  }, [token, request]);

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(previous => previous ? { ...previous, [key]: value } : previous);
  }

  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await work(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Request failed. Please retry.'); }
    finally { setBusy(false); }
  }

  async function refreshOrganized() {
    setOrganized(await request<ManagedActivity[]>('/me/organized', token));
  }

  async function showDetails(activity: ManagedActivity) {
    setSelectedId(activity.id); setAttendance([]); setStations([]); setLoadingDetails(true); setError('');
    try {
      const [attendeeRows, stationRows] = await Promise.all([
        request<Attendee[]>('/activities/' + activity.id + '/attendance', token),
        request<Station[]>('/stations', token),
      ]);
      setAttendance(attendeeRows); setStations(stationRows);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load attendance/stations.');
    } finally { setLoadingDetails(false); }
  }

  async function save() {
    if (!draft) return;
    await run(async () => {
      const payload = validateActivityDraft(draft, editing);
      const path = editing ? '/activities/' + editing.id : '/activities';
      const saved = await request<ManagedActivity>(path, token, editing ? 'PUT' : 'POST', payload);
      setDraft(null); setEditing(null);
      await refreshOrganized();
      await onSaved(saved);
      Alert.alert('Saved', editing ? 'Activity updated.' : 'Your activity is published.');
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
          // State RPC returns only { status }; fetch the full row for the UI.
          const changed = await request<ManagedActivity>('/activities/' + selected.id, token);
          await refreshOrganized();
          await onSaved(changed);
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
    Date.now() >= Date.parse(selected.check_in_opens_at) &&
    Date.now() < Date.parse(selected.check_in_closes_at) &&
    Date.now() < Date.parse(selected.end_at);

  return <View style={styles.section}>
    <Text style={styles.heading}>Organize activities</Text>
    <Text style={styles.hint}>Create campus events and manage attendance from your phone.</Text>
    <Button title={draft ? 'Close editor' : 'Create activity'} disabled={busy}
      onPress={() => { setEditing(null); setDraft(draft ? null : blankDraft()); setError(''); }} />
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
      <MapView style={styles.map} key={editing?.id ?? 'new'}
        initialRegion={{
          latitude: editing?.latitude ?? 37.5503, longitude: editing?.longitude ?? 127.0731,
          latitudeDelta: 0.02, longitudeDelta: 0.02,
        }}
        onPress={event => {
          const { latitude, longitude } = event.nativeEvent.coordinate;
          change('latitude', String(latitude));
          change('longitude', String(longitude));
        }}>
        {validCoordinate && coordinate && <Marker coordinate={coordinate} />}
      </MapView>
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.half]} placeholder="Latitude" keyboardType="numbers-and-punctuation"
          value={draft.latitude} onChangeText={value => change('latitude', value)} />
        <TextInput style={[styles.input, styles.half]} placeholder="Longitude" keyboardType="numbers-and-punctuation"
          value={draft.longitude} onChangeText={value => change('longitude', value)} />
      </View>
      <Text style={styles.hint}>Date/time must include an offset such as +09:00 or Z.</Text>
      <Text style={styles.label}>Starts (ISO 8601)</Text>
      <TextInput style={styles.input} value={draft.startAt} autoCapitalize="none"
        onChangeText={value => change('startAt', value)} />
      <Text style={styles.label}>Ends (ISO 8601)</Text>
      <TextInput style={styles.input} value={draft.endAt} autoCapitalize="none"
        onChangeText={value => change('endAt', value)} />
      <TextInput style={styles.input} placeholder="Capacity (blank means unlimited)" value={draft.capacity}
        keyboardType="number-pad" onChangeText={value => change('capacity', value)} />
      <View style={styles.row}>
        <Text>Registration open</Text>
        <Switch value={draft.registrationOpen} onValueChange={value => change('registrationOpen', value)} />
      </View>
      <View style={styles.row}>
        <Text>Enable RFID/manual attendance</Text>
        <Switch value={draft.attendanceEnabled} onValueChange={value => change('attendanceEnabled', value)} />
      </View>
      {draft.attendanceEnabled && <>
        <Text style={styles.label}>Check-in opens (ISO 8601)</Text>
        <TextInput style={styles.input} value={draft.checkInOpensAt}
          onChangeText={value => change('checkInOpensAt', value)} />
        <Text style={styles.label}>Check-in closes (ISO 8601)</Text>
        <TextInput style={styles.input} value={draft.checkInClosesAt}
          onChangeText={value => change('checkInClosesAt', value)} />
      </>}
      <Button title={editing ? 'Save changes' : 'Publish activity'} disabled={busy}
        onPress={() => void save()} />
    </View>}
    <Text style={styles.heading}>My organized events</Text>
    {organized.length === 0 && <Text style={styles.hint}>No events yet. Create one above.</Text>}
    {organized.map(activity => <View key={activity.id} style={styles.item}>
      <Text style={styles.label}>{activity.title}</Text>
      <Text style={styles.hint}>{activity.status} · {new Date(activity.start_at).toLocaleString()}</Text>
      <View style={styles.row}>
        <Button title="Manage" disabled={busy} onPress={() => { void showDetails(activity); }} />
        {activity.status === 'ACTIVE' && <Button title="Edit" disabled={busy}
          onPress={() => { setEditing(activity); setDraft(draftFromActivity(activity)); setError(''); }} />}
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
        {person.checked_in_at && <Text style={styles.hint}>Arrival: {new Date(person.checked_in_at).toLocaleString()}</Text>}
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
      <Button title="Close management" onPress={() => { setSelectedId(null); setAttendance([]); setStations([]); }} />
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
  error: { color: '#9f2d2d' },
  input: { borderWidth: 1, borderColor: '#ccd6e0', borderRadius: 8, padding: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  half: { flexGrow: 1, flexBasis: '45%' },
  map: { height: 220, width: '100%' },
});
