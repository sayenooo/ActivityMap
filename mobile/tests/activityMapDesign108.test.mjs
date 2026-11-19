import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {AM108,activityCategoryVisual108} from '../activityMapTheme108.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source={
 theme:read('../activityMapTheme108.ts'),
 hero:read('../DiscoverHero108.tsx'),
 app:read('../App.tsx'),
 tabs:read('../BottomTabs.tsx'),
 cards:read('../ExploreActivityCard.tsx'),
 events:read('../MyEventsPanel.tsx'),
 chats:read('../UnifiedChatsPanel.tsx'),
 profile:read('../ProfilePanel.tsx'),
 organizer:read('../OrganizerPanel.tsx'),
};

test('v108 ActivityMap owns a coherent dark-ink electric-blue design system',()=>{
 assert.equal(AM108.ink,'#121A33');
 assert.equal(AM108.primary,'#245BFF');
 assert.equal(AM108.lime,'#D9FF69');
 assert.equal(AM108.radius.card,22);
 assert.ok(source.theme.includes('ActivityMap v108'));
});

test('v108 activity visuals are distinct and based on public category only',()=>{
 assert.equal(activityCategoryVisual108('Lacrosse').symbol,'🏃');
 assert.equal(activityCategoryVisual108('Tech Workshop').symbol,'📚');
 assert.equal(activityCategoryVisual108('Museum').symbol,'🎨');
 assert.equal(activityCategoryVisual108('Hiking').symbol,'🌿');
 assert.equal(activityCategoryVisual108('Hike').symbol,'🌿');
 assert.equal(activityCategoryVisual108('Coffee meetup').symbol,'☕');
 assert.equal(activityCategoryVisual108('Unknown').symbol,'✦');
 assert.notEqual(activityCategoryVisual108('Basketball').accent,
   activityCategoryVisual108('Museum').accent);
});

test('v108 palette helper ignores case and does not touch personal data',()=>{
 assert.deepEqual(activityCategoryVisual108('  YOGA  '),activityCategoryVisual108('yoga'));
 assert.deepEqual(activityCategoryVisual108(null),activityCategoryVisual108(''));
 assert.ok(!source.theme.includes('fetch('));
 assert.ok(!source.theme.includes('SecureStore'));
});

test('v108 hero is real Explore UI, not a dummy mockup',()=>{
 assert.ok(source.app.includes("import DiscoverHero108 from './DiscoverHero108'"));
 assert.ok(source.app.includes('<DiscoverHero108 total={exploreResults.length}'));
 assert.ok(source.app.includes("mode={exploreMode} onMap={()=>setExploreMode('map')}"));
 assert.ok(source.app.includes("onList={()=>{setExploreMode('list');setVisibleLimit(20);}}"));
 assert.ok(source.app.includes('!favoritesOnly&&<DiscoverHero108'));
});

test('v108 hero never invents counts, ratings, bookings or extra permissions',()=>{
 assert.ok(source.hero.includes('Number.isSafeInteger(total)&&total>=0?total:0'));
 assert.ok(source.hero.includes('matching activities'));
 assert.ok(!source.hero.includes('fetch('));
 assert.ok(!source.hero.includes('expo-location'));
 assert.ok(!source.hero.includes('subscribe'));
 assert.ok(!source.hero.includes('ratings'));
});

