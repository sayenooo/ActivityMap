import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isSafeGifUrl, legacyQuotedReplyContent, REACTION_EMOJIS, STICKER_PACK } from '../chatMedia.ts';

const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const joined = readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const backend = readFileSync(new URL('../../backend/app/main.py', import.meta.url), 'utf8');
const sql = readFileSync(new URL('../../database/updates/20261117_message_reactions.sql', import.meta.url), 'utf8');

test('swipe right and long press are offered without a permanent reply per bubble', () => {
  assert.ok(chat.includes('onTouchStart={event =>'));
  assert.ok(chat.includes('onTouchEnd={event =>'));
  assert.ok(chat.includes('dx > 65 && Math.abs(dy) < 45'));
  assert.ok(chat.includes('onLongPress={() => setActionMessage(item)}'));
  assert.ok(chat.includes('actionMessage?.id === item.id'));
  assert.ok(!chat.includes('↩ Reply</Text>\n              </Pressable>'));
});

test('emoji reactions are restricted to supported values and member permissions', () => {
  assert.equal(REACTION_EMOJIS.length, 6);
  assert.ok(sql.includes('private.chat_readable(p_activity_id)'));
  assert.ok(sql.includes('p_message_id and c.activity_id=p_activity_id'));
  assert.ok(sql.includes('revoke all on public.message_reactions'));
  assert.ok(sql.includes('grant select on public.message_reactions to authenticated'));
  assert.ok(sql.includes('on conflict(message_id,user_id)'));
  assert.ok(backend.includes("rpc('toggle_message_reaction'"));
  assert.ok(backend.includes("'reactions': list(summary[str(row['id'])].values())"));
  assert.ok(joined.includes('onReact={react}'));
  assert.ok(app.includes('onReact={reactChatMessage}'));
});

test('GIF previews require direct HTTPS GIPHY/Tenor .gif URLs, not arbitrary hosts', () => {
  assert.ok(isSafeGifUrl('https://media.giphy.com/media/example/giphy.gif'));
  assert.ok(isSafeGifUrl('https://media1.giphy.com/media/abc/giphy.gif'));
  assert.ok(isSafeGifUrl('https://media.tenor.com/a/b.gif'));
  assert.equal(isSafeGifUrl('https://evil.example.com/track.gif'), false);
  assert.equal(isSafeGifUrl('http://media.tenor.com/a.gif'), false);
  assert.equal(isSafeGifUrl('https://media.tenor.com/a.png'), false);
  assert.equal(isSafeGifUrl('https://media.tenor.com.evil.com/a.gif'), false);
  assert.ok(chat.includes('isSafeGifUrl(item.content)'));
});

test('sticker and GIF actions send through the same authenticated chat endpoint', () => {
  assert.ok(STICKER_PACK.length >= 12);
  assert.ok(chat.includes('onSendMedia?: (content: string) => Promise<boolean>'));
  assert.ok(chat.includes('accessibilityLabel="Choose stickers"'));
  assert.ok(chat.includes('accessibilityLabel="Share GIF"'));
  assert.ok(joined.includes('onSendMedia={content => send(undefined, content)}'));
  assert.ok(app.includes('onSendMedia={content => sendChatMessage(undefined, content)}'));
});

test('legacy reply fallback quotes only a confirmed 422 and never truncates draft', () => {
  assert.equal(legacyQuotedReplyContent('okay', { content: 'Hello', sender_name: 'Mia' }),
    '↪ Mia: Hello\\n\\nokay');
  assert.equal(legacyQuotedReplyContent('x'.repeat(3000), { content: 'Hi' }), null);
  assert.equal(legacyQuotedReplyContent('Hi'), null);
  assert.ok(joined.includes('reason instanceof ApiHttpError && reason.status === 422'));
  assert.ok(app.includes('reason instanceof ApiHttpError && reason.status === 422'));
  assert.ok(joined.includes('usedLegacyQuote = true'));
});
