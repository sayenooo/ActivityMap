import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {AM108} from '../activityMapTheme108.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const tabs=read('../BottomTabs.tsx');
const card=read('../ExploreActivityCard.tsx');

test('v305 retains ActivityMap identity and shared type/spacing scale',()=>{
 assert.equal(AM108.primary,'#245BFF');
 assert.equal(AM108.lime,'#D9FF69');
 assert.equal(AM108.type.display,34);
 assert.equal(AM108.spacing.lg,16);
});
test('v305 branded auth keeps real sign-in, register, recovery and guest routes',()=>{
 for(const marker of ['authOrbit305','authDisplay305','authIntro305',
   "api<AuthSession>('/auth/login'","api('/auth/register'","api('/auth/forgot-password'",
   'setGuestExplore298(true)','secureTextEntry={!passwordVisible298}'])
   assert.ok(app.includes(marker),marker);
});
test('v305 local tab icons retain actual five-tab routing, selection and unread badges',()=>{
 for(const marker of ['TabIcon305','onPress={() => onSelect(tab.key)}',
  'selected: active === tab.key','friendRequestBadge(profileRequests)','totalUnread','dark178'])
  assert.ok(tabs.includes(marker),marker);
 assert.ok(!tabs.includes('https://'));
 assert.ok(!tabs.includes('fetch('));
});
test('v305 cards continue to use real event and capacity facts',()=>{
 for(const marker of ['activityCardFacts89(activity, now)','activityCardAction95(activity, now)',
  'onOpen(activity)','onShowOnMap(activity)','facts89.capacityLabel'])
  assert.ok(card.includes(marker),marker);
});
test('v305 edited source parses as TypeScript/TSX',()=>{
 for(const [name,content,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],['BottomTabs.tsx',tabs,ts.ScriptKind.TSX],
  ['ExploreActivityCard.tsx',card,ts.ScriptKind.TSX],
  ['activityMapTheme108.ts',read('../activityMapTheme108.ts'),ts.ScriptKind.TS]]){
   const parsed=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
