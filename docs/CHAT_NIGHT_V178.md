# ActivityMap Chats v178 — Night Messenger UI

**Status:** GitHub feature-branch preview, **not merged**, **not device-accepted**.
**Reference:** user-provided iPhone Telegram dark-mode screenshots (conversation list, pinned group messages, keyboard/composer, attachment sheet).
This is ActivityMap's own interface and interaction model; it does not reproduce Telegram branding or claim Telegram-level feature parity.

## Included

- **Inbox:** dark canvas, flat conversation rows instead of rounded white cards, large initial avatars, compact unread badges, dark search, horizontal folders, smaller utility buttons, short unobtrusive footer.
- **Tab integration:** the Chats tab alone receives a night background and dark bottom navigation; Explore, My Events, Organize and Profile retain their previous theme.
- **Group chat:** night message bubbles, day separators, reply previews, pinned strip, header, dark input, one circular send action, and restyled attachment tray.
- **Direct chat:** matching night bubbles, dates, reaction chips, reply preview, dark input, and circular send action.
- **No transport or authorization changes:** same authenticated API, verified membership, 20-hour read-only window, send locks, draft vault, privacy defaults, unread counts, and attachment restrictions.

## Intentionally not claimed

- Photo/video library grid with live thumbnails is **not** implemented. Native gallery sending remains an explicit **beta** with opt-in confirmation; no fake media picker is added.
- Dark presentation of deeply nested moderator, event-preview, invitation and editing panels is not yet complete.
- Real-time push with the app closed, in-app video playback, server-side full history search and physical iPhone end-to-end tests remain pending.
- The inbox initially hides preview text according to its existing account-scoped privacy preference; tap the preview control to show previews.

## Validation

- GitHub commits and changed-file comparison verified. The new `chatNight178.test.mjs` contains source, privacy, behavior-wiring and TSX parse regressions.
- Previous color-specific tests `chatVisual113`, `chatChrome121` and `chatsTitleHighlights173` were updated for the new visual contract without deleting their safety checks.
- **CI and an actual device test have not been confirmed.** Current GitHub Actions jobs can fail before any runner steps execute. A green `npm test`, `npm run typecheck` and manual device walkthrough are required before merge.

### Windows preview — safe workflow

From the ActivityMap repo root:

```bat
git status --short
git fetch origin
git switch --track origin/feat/telegram-inspired-chat-v178-20261122
cd mobile
npm ci --no-audit --no-fund
npm run typecheck
npm test
cd ..
node scripts\verify_mobile_lockfile_v120.cjs --strict
```

If the first `git status --short` has modifications, **save or commit them before switching**, and do not force-switch or reset. If the branch already exists locally, `git switch feat/telegram-inspired-chat-v178-20261122` instead.

The v175 Windows launcher intentionally accepts only `main` and the named legacy branch; **do not weaken that fail-closed rule** for this unmerged preview. After checking `mobile/.env` has the correct HTTPS staging API, preview with:

```bat
cd mobile
npx expo start --clear --port 8093
```

### Physical iPhone acceptance checklist

1. Open Chats; check title, folders, avatar initials, badges and legibility on narrow iPhone.
2. Search Cyrillic/Kazakh/Korean names; toggle preview privacy, change folders, pin/archive without losing unread counts.
3. Open a group: verify pin text and jump, date separators, replies, reactions, scroll-to-latest and one send action.
4. Open DM: verify reply/edit/delete/send, keyboard covering neither draft nor send, failed-send recovery, and account switching without leaking drafts.
5. Confirm archived/muted/invitation flows and 20-hour group closure still follow server rules.
6. If testing media, use only a non-private test photo and opt into the labeled beta; do not claim success unless it actually uploads.

## Next iteration

Complete dark styling for secondary panels, implement a genuinely reliable photo/video picker only after supervised iPhone acceptance, improve adaptive list virtualization, and finish CI runners and actual two-account smoke tests.
