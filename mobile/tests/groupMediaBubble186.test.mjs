import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupMediaPresentation186} from '../groupMediaPresentation186.ts';
import {visibleGroupPhotos124,privateGroupPhotoSource124} from '../groupPhotoViewer124.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const component=read('../GroupMediaBubble186.tsx');
const presentation=read('../groupMediaPresentation186.ts');
const viewer=read('../groupPhotoViewer124.ts');
const ids=['11111111-1111-4111-8111-111111111111',
 '22222222-2222-4222-8222-222222222222'];

test('v186 only server-visible and undeleted media are displayed as attachments',()=>{
  assert.deepEqual(groupMediaPresentation186({kind:'photo',status:'visible'},null),
    {display:'photo',label:'Photo'});
  assert.deepEqual(groupMediaPresentation186({kind:'video',status:'visible'},null),
    {display:'video',label:'Video'});
  assert.deepEqual(groupMediaPresentation186({kind:'photo',status:'pending'},null),
    {display:'status',label:'Photo awaiting organizer review'});
  assert.deepEqual(groupMediaPresentation186({kind:'video',status:'pending'},null),
    {display:'status',label:'Video awaiting organizer review'});
  assert.deepEqual(groupMediaPresentation186({kind:'photo',status:'removed'},null),
    {display:'status',label:'Attachment removed'});
  assert.deepEqual(groupMediaPresentation186(
    {kind:'photo',status:'visible'},'2026-11-22T14:00:00Z'),
    {display:'status',label:'Message deleted'});
});

test('v186 malformed or absent media cannot obtain a file source',()=>{
  for(const value of [null,undefined,{},'photo',
    {kind:'photo',status:'unknown'}, {kind:'iframe',status:'visible'}]){
    assert.deepEqual(groupMediaPresentation186(value,null),{display:'none'});
  }
  assert.ok(component.includes("presentation.display==='photo'&&activityId&&authToken"));
  assert.ok(component.includes("privateGroupPhotoSource124(baseUrl,activityId,messageId,authToken)"));
  assert.ok(!component.includes('getPublicUrl'));
  assert.ok(!component.includes('Linking.openURL'));
  assert.ok(!component.includes('fetch('));
});

test('v186 bearer secret stays in the header, never the URL or app-visible text',()=>{
  const photo=privateGroupPhotoSource124('https://example.org',ids[0],ids[1],
    'test.JWT.private');
  assert.ok(photo);
  assert.ok(!photo.uri.includes('test.JWT.private'));
  assert.deepEqual(photo.headers,{Authorization:'Bearer test.JWT.private'});
  assert.ok(!component.includes('Bearer'));
  assert.ok(!component.includes('token='));
});

test('v186 pending/removed/deleted photos do not request photo bytes',()=>{
  assert.ok(component.includes("if(presentation.display==='status')return <View"));
  assert.ok(component.includes("if(presentation.display==='none')return null"));
  const status=component.indexOf("if(presentation.display==='status')return");
  const none=component.indexOf("if(presentation.display==='none')return null");
  const image=component.indexOf("<Image key=");
  assert.ok(none>=0&&status>none&&image>status);
  assert.ok(component.includes("presentation.display==='photo'&&activityId&&authToken"));
  assert.ok(component.includes("if(!source)return <View"));
  assert.ok(presentation.includes("if(deletedAt)return"));
  assert.ok(presentation.includes("if(media.status==='removed')return"));
  assert.ok(presentation.includes("if(media.status==='pending')return"));
  assert.deepEqual(visibleGroupPhotos124([
    {id:ids[0],media:{kind:'photo',status:'visible'},deleted_at:null},
    {id:ids[1],media:{kind:'photo',status:'pending'},deleted_at:null},
  ]),[ids[0]]);
});

test('v186 existing fullscreen group photo flow is unchanged',()=>{
  assert.ok(group.includes('canOpenPhoto={photoIds124.includes(item.id)}'));
  assert.ok(group.includes('if(photoIds124.includes(item.id)&&activityId&&authToken){') &&
    group.includes('lastGroupTextTap199.current=null;openPhoto124(item.id);return;'));
  assert.ok(!group.includes('onPress={()=>openPhoto124(item.id)}'));
  assert.ok(group.includes('photoPosition124(photoIds124,photoSelection124?.id)'));
  assert.ok(group.includes('privateGroupPhotoSource124(BASE_URL,activityId,activePhotoId124,authToken)'));
  assert.ok(component.includes('Tap message to view fullscreen'));
  assert.ok(component.includes('style={styles.sharedPhoto}'));
});

test('v186 visible media gets a compact bubble and fullscreen viewer uses night theme',()=>{
  assert.ok(group.includes("item.media.status==='visible'&&"));
  assert.ok(group.includes("!item.deleted_at&&!item.reply_to_id&&styles.mediaBubble186"));
  assert.ok(group.includes("mediaBubble186:{paddingHorizontal:5,paddingTop:5,paddingBottom:7,gap:6}"));
  assert.ok(group.includes("photoViewer124:{flex:1,backgroundColor:'#0B0C0F'}"));
  assert.ok(component.includes("photoWrap:{width:226,maxWidth:'100%',height:220"));
  assert.ok(component.includes("statusCard:{width:226,maxWidth:'100%'"));
});

test('v186 video remains an explicit signed-link action, no public video URL',()=>{
  assert.ok(group.includes('if(canOpenVideo186){') &&
    group.includes('lastGroupTextTap199.current=null;void openGroupVideo(item.id);return;'));
  assert.ok(!component.includes('onPress={event=>'));
  assert.ok(component.includes('Avoid nested Pressables'));
  assert.ok(group.includes('/video-link`'));
  assert.ok(group.includes("await Linking.openURL(result.url)"));
  assert.ok(!component.includes('/video-link'));
  assert.ok(component.includes("if(presentation.display==='video')return <View"));
  assert.ok(component.includes('Tap to open'));
  assert.ok(group.includes("canOpenVideo186?'Open shared group video'"));
  assert.ok(group.includes("item.media.status==='visible'&&"));
});

test('v186 photo loading, failure and visual status are accessible',()=>{
  assert.ok(component.includes('onLoadStart={()=>{setLoading(true);setFailed(false);}}'));
  assert.ok(component.includes('onError={()=>{setFailed(true);setLoading(false);}}'));
  assert.ok(component.includes('Photo could not load'));
  assert.ok(component.includes('ActivityIndicator'));
  assert.ok(component.includes('Photo awaiting organizer review')===false);
  assert.ok(presentation.includes('Photo awaiting organizer review'));
});

test('v186 component, policy and outer group screen parse cleanly',()=>{
  for(const [name,source,kind] of [
    ['groupMediaPresentation186.ts',presentation,ts.ScriptKind.TS],
    ['GroupMediaBubble186.tsx',component,ts.ScriptKind.TSX],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
  assert.ok(viewer.includes('headers:{Authorization:`Bearer ${token}`}'));
});
