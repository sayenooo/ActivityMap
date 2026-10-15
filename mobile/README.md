# Android application

React Native / Expo / TypeScript. This is the sole active mobile project; the old Flutter starter remains in Git history.

## Run

Use a current Node.js 22 release. From `mobile/`:

```sh
npm ci
npm run typecheck
npx expo install --check
npm start
```

The checked-in package and lockfile use the Expo 57 blank TypeScript template's compatible versions plus `react-native-maps`. Do not create a second Expo project and copy files into it.

Copy `.env.example` to `.env`. `http://10.0.2.2:8000` is for an Android emulator. A physical phone needs a backend address it can reach; use the same HTTPS backend as the station for the integrated demonstration. Restart Expo after changing the environment variable.

Run the [FastAPI backend](../backend/README.md) with the [test Supabase schema](../database/README.md), then open the app in a compatible Expo Go or Android development build. Native builds using Google Maps require the corresponding Maps SDK/API-key configuration; follow the [official Expo map instructions](https://docs.expo.dev/versions/latest/sdk/map-view/).

## Implemented source

- Registration/sign-in, category-filtered map and details.
- Join/Leave, My Activities and own arrival status.
- Participant text messages with read-only cancellation notice.
- Two-second polling of the selected activity for attendance/chat updates.
- Light interface and explicit network-error feedback.

The session is held in memory and users sign in again after expiry/restart. Organizer/admin APIs currently use FastAPI `/docs`; mobile management forms, profile editing, session refresh and sender names are remaining UI work. See [UI scope](../docs/UI.md).

A typecheck or bundle export does not establish map rendering, Supabase integration, physical check-in or the five-second target. Run the [live demonstration protocol](../docs/VERIFICATION.md).
