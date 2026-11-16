# ActivityMap: Android demo and preview APK

## One-command Windows launcher

After pulling the feature branch, from the repository root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\start_mobile_demo_windows.ps1
```

This copies the public staging API config only if `mobile/.env` does not exist,
**detects and upgrades a stale SDK 57 npm lockfile and installed packages to SDK 58**,
runs TypeScript and unit checks, verifies Expo dependency versions and launches
an updated QR code with a clean Metro cache. Use `-Tunnel` if necessary for a phone on
another network. The terminal running Expo must remain open. This still
does not build an APK or verify authenticated end-to-end flows.

### Old Metro server on port 8081

When a phone still reports SDK 57 **after upgrading installed Expo to 58**,
it may be opening an older running Metro server or a saved Expo Go history
entry pointing at `exp://<IP>:8081`. Close the old CMD with Ctrl+C. Pull the
latest feature branch and run the Windows launcher again: it now verifies
SDK 58 and starts Metro on **port 8093** by default. Open a **new** QR code
from that terminal (not the previous Expo Go "Recent" entry).
The new LAN URL should end in `:8093`; if it still says `:8081`, you are
viewing the old process. The port can be overridden with `-Port 8095`.
If the phone cannot connect to the laptop due to campus Wi-Fi isolation,
try the launcher with `-Tunnel`; a network error is distinct from an SDK
compatibility error.

```powershell
# from C:\Users\sayen\Documents\ActivityMap-demo
git pull
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

If your iPhone says **Project is incompatible with this version of Expo Go**
(Expo Go SDK 58 vs. project SDK 57), close the old Expo terminal with Ctrl+C,
`git pull` the current feature branch, and rerun
`scripts/start_mobile_demo_windows.ps1 -SkipInstall`. The script detects and
replaces stale SDK 57 packages even though `-SkipInstall` is present.
Re-scan the **new** QR code after Metro restarts.

The previous committed `mobile/package-lock.json` predates the SDK 58
upgrade and will be refreshed by the first online `npm install` on Windows.
Until that lockfile is reconciled, do not use `npm ci` for a fresh install.

## Fastest device check: Expo Go (no APK required)

The mobile project targets **Expo SDK 58** (compatible with the current
Expo Go on iPhone), React Native 0.88 and `react-native-maps` 1.29.11.
This map library is included in **Expo Go** on Android and iOS.

From the **repository root** (Node.js 22 required):

```powershell
git fetch origin
git switch feat/mobile-organizer-workflow-20261116
git pull
cd mobile
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npx expo install --fix --npm
npm run typecheck
npm test
npx expo install --check
npx expo start --clear
```

Open the QR code with **Expo Go on Android**. Phone and computer must be
able to reach the Expo development server; use `npx expo start --tunnel`
if they are on different networks (tunnel availability depends on Expo/Ngrok).
The app connects to the **shared HTTPS FastAPI staging API** set in
`mobile/.env` — not to the laptop's localhost. A phone with no Android
device can use the Android Studio emulator and `npm run android` once
an emulator is running.

Success criteria: the map renders, `Explore` displays without a crash,
and a valid staging account can sign in. Use two separate **test accounts**
to check organizer → publish → participant → join → chat. Do **not** use
real student or production account credentials.

## Test with Expo Go on iPhone (no iOS build)

For an iPhone, install **Expo Go** from the App Store, then run the same
`npm install`, `npx expo install --fix --npm`, and `npx expo start --clear`
commands on the development computer.
Scan Expo's QR code from the iPhone Camera/Expo Go. The application now
permits both Android and iOS *in Expo Go*, while EAS release configuration
continues to target Android APK. On iOS, `react-native-maps` uses Apple
Maps by default; the Android Google Maps API key is not needed for Expo Go.
Test on a real device before reporting iOS support as accepted. No iOS
standalone or App Store release has been built.

## Installable Android APK with Expo Application Services

The repository now includes `mobile/eas.json` with a `preview` profile
that requests an **installable `.apk`**, not a Play Store `.aab`.
The Android application ID is `com.sayenooo.activitymap`, and the
preview build points to the Render HTTPS staging API.

A **standalone APK using react-native-maps requires Google Maps SDK for
Android configuration**, unlike Expo Go. The account/project owner must:

1. Sign into an Expo account in the CLI (`npx eas-cli@latest login`).
   EAS might ask to create/link an Expo project and generate a signing
   keystore. This has not been done yet.
2. Enable **Maps SDK for Android** in Google Cloud and obtain an Android API
   key. Check the pricing/quota before enabling billed Google Cloud APIs.
3. Restrict the key to the package `com.sayenooo.activitymap` and the
   **SHA-1 certificate fingerprint of the signing keystore**. Find the
   SHA-1 in Expo project → Credentials when EAS has generated a keystore.
4. In the Expo project's **preview** environment, set
   `ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY` to the appropriately restricted
   Android key. Set it as **sensitive**; do not commit the value into Git,
   `app.json`, `eas.json`, or source code. The conditional
   `mobile/app.config.js` passes it to the `react-native-maps` native
   config plugin during EAS Build.
5. From `mobile/`, run the following, after Expo account/project and the
   preview environment are configured:

   ```powershell
   npx eas-cli@latest build --platform android --profile preview
   ```

6. Download the `.apk` from the EAS build details and install it on an
   Android test phone. Turn off unknown-app installation permission again
   when finished. Verify maps with real Android tiles and verify login,
   Join, chat and manual check-in against the staging FastAPI API.

**Do not report an APK as built until EAS returns an artifact URL** and
the app has been tested on a real Android device. Android key configuration,
EAS account/project initialization, cloud build, and hardware testing still
require human account access and/or physical devices.

### Useful official references

- Expo: https://docs.expo.dev/build-reference/apk/
- EAS build configuration: https://docs.expo.dev/build/eas-json/
- react-native-maps Android API key setup:
  https://docs.expo.dev/versions/v57.0.0/sdk/map-view/
- EAS preview environment:
  https://docs.expo.dev/eas/environment-variables/usage/

## Why not put the backend or Google Maps secrets in the mobile app?

`EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL` is intentionally public. Supabase
`service_role` keys, hardware device keys, email passwords and production
secrets must **never** be bundled. Google Maps *Android* API keys are embedded
into the native app at build time and must be restricted to the signed
Android package and SHA-1 in Google Cloud. This is not a substitute for
account access and quota/billing controls.
