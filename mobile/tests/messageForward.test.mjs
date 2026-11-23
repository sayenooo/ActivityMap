import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  FORWARD_PREFIX,copyableMessage,forwardableMessage,forwardContent,validForwardTarget,filterForwardTargets
} from '../messageForward.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const picker=read('../ForwardMessagePicker.tsx');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const joined=read('../JoinedChatPanel.tsx');
const sdk=read('../../scripts/check_mobile_sdk.cjs');
const uuid1='11111111-1111-4111-8111-111111111111';
const uuid2='22222222-2222-4222-8222-222222222222';

test('forward content is explicitly labeled, trimmed, bounded to backend 2000 characters',()=>{
 assert.equal(forwardContent(' hello '),FORWARD_PREFIX+'hello');
 assert.throws(()=>forwardContent('   '),/too long/);
 assert.throws(()=>forwardContent('x'.repeat(2000)),/too long/);
 assert.equal(forwardContent('x'.repeat(2000-FORWARD_PREFIX.length)).length,2000);
});

test('only real non-deleted text, never media or pending messages, can be copied or forwarded',()=>{
 assert.equal(forwardableMessage({id:uuid1,content:'Hello'}),true);
 assert.equal(forwardableMessage({id:uuid1,content:'Message deleted',deleted_at:'2026-11-17T00:00:00Z'}),false);
 assert.equal(forwardableMessage({id:uuid1,content:'Photo',media:{kind:'photo'}}),false);
 assert.equal(forwardableMessage({id:'local-pending',content:'Hello'}),false);
 assert.equal(forwardableMessage({id:uuid1,content:'  '}),false);
 assert.equal(forwardableMessage({id:uuid1,content:'x'.repeat(2000)}),false);
 assert.equal(copyableMessage({id:uuid1,content:'x'.repeat(2000)}),true);
});

test('destination validation excludes corrupt or spoofed identifiers and de-duplicates',()=>{
 const a={kind:'group',id:uuid1,title:'Study session'};
 const b={kind:'private',id:uuid2,title:'Mia'};
 assert.equal(validForwardTarget(a),true);
 assert.equal(validForwardTarget({kind:'private',id:'bad',title:'X'}),false);
 assert.equal(validForwardTarget({kind:'admin',id:uuid1,title:'X'}),false);
 assert.equal(filterForwardTargets([a,b,a],'study').length,1);
 assert.equal(filterForwardTargets([a,b], 'MIA')[0].id,uuid2);
 assert.equal(filterForwardTargets([a,b],'none').length,0);
});

test('forward picker requires explicit selection AND Send, prevents repeat taps and duplicate network retries',()=>{
 assert.ok(picker.includes("onPress={()=>setChosen(row)}"));
 assert.ok(picker.includes('disabled={!activeChosen232||busy}'));
 assert.ok(picker.includes("onPress={()=>void send()}"));
 assert.ok(picker.includes('if(!destination232||submitting.current)return'));
 assert.ok(picker.includes('submitting.current=true'));
 assert.ok(picker.includes('submitting.current=false'));
 assert.ok(picker.includes('await onSend(destination232,forwardContent(text))'));
 assert.ok(picker.includes('Check the destination before trying again to avoid duplicates.'));
 assert.ok(picker.includes('setChosen(null)'));
});

test('destination chooser uses only authenticated visible group and private chat directories',()=>{
 assert.ok(picker.includes('forwardGroupWritable233(row.activity,now233)'));
 assert.ok(picker.includes('forwardGroupWritable233(row.activity,Date.now())'));
 assert.ok(app.includes('forwardGroupWritable233(row.activity,Date.now())'));
 assert.ok(picker.includes('directs.filter(validDirectInbox)'));
 assert.ok(picker.includes('filterForwardTargets(targets,query)'));
 assert.ok(app.includes('groups={inboxRows} directs={directInboxRows}'));
 assert.ok(app.includes('inboxRows.some(row=>row.activity.id===target.id'));
 assert.ok(app.includes('directInboxRows.some(row=>row.user_id===target.id'));
});

test('forwarding sends a NEW normal message through the existing authenticated group/DM APIs',()=>{
 assert.ok(app.includes('async function sendForwardText(target:ForwardTarget,content:string)'));
 assert.ok(app.includes('validForwardTarget(target)'));
 assert.ok(app.includes("sessionEpoch.current.snapshot()"));
 assert.ok(app.includes("sessionEpoch.current.isCurrent(session)"));
 assert.ok(app.includes('userId!==verified'));
 assert.ok(app.includes("`/activities/${encodeURIComponent(target.id)}/messages`,token,'POST',{content}"));
 assert.ok(app.includes("`/me/direct-messages/${encodeURIComponent(target.id)}`,token,'POST',{content}"));
 assert.ok(!app.includes('/forward-source/'));
 assert.ok(!picker.includes('SUPABASE_SERVICE_ROLE'));
});

test('both group entry points and private chat support long-press forward and clipboard',()=>{
 assert.ok(app.includes('onForwardText={setForwardText}'));
 assert.ok(joined.includes('onForwardText={onForwardText}'));
 assert.ok(group.includes('accessibilityLabel="Copy group message"'));
 assert.ok(group.includes('accessibilityLabel="Forward group message"'));
 assert.ok(dm.includes('accessibilityLabel="Copy private message"'));
 assert.ok(dm.includes('accessibilityLabel="Forward private message"'));
 assert.ok(group.includes('{groupHeader98.subtitle}'),
    'the group header displays live chat status instead of an obsolete version label');
 assert.ok(dm.includes('{privateChatSubtitle85(messages.length,loading)}'));
 assert.ok(dm.includes('onForwardText(selectedMessage.content)'));
 assert.ok(group.includes('Clipboard.setStringAsync(message.content'));
 assert.ok(dm.includes('Clipboard.setStringAsync(message.content'));
 assert.ok(group.includes("android:{isSensitive:true}"));
 assert.ok(dm.includes("android:{isSensitive:true}"));
 assert.ok(dm.includes('if(!message.deleted_at)setSelectedMessage(message);'));
 assert.ok(dm.includes('selectedMessage.sender_id===userId&&<Pressable'));
});

test('Expo Go 58 native clipboard is installed and verified before QR',()=>{
 const pkg=JSON.parse(read('../package.json'));
 assert.equal(pkg.dependencies['expo-clipboard'],'~58.0.4');
 assert.ok(sdk.includes('installedClipboard'));
 assert.ok(sdk.includes("node_modules/expo-clipboard/package.json"));
});