test('v108 category cards remain proper real event cards with accessible actions',()=>{
 assert.ok(source.cards.includes('activityCategoryVisual108(category)'));
 assert.ok(source.cards.includes('styles.accent108'));
 assert.ok(source.cards.includes('style={[styles.category,'));
 assert.ok(source.cards.includes('activityCardFacts89(activity, now)'));
 assert.ok(source.cards.includes('activityCardAction95(activity, now)'));
 assert.ok(source.cards.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'));
 assert.ok(source.cards.includes("action95.tone==='available'&&styles.primaryActionArrowAvailable108"));
});

test('v108 preserves map and list routing as independent actions',()=>{
 assert.ok(source.app.includes('accessibilityLabel="Map view"'));
 assert.ok(source.app.includes('accessibilityLabel="List view"'));
 assert.ok(source.cards.includes('onShowOnMap(activity)'));
 assert.ok(source.hero.includes('accessibilityLabel="Explore activities on the map"'));
 assert.ok(source.hero.includes('accessibilityLabel="Browse activities in a list"'));
});

test('v108 five-tab app continues to show the original authenticated badges',()=>{
 assert.ok(source.tabs.includes('friendRequestBadge(profileRequests)'));
 assert.ok(source.tabs.includes("tab.key === 'chats' ? totalUnread"));
 assert.ok(source.tabs.includes('activeRail107'));
 assert.ok(source.tabs.includes('createGlyphFrame108'));
 assert.ok(source.app.includes('profileRequests={incomingFriendRequests}'));
});

test('v108 visual language reaches all five destinations',()=>{
 assert.ok(source.events.includes('AM108.radius')||source.events.includes('AM108.surface'));
 assert.ok(source.chats.includes('backgroundColor:AM108.canvas'));
 assert.ok(source.profile.includes('backgroundColor:AM108.ink'));
 assert.ok(source.organizer.includes('backgroundColor:AM108.primary'));
 assert.ok(source.app.includes('backgroundColor:AM108.canvas'));
});

test('v108 chat actions and privacy survive a nonfunctional style update',()=>{
 assert.ok(source.chats.includes('onPress={togglePreviews105}'));
 assert.ok(source.chats.includes('scanDraftIndicators106('));
 assert.ok(source.chats.includes('movePinnedChat102('));
 assert.ok(source.chats.includes('filterUnifiedChats(sortedRows103,search,folder,archived)'));
 assert.ok(source.chats.includes("previewsHidden105?HIDDEN_PREVIEW105"));
});

test('v108 My Events and Organizer retain core action wiring',()=>{
 assert.ok(source.events.includes('onOpenChat(')||source.events.includes('onOpenChat?.(')
   ||source.events.includes('onOpenChat={onOpenChat}'));
 assert.ok(source.events.includes('onOpenDetails(')||source.events.includes('onOpenDetails={onOpenDetails}'));
 assert.ok(source.organizer.includes('canConfirmArrival('));
 assert.ok(source.organizer.includes('validateActivityDraft('));
});

test('v108 Profile retains account separation and secure logout',()=>{
 assert.ok(source.profile.includes('onSignOut'));
 assert.ok(source.profile.includes('authToken'));
 assert.ok(source.profile.includes('{activeEvents}'));
 assert.ok(source.profile.includes('{checkedInEvents}'));
 assert.ok(source.profile.includes('{upcomingEvents}'));
});

test('v108 hero is responsive without untrusted remote imagery',()=>{
 assert.ok(source.hero.includes('overflow:\'hidden\''));
 assert.ok(source.hero.includes('minHeight:45'));
 assert.ok(source.hero.includes('flex:1,minWidth:0'));
 assert.ok(!source.hero.includes('https://'));
 assert.ok(!source.hero.includes('<Image'));
});

test('v108 updated TS and TSX source files parse without syntax diagnostics',()=>{
 for(const [name,content,kind] of [
  ['activityMapTheme108.ts',source.theme,ts.ScriptKind.TS],
  ['DiscoverHero108.tsx',source.hero,ts.ScriptKind.TSX],
  ['App.tsx',source.app,ts.ScriptKind.TSX],
  ['BottomTabs.tsx',source.tabs,ts.ScriptKind.TSX],
  ['ExploreActivityCard.tsx',source.cards,ts.ScriptKind.TSX],
  ['MyEventsPanel.tsx',source.events,ts.ScriptKind.TSX],
  ['UnifiedChatsPanel.tsx',source.chats,ts.ScriptKind.TSX],
  ['ProfilePanel.tsx',source.profile,ts.ScriptKind.TSX],
  ['OrganizerPanel.tsx',source.organizer,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
