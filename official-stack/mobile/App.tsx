import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Button,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';

type Activity = {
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
  status: string;
};
type ChatAccess = { chat_id: string; status: string };

const BASE_URL =
  process.env.EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL ?? 'http://10.0.2.2:8000';

async function api<T>(path: string, method = 'GET', token?: string, body?: unknown): Promise<T> {
  const response = await fetch(BASE_URL + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(typeof result.detail === 'string' ? result.detail : 'Request failed');
  }
  return result as T;
}

export default function App() {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | undefined>();
  const [items, setItems] = useState<Activity[]>([]);
  const [selected, setSelected] = useState<Activity | null>(null);
  const [chat, setChat] = useState<ChatAccess | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadActivities() {
    setLoading(true);
    try {
      setItems(await api<Activity[]>('/api/v1/activities'));
    } catch (err) {
      Alert.alert('Unable to load activities', String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadActivities();
  }, []);

  async function register() {
    try {
      await api('/api/v1/auth/register', 'POST', undefined, {
        display_name: displayName,
        email,
        password,
      });
      Alert.alert('Registration requested', 'Check your email if verification is enabled.');
    } catch (err) {
      Alert.alert('Registration failed', String(err));
    }
  }

  async function login() {
    try {
      const r = await api<{ access_token: string }>('/api/v1/auth/login', 'POST', undefined, {
        email,
        password,
      });
      setToken(r.access_token);
      Alert.alert('Signed in', 'You can now join an eligible activity.');
    } catch (err) {
      Alert.alert('Login failed', String(err));
    }
  }

  async function join() {
    if (!selected || !token) {
      Alert.alert('Sign in required', 'Please log in before joining.');
      return;
    }
    try {
      await api('/api/v1/activities/' + selected.id + '/join', 'POST', token);
      Alert.alert('Joined', 'The participation was stored.');
    } catch (err) {
      Alert.alert('Unable to join', String(err));
    }
  }

  async function getChatAccess() {
    if (!selected || !token) {
      Alert.alert('Sign in required', 'Join the activity first.');
      return;
    }
    try {
      setChat(await api<ChatAccess>(
        '/api/v1/activities/' + selected.id + '/chat-access', 'GET', token
      ));
    } catch (err) {
      Alert.alert('Chat unavailable', String(err));
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>ActivityMap — Proposal Prototype</Text>
        <Text style={styles.muted}>React Native (Expo) → FastAPI → Supabase</Text>
        {!token ? (
          <View style={styles.section}>
            <Text style={styles.subtitle}>Registration / Login</Text>
            <TextInput
              style={styles.input}
              placeholder="Display name (for registration)"
              value={displayName}
              onChangeText={setDisplayName}
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <View style={styles.buttons}>
              <Button title="Register" onPress={() => void register()} />
              <Button title="Log in" onPress={() => void login()} />
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <Text>Authenticated session active</Text>
            <Button title="Log out locally" onPress={() => {setToken(undefined); setChat(null);}} />
          </View>
        )}
        <View style={styles.section}>
          <View style={styles.buttons}>
            <Text style={styles.subtitle}>Activity discovery</Text>
            <Button title="Refresh" onPress={() => void loadActivities()} />
          </View>
          {loading && <ActivityIndicator />}
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: 37.5503, longitude: 127.0731,
              latitudeDelta: 0.09, longitudeDelta: 0.09,
            }}
          >
            {items.map((a) => (
              <Marker
                key={a.id}
                coordinate={{ latitude: a.latitude, longitude: a.longitude }}
                title={a.title}
                description={a.location_name}
                onPress={() => {setSelected(a); setChat(null);}}
              />
            ))}
          </MapView>
          <Text style={styles.muted}>Choose a map marker to view an activity.</Text>
        </View>
        {selected && (
          <View style={styles.section}>
            <Text style={styles.subtitle}>{selected.title}</Text>
            <Text>{selected.description}</Text>
            <Text>Category: {selected.category}</Text>
            <Text>Location: {selected.location_name}</Text>
            <Text>Start: {new Date(selected.start_at).toLocaleString()}</Text>
            <Text>End: {new Date(selected.end_at).toLocaleString()}</Text>
            <Text>Capacity: {selected.capacity ?? 'No limit'}</Text>
            <View style={styles.buttons}>
              <Button title="Join activity" onPress={() => void join()} />
              <Button title="Chat access" onPress={() => void getChatAccess()} />
            </View>
            {chat && (
              <Text>Chat {chat.chat_id} — {chat.status}. Messaging is not implemented yet.</Text>
            )}
          </View>
        )}
        <Text style={styles.muted}>
          Unverified initial slice. Chat messages, My Activities, organizer screens,
          lifecycle scheduler and moderation are not implemented here.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 16, gap: 16 },
  heading: { fontWeight: 'bold', fontSize: 23 },
  subtitle: { fontWeight: '600', fontSize: 17 },
  section: { gap: 10, padding: 12, borderWidth: 1, borderColor: '#dddddd', borderRadius: 12 },
  muted: { color: '#555555' },
  input: { padding: 10, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8 },
  buttons: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 },
  map: { height: 320, width: '100%' },
});
