# ActivityMap — Instagram Direct group-chat UX research & milestone gates

**Research date:** 22 November 2026  
**Focus:** ActivityMap group chats tied to events. Reference: Instagram Direct's conversation design, **not** Meta branding or assets.

## Verified public reference points

- Meta, **4 March 2024**, *Edit Your Messages, Pin Your Chats and More Instagram DM Updates*: https://about.fb.com/news/2024/03/instagram-dm-updates/ . Supports editing, pinned inbox threads, configurable read receipts, message replies, stickers/GIF/media/voice and themes.
- Meta, **19 February 2025**, *New Instagram DM Features to Help You Stay Connected*: https://about.fb.com/news/2025/02/new-instagram-dm-features-stay-connected/ . Documents per-conversation pinned content, translation, scheduling and group invitation QR. ActivityMap **must not** present these as supported until implemented and authorized.
- Meta, **16–17 November 2026**, *Introducing Direct: An App Just for Messaging*: https://about.fb.com/news/2026/11/introducing-direct-an-app-just-for-messaging/ . Meta's standalone Direct experiment in Türkiye/Thailand emphasizes a focused inbox, customizable themes, Notes, sketches, stickers, and contact-limited group messaging. Its regional experiment is a design signal, **not** an ActivityMap dependency or availability claim.

## Instagram's structure and what we actually learn from it

Instagram separates content discovery, social identity, and messaging. Messaging itself has a clear **inbox → conversation → conversation details** hierarchy. The thread prioritizes conversation content; the title/profile entry is also the natural route to group details. Media and expressive reactions are near the composer/individual bubbles, not always-visible administrative navigation.

**We adapt the hierarchy, not the entire Instagram feature set.** ActivityMap is event-centric: **Explore → Event → Join → Authorized group chat**, plus **Chats → Group/DM** and **My Events → Chat**. The group title links to authorized people; event information and organizer controls must remain accurate.

| Surface | Instagram-inspired interaction | ActivityMap implementation / honest gap |
|---|---|---|
| Inbox | Recent people and threads; unmistakable unread state | v193 Messages + private shortcuts; real authenticated inbox only |
| Group header | Avatar + title; profile/details drill-down; minimal actions | v195 avatar/title/search/options; title opens authorized member directory |
| Conversation | Compact chained bubbles; own vs received; accessible time | v134 grouping, v195 indigo + neutral colors, real name/photo initials |
| Message interactions | Reply, hold for reactions/actions, visible reply context | Existing swipe, guarded reactions, actions, reply jump, edit/delete by permissions |
| Composer | Persistent, rounded input; convenient media affordances | Existing one guarded Send, sticker/GIF menu; group camera upload remains beta/paused |
| Details | Members, shared media, group rules | v195 menu, v197 overlay without moving thread; permission-limited Members/Photos/Settings |
| Social extras | Voice, custom themes, Notes, calls, invitations | **NOT SHIPPED**; do not add false online/seen, fake media or unsafe invites |

## UX decisions and guardrails

1. **Chat first:** leave the actual thread visible and stable. Opening group tools is an overlay, not an inline panel that resizes or scrolls messages. Closing via scrim or explicit button.
2. **No false capabilities:** online, seen, typing, theme sync, media upload, and invitation links require real backend support and authorization.
3. **Do not weaken security:** messages and files from authorized group scope only. Member photos/people remain protected. Organizer moderation and close/read-only status prevail over Instagram-like controls.
4. **Keep true conversation semantics:** every bubble remains an individually accessible message even when grouped. A send appears only once; failed delivery cannot masquerade as confirmed.
5. **iPhone ergonomics:** 44+ pt controls, software keyboard, dynamic text, safe insets, fast group scroll, screen-reader labels and proper modal/sheet dismissal.

## Milestone protocol — no repeated Expo QR requests

**Work independently; commit to the current draft feature PR; add tests every iteration.** Checkpoint updates may link commits and state what's unverified, but **do not send a command or QR for every small fix**.

- **M1 — Complete group conversation shell:** stable compact header, group details overlay, sender avatars and bubble grouping, reply/reaction action design, clear composer and event bar. Source checks and regressions included. Still needs local native acceptance.
- **M2 — Reliable daily messaging:** evidence-backed keyboard and send reliability, reactions/replies with no accidental action conflicts, disabled/failed states, image preview/beta gating without hidden broken interactions; add tests for any new logic.
- **M3 — Native review candidate:** only when the change is large and coherent AND Expo dependencies, TypeScript, unit tests and accepted API behavior are validated on a real runner. Then provide **one short Windows launch command** and invite owner to review actual group UI through Expo Go.

If Actions still has zero-executed-step failures, do not claim green CI. A real Windows test run is required before M3 acceptance. If a large visual milestone needs design review before full acceptance, disclose the incomplete gates rather than presenting the preview as production-ready.

## Current progress — 22 November 2026

- **v195:** group header narrowed; authorized Members/Photos/Settings moved into a conditional tools menu; indigo and charcoal bubbles; sender initials; dark search, event and composer.
- **v197:** group menu becomes a dismissible **in-screen overlay sheet** with backdrop and close target; opening it does not resize the message list. Unlike an iOS native modal, it can hand off directly to the existing private group-photo modal.
- **Pending:** actual on-device check and green local/mobile CI. Review keyboard/dynamic type, native overlay touch order, scroll and menu dismissal in M3.
