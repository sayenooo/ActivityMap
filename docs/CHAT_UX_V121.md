# ActivityMap Chat UX v121 — comfortable everyday messenger

**Reference:** Telegram-style chat screenshot supplied by the project owner on 19 November 2026. This is a design reference only: ActivityMap keeps its own branding, palette and chat membership/authorization model. The reference shows a *channel* with subscribers and broadcast composer; ActivityMap's current conversations are **group chats and private DMs**, not broadcast channels.

## What we observed in the reference

- Compact header: prominent name, a small secondary line and discrete controls.
- Sticky pinned-message strip: separate title and short preview, immediately under header.
- Conversation feels separate from navigation: relaxed background and unobtrusive timestamps.
- A predictable one-handed input row, with secondary functions behind icons.
- Attached photos/files are communicated by recognizable small controls, not dense technical text.

## v121 implemented in mobile source

1. **Pinned message** — a compact two-line strip: “Pinned message” label, a preview that collapses whitespace and truncates safely, and one-tap jump to the already loaded pinned message. Unpin is a **separate 44pt sibling** control visible only to users allowed by existing group settings. Removed or pending media shows a generic description, never private text or a file URL.
2. **Group attachments** — default composer displays one accessible **+** toggle; the secondary tray exposes the existing Sticker, GIF and Photo/video actions, with captions. Keyboard, draft, server-authorized upload, send guard and no-silent-retry behavior are unchanged. Media panels are user-triggered.
3. **Conversation identity** — small fallback initials avatars beside group and DM titles. The letters are derived exclusively from the already-rendered title/name, not from user lookups. No fictitious “online”, last-seen, subscription or typing indicators.
4. **Private DM timeline** — local Today / Yesterday / date separators when the date changes in loaded messages. Empty or malformed timestamps create no chip. The date is rendered from the device's local calendar.
5. **Visual rhythm** — slightly tighter header/composer spacing, neutral conversation canvas and denser message bubbles, retaining the original ActivityMap blue, accessibility size and message semantics.

## Security and scope unchanged

- The backend remains authoritative for membership, event-specific 20h closing, moderation, sends, reads and reactions.
- **No new API endpoints, SQL changes, permissions, dependency changes or private persistence.**
- v121 does not introduce new sticker uploads, bots, voice messages, broadcast channels, WebSockets, full Telegram features, or remote OS push notifications.
- Photo/video stays behind the already existing authorized native picker and moderation flows.
- A pinned message outside the currently loaded message window still cannot be jumped to; v121 does **not** pretend older messages are already loaded.

## Windows acceptance

From the ActivityMap repository root:

```bat
git pull --ff-only origin feat/mobile-organizer-workflow-20261116
cd mobile
npm run typecheck
node --experimental-strip-types --test tests/chatChrome121.test.mjs tests/chatVisual113.test.mjs tests/chatComposerUX.test.mjs tests/groupMediaUI.test.mjs tests/chatMessenger.test.mjs
npm test
cd ..
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

A previous Windows log before v121 confirmed **1834 mobile tests passed, 0 failed** and local Expo lockfile READY. The v121 tests and full iPhone view must be rechecked after pulling this commit.

## Physical iPhone checks

| Scenario | Expected |
|---|---|
| Open an authorized group | Title, initials avatar and compact header fit iPhone 12 mini width without hiding Back |
| Pin normal text message | Two-line strip appears under header, tap jumps to the real loaded message |
| Pin video/photo or review-pending media | Preview labels do not expose hidden text, URLs or thumbnails |
| Organizer/admin unpins | Separate Unpin tap works without triggering jump |
| Ordinary participant views pin | No Unpin action appears if server/group settings deny management |
| Type a long group message | Keyboard does not cover input, text wraps normally and Send works once |
| Tap + in group composer | Existing Stickers, GIFs, Photo/video become available without crowding input |
| Select photo/video | Native picker and existing moderation still work |
| Open friend DM with messages across days | Today, Yesterday and older dates appear once per date section |
| Reply and edit a DM | Inline reply preview, send, message search and edit still behave normally |
| Switch test accounts | No other account's chat history, drafts or private data survives in the wrong conversation |
| Turn off network then retry | No duplicate message; existing v118 read-only recovery remains intact |

## Next improvements (not implemented in v121)

- Better combined attachment sheet with an explicit Gallery/Camera flow where supported.
- Pinned-message history or jump-to-older-message pagination, authorized and on-demand.
- Proper in-chat media gallery with thumbnails and secure video playback.
- Message delivery/read transitions only when backend supports truthful status.
- Further accessibility and narrow-screen UI tests; optional subtle original chat wallpaper.

**Release gate:** v121 is a UI iteration for the existing demo. It is not marked device-accepted until the Windows suite and phone checklist have been completed.
