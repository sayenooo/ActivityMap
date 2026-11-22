import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../groupPhotoGrid189.ts');
const viewer=read('../groupPhotoViewer124.ts');
const section=(a,b)=>screen.slice(screen.indexOf(a),screen.indexOf(b,screen.indexOf(a)));

test('v190 private media immediately disappears when a group is no longer foreground',()=>{
 assert.ok(screen.includes('const photoSource124=isForeground&&activePhotoId124&&activityId&&authToken'));
 assert.ok(screen.includes('isForeground?groupPhotoGrid189(photoIds124,BASE_URL,activityId,authToken):[]'));
 assert.ok(screen.includes('if(!isForeground||!activityId||!authToken)return [];'));
 assert.ok(screen.includes('},[photoStrip187,activityId,authToken,isForeground]);'));
 assert.ok(screen.includes('if(!isForeground||!activityId||!authToken||!photoIds124.includes(messageId))return;'));
 assert.ok(screen.includes('if(!isForeground||!nextId||!photoIds124.includes(nextId))return;'));
});

test('v190 current photo revocation discards the modal and old grid selection',()=>{
 const guard=section('  // Dismiss immediately when the selected photo is no longer authorized.',
  '  // v127: quoted replies navigate only within this freshly loaded group history.');
 assert.ok(guard.includes('if(photoSelection124&&!photoSource124)'));
 assert.ok(guard.includes('closePhotoViewer191();'));
 assert.ok(screen.includes('resetPhotoZoom126();setPhotoGridOpen189(false);setPhotoSelection124(null);'));
 assert.ok(guard.includes('photoSource124?.uri,isForeground'));
 assert.ok(screen.includes('photoPosition124(photoIds124,photoSelection124?.id)'));
 assert.ok(screen.includes('photoSelection124?.scope===photoScope124'));
});

test('v190 photo shortcut only appears for authenticated, foreground, loaded photos',()=>{
 assert.ok(screen.includes('!!activityId&&!membersOpen&&isForeground&&photoGridData189.length>0&&'));
 assert.ok(screen.includes('accessibilityLabel="Browse shared group photos"'));
 assert.ok(screen.includes('accessibilityHint="Opens the private photo grid of loaded group messages"'));
 assert.ok(screen.includes('onPress={()=>{setGroupOptionsOpen195(false);openGroupPhotoGrid190();}}'));
 assert.ok(screen.includes('style={styles.groupOption195}') &&
    screen.includes('accessibilityLabel="Browse shared group photos"'));
 assert.ok(screen.includes('photoShortcut190:{minWidth:42'));
 assert.ok(screen.includes('const photoIds124=useMemo(()=>visibleGroupPhotos124(messages),[messages])'));
});

test('v190 photo shortcut opens an existing confirmed image and the same private grid',()=>{
 const action=section('  function openGroupPhotoGrid190(){','  useEffect(() => {\n    setOutbox(');
 assert.ok(action.includes('if(!isForeground||membersOpen||!activityId||!authToken||'));
 assert.ok(action.includes('photoGridData189.length===0)return;'));
 assert.ok(action.includes('const selected=photoGridData189[photoGridData189.length-1];'));
 assert.ok(action.includes('closeSearch();'));
 assert.ok(action.includes('openPhoto124(selected.id);'));
 assert.ok(action.includes('setPhotoGridOpen189(true);'));
 assert.ok(screen.includes('numColumns={2}'));
 assert.ok(screen.includes('data={photoGridData189}'));
 assert.ok(screen.includes('onPress={()=>{movePhoto124(item.id);setPhotoGridOpen189(false);}}'));
});

test('v190 private URLs have no token query parameters and never rely on public media',()=>{
 assert.ok(helper.includes('privateGroupPhotoSource124(baseUrl,activityId,id,authToken)'));
 assert.ok(viewer.includes('headers:{Authorization:`Bearer ${token}`}'));
 assert.ok(!helper.includes('getPublicUrl'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!screen.includes('getPublicUrl('));
 assert.ok(screen.includes('const photoGridData189=useMemo('));
});

test('v190 group photo-grid shortcut does not merge or alter message actions',()=>{
 for(const expected of [
  'data={visibleMessages}','keyExtractor={item => item.id}',
  'setActionMessage(item)',
  'setReplyTo(item); setActionMessage(null);',
  'onPress={() => void reactToMessage(item.id, reaction.emoji)}',
  'album={photoAlbum188}',
  'onPress={()=>movePhoto124(thumb.id)}',
  'accessibilityLabel="Close photo viewer"',
 ]){
   assert.ok(screen.includes(expected),expected);
 }
});

test('v190 chat and existing private photo helpers still parse as TS/TSX',()=>{
 const sources=[
   ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
   ['groupPhotoGrid189.ts',helper,ts.ScriptKind.TS],
   ['groupPhotoViewer124.ts',viewer,ts.ScriptKind.TS],
 ];
 for(const [name,source,kind] of sources){
   const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>
     ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
