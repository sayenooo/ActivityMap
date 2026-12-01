import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeFavoriteIds,filterFavoriteActivities,countUnavailableFavorites,MAX_FAVORITES}
 from '../favoriteActivities.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const details=read('../ActivityDetailsPanel.tsx');
const api=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_favorite_activities.sql');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const one='11111111-1111-4111-8111-111111111111';
const two='22222222-2222-4222-8222-222222222222';
const three='33333333-3333-4333-8333-333333333333';

test('favorite identifiers are strictly validated, normalized and capped',()=>{
 assert.deepEqual(normalizeFavoriteIds([one,one.toUpperCase(),two,'bad',null,{},'../../../secrets']),
  [one,two]);
 assert.deepEqual(normalizeFavoriteIds('not an array'),[]);
 assert.equal(MAX_FAVORITES,100);
 const many=Array.from({length:150},(_,i)=>
  i.toString(16).padStart(8,'0')+'-1111-4111-8111-111111111111');
 assert.equal(normalizeFavoriteIds(many).length,100);
});

test('only actual supplied discoverable activities display, not spoofed favorites',()=>{
 const activities=[{id:one,title:'Hiking'},{id:two,title:'Painting'}];
 assert.deepEqual(filterFavoriteActivities(activities,[two,three],true),
  [{id:two,title:'Painting'}]);
 assert.deepEqual(filterFavoriteActivities(activities,[two,three],false),activities);
 assert.deepEqual(filterFavoriteActivities([],[one],true),[]);
 assert.equal(countUnavailableFavorites([one,two,three],activities),1);
 assert.equal(countUnavailableFavorites([one,two],activities),0);
});

test('favorite SQL is account private, server-authorizes active and nonhidden events',()=>{
 assert.ok(sql.includes('primary key (owner_id, activity_id)'));
 assert.ok(sql.includes('alter table public.favorite_activities enable row level security'));
 assert.ok(sql.includes('revoke all on public.favorite_activities from public,anon,authenticated'));
 assert.ok(sql.includes('v_owner uuid := (select auth.uid())'));
 assert.ok(sql.includes('where owner_id=v_owner and activity_id=p_activity_id'));
 assert.ok(sql.includes("a.status='ACTIVE' and a.hidden_at is null and a.end_at>now()"));
 assert.ok(sql.includes('Favorite limit reached (100)'));
 assert.ok(sql.includes('not exists('));
 assert.ok(sql.includes('pg_advisory_xact_lock'));
 assert.ok(sql.includes('grant execute on function public.favorite_activities_list() to authenticated'));
 assert.ok(sql.includes('grant execute on function public.favorite_activity_toggle(uuid) to authenticated'));
 assert.ok(!sql.includes('grant execute on function public.favorite_activity_toggle(uuid) to anon'));
});

test('favorites API accepts only UUIDs and caller JWT, with no user-supplied owner',()=>{
 assert.ok(api.includes("rpc('favorite_activities_list', {}, user.token)"));
 assert.ok(api.includes("rpc('favorite_activity_toggle'"));
 assert.ok(api.includes("'p_activity_id': str(activity_id)}, user.token"));
 assert.ok(api.includes("rpc('favorite_activities_clear_unavailable', {}, user.token)"));
 assert.ok(api.includes("response.headers['Cache-Control'] = 'private, no-store'"));
 assert.ok(api.includes("Depends(authenticated_user)"));
});

test('Explore Favorites retains map/list, source availability, and real event details',()=>{
 assert.ok(app.includes("const [favoritesOnly,setFavoritesOnly]=useState(false)"));
 assert.ok(app.includes('filterFavoriteActivities('));
 assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
 assert.ok(app.includes("sortExploreActivities(filterExploreTime(visible, timeFilter, discoveryNow))"));
 assert.ok(app.includes('accessibilityLabel="Favorite activities"'));
 assert.ok(app.includes('setExploreMode(\'list\')'));
 assert.ok(app.includes("exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker"));
 assert.ok(app.includes("onOpen={() => openActivityDetails(activity, 'explore')}"));
 assert.ok(app.includes('accessibilityLabel="Clear unavailable favorite activities"'));
 assert.ok(app.includes("No available favorites"));
});

test('Details save/unsave is a separate, disabled-while-busy action from Join',()=>{
 assert.ok(details.includes('accessibilityLabel={isFavorite?\'Remove activity from favorites\':\'Save activity to favorites\'}'));
 assert.ok(details.includes("isFavorite?'★ Saved':'☆ Save'"));
 assert.ok(details.includes('onPress={onToggleFavorite} disabled={favoriteBusy}'));
 assert.ok(details.includes("onPress={joinOrConfirmLeave} disabled={busy || (joined ? !canLeave : !canJoin)}"));
 assert.ok(details.includes("Alert.alert('Leave this activity?'"));
 assert.ok(details.includes('onPress: () => onLeaveConfirmed(activity.id)'));
 assert.ok(app.includes('onToggleFavorite={() => { if (selected) void toggleFavorite(selected.id); }}'));
 assert.ok(app.includes("if(result?.activity_id!==activityId||typeof result.favorite!=='boolean')"));
});

test('switching accounts prevents stale favorites and rejects unconfirmed responses',()=>{
 assert.ok(app.includes('setFavoriteLoadedFor(null);setFavoriteIds([]);setFavoriteError(\'\')'));
 assert.ok(app.includes('setFavoriteIds([]);setFavoriteLoadedFor(null);setFavoriteError(\'\');setFavoritesOnly(false)'));
 assert.ok(app.includes('const favoriteReady=!!userId&&favoriteLoadedFor===userId;'));
 assert.ok(app.includes('favoriteReady?favoriteIds:[],favoritesOnly'));
 assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
 assert.ok(app.includes('favoriteLock.current=true;'));
 assert.ok(app.includes('accessibilityLabel="Retry loading favorites"'));
 assert.ok(app.includes('setFavoriteRefresh(n=>n+1)'));
});

test('Windows launcher verifies Explore 18.0 while preserving chat version guards',()=>{
 assert.ok(app.includes('Explore v18.0'));
 assert.ok(launcher.includes("$expectedExploreMarker = 'Explore v18.0'"));
 assert.ok(launcher.includes('STALE ACTIVITYMAP EXPLORE'));
 assert.ok(launcher.includes("$expectedInboxMarker = 'v15.0'"));
 assert.ok(launcher.includes("$expectedDmMarker = 'v17.0'"));
});
