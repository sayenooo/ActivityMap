# Proposed React Native (Expo)/TypeScript Client

**Status: unverified source prototype, not a released mobile application.**
This starter implements a basic login/registration form, map markers, activity details, Join and participant chat-access check. It does **not** implement messaging, organizer functions, My Activities, moderation or final UI.

## Initialize using Expo's current official compatible versions
1. Run `npx create-expo-app@latest activitymap-mobile --template blank-typescript` on your development machine.
2. Inside `activitymap-mobile`, run `npx expo install react-native-maps`.
3. Replace the generated `App.tsx` with [this starter](App.tsx).
4. Create local `.env`: `EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000` for an Android emulator, or your computer's LAN IP for a physical device.
5. Start the matching official-stack FastAPI backend, apply reviewed Supabase schema and run `npx expo start`.

Expo's CLI installs platform-compatible dependency versions. No real Supabase secret goes in the mobile environment variables. Client talks only to FastAPI.

## Expected end-to-end checks (not yet performed)
- User signs in and receives a bearer token.
- FastAPI returns activities from Supabase to the React Native map.
- Join persists exactly one participation row.
- Non-participant chat access is rejected by the backend/RLS.
- Participant sees one chat ID/status after joining.

This project is an experimental migration starter. Use [migration plan](../README.md) and avoid claiming it was tested on a device.
