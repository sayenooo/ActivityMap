# ActivityMap v174 — Expo SDK 58 lockfile recovery

## Verified blocker (22 November 2026)

The tracked `mobile/package.json` requires Expo `~58.0.0`, React
`19.3.0`, React Native `0.88.0`, and additional Expo packages. However,
the tracked `mobile/package-lock.json` still has Expo `~57.0.29`
with resolved `node_modules/expo` `57.0.29`.

The tracked root lock differs from the manifest in **nine production
dependencies** (expo, react, react-native, react-native-maps,
expo-secure-store, expo-image-picker, expo-file-system,
expo-image-manipulator, expo-clipboard) and **one dev dependency**
(@types/react). This is why the existing strict v120 lockfile gate must
report `BLOCKED` for the committed tree; `npm ci` is not a valid
substitute for generating a synchronized lockfile.

The GitHub Actions runs also show failed API/database jobs with no
retrievable steps, and fetching a previous mobile job log returned
`404 BlobNotFound`. Therefore **the lock mismatch is a confirmed
mobile CI blocker**, but these observations do *not* prove the complete
root cause of every failed Actions job.

## Safe workflow on the user's Windows checkout

From `C:\Users\sayen\Documents\ActivityMap-demo` in CMD:

```bat
cd /d C:\Users\sayen\Documents\ActivityMap-demo
git status --short
node scripts\repair_mobile_lockfile_v174.cjs
```

If it prints **READY**, the locally installed/repaired Expo 58 lock is
already consistent. **Do not regenerate it.** Its exact contents can be
submitted for review and committed to GitHub. In particular, if your
existing `mobile/package-lock.json` was previously repaired on Windows,
preserve it; the remote file has not yet been fixed.

If it prints **BLOCKED** and **neither mobile/package.json nor
mobile/package-lock.json has local edits**, you may explicitly regenerate
the lock from npm registry (requires Node.js 22, npm and internet access):

```bat
node scripts\repair_mobile_lockfile_v174.cjs --repair
node scripts\verify_mobile_lockfile_v120.cjs --strict
git diff -- mobile/package-lock.json
```

The repair uses `npm install --package-lock-only --ignore-scripts
--no-audit --no-fund` in the mobile directory. It **never** runs
`git add`, `git commit`, `git push`, resets or discards files. It
refuses the repair when either mobile package file is locally modified.
Do not use `git reset --hard`, delete a good Expo 58 lock, or change
the manifest back to Expo 57 to make CI green.

After obtaining a READY lock, verify installed dependencies and code:

```bat
cd mobile
npm ci --no-audit --no-fund
npm run typecheck
npm test
npx expo install --check
cd ..
```

`npm ci` updates local node_modules, so run only after saving any local
environment work that must be retained. Device testing follows separately
via the established Expo Windows launcher.

## Shipping the fix to main

The **full, real, npm-resolved** `mobile/package-lock.json` from a READY
checkout must be committed to the repository. Merely changing the lock
root from 57 to 58 is *not* enough; nested package metadata and integrity
hashes must come from npm. The assistant cannot infer or fabricate that
tree without npm registry access or the user's already synchronized file.

To let ChatGPT commit the exact repaired lock safely, attach the local
`mobile/package-lock.json` to the ActivityMap conversation. Alternatively
commit the verified file on a review branch and provide the PR. Re-run
the existing GitHub Actions gates after the synchronized file is merged.
