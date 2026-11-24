import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {photoAlbumPositions188} from '../photoAlbum188.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const media=read('../GroupMediaBubble186.tsx');
const helper=read('../photoAlbum188.ts');
const base=Date.parse('2026-11-22T04:00:00.000Z');
const photo=(id,minute,sender='user-A',extra={})=>({
  id,sender_id:sender,sent_at:new Date(base+minute*60_000).toISOString(),
  content:'',media:{kind:'photo',status:'visible'},...extra,
});
const ids=Array.from({length:7},(_,i)=>
  String(i+1).padStart(8,'0')+'-1111-4111-8111-111111111111');
const slots=(rows,allow=rows.map(r=>r.id))=>
  photoAlbumPositions188(rows,allow).map(x=>[x.placement,x.count,x.order]);

test('v188 two to four nearby photos form a connected visual album',()=>{
  assert.deepEqual(slots([photo(ids[0],0),photo(ids[1],1)]),
    [['first',2,1],['last',2,2]]);
  assert.deepEqual(slots([photo(ids[0],0),photo(ids[1],1),photo(ids[2],2)]),
    [['first',3,1],['middle',3,2],['last',3,3]]);
  assert.deepEqual(slots([photo(ids[0],0),photo(ids[1],0),photo(ids[2],1),photo(ids[3],2)]),
    [['first',4,1],['middle',4,2],['middle',4,3],['last',4,4]]);
});

test('v188 fifth item starts an independent row and does not create oversized albums',()=>{
  const rows=ids.slice(0,6).map((id,index)=>photo(id,index/10));
  assert.deepEqual(slots(rows),[
    ['first',4,1],['middle',4,2],['middle',4,3],['last',4,4],
    ['first',2,1],['last',2,2],
  ]);
  assert.equal(photoAlbumPositions188(rows,rows.map(x=>x.id)).length,rows.length);
});

test('v188 sender switch, text and video break photo grouping without hiding rows',()=>{
  assert.deepEqual(slots([
    photo(ids[0],0),photo(ids[1],1,'user-B'),photo(ids[2],1.5,'user-A')
  ]),Array.from({length:3},()=>['single',1,1]));
  const withText=[photo(ids[0],0),
    {...photo(ids[1],1),media:undefined,content:'hello'},photo(ids[2],2)];
  assert.deepEqual(slots(withText),Array.from({length:3},()=>['single',1,1]));
  const withVideo=[photo(ids[0],0),
    {...photo(ids[1],1),media:{kind:'video',status:'visible'}},photo(ids[2],2)];
  assert.deepEqual(slots(withVideo),Array.from({length:3},()=>['single',1,1]));
});

test('v188 pending, removed, deleted, replied, edited or reacted images break runs',()=>{
  const exceptions=[
    {media:{kind:'photo',status:'pending'}},
    {media:{kind:'photo',status:'removed'}},
    {deleted_at:'2026-11-22T04:01:00Z'},
    {reply_to_id:ids[0]},
    {edited_at:'2026-11-22T04:01:00Z'},
    {reactions:[{emoji:'❤️',count:1}]},
    {delivery:'sending'},
  ];
  for(const change of exceptions){
    const rows=[photo(ids[0],0),photo(ids[1],1,'user-A',change),photo(ids[2],2)];
    assert.deepEqual(slots(rows),Array.from({length:3},()=>['single',1,1]));
  }
});

test('v188 only IDs from server-visible authorized photo history may group',()=>{
  const rows=[photo(ids[0],0),photo(ids[1],1),photo(ids[2],1.5)];
  assert.deepEqual(slots(rows,[ids[0],ids[2]]),
    Array.from({length:3},()=>['single',1,1]));
  assert.deepEqual(slots(rows,[]),
    Array.from({length:3},()=>['single',1,1]));
  assert.deepEqual(slots(rows,[ids[0],ids[0]]),
    Array.from({length:3},()=>['single',1,1]));
});

test('v188 long gaps and reversed times break; exact 2-minute span is allowed',()=>{
  assert.deepEqual(slots([photo(ids[0],0),photo(ids[1],2)]),
    [['first',2,1],['last',2,2]]);
  assert.deepEqual(slots([photo(ids[0],0),photo(ids[1],2.1)]),
    [['single',1,1],['single',1,1]]);
  assert.deepEqual(slots([photo(ids[0],3),photo(ids[1],2)]),
    [['single',1,1],['single',1,1]]);
  assert.deepEqual(slots([photo(ids[0],0),photo(ids[1],1),photo(ids[2],2.1)]),
    [['first',2,1],['last',2,2],['single',1,1]]);
});

test('v188 local midnight and invalid timestamps cannot blend photo messages',()=>{
  const before=new Date(2026,10,22,23,59).toISOString();
  const after=new Date(2026,10,23,0,0).toISOString();
  assert.deepEqual(slots([
    {...photo(ids[0],0),sent_at:before},
    {...photo(ids[1],1),sent_at:after},
  ]),[['single',1,1],['single',1,1]]);
  assert.deepEqual(slots([
    photo(ids[0],0),{...photo(ids[1],1),sent_at:'invalid'}
  ]),[['single',1,1],['single',1,1]]);
});

test('v188 empty, malformed and overlarge message lists degrade safely',()=>{
  assert.deepEqual(photoAlbumPositions188([],[]),[]);
  assert.deepEqual(photoAlbumPositions188(null,null),[]);
  assert.deepEqual(photoAlbumPositions188({},[]),[]);
  const huge=Array.from({length:501},(_,i)=>photo(String(i),i));
  assert.deepEqual(photoAlbumPositions188(huge,huge.map(x=>x.id)),[]);
});

test('v188 grouping is pure and preserves independently selectable messages',()=>{
  const rows=[photo(ids[0],0),photo(ids[1],1),photo(ids[2],2)];
  const snapshot=JSON.stringify(rows);
  const result=photoAlbumPositions188(rows,rows.map(x=>x.id));
  assert.equal(JSON.stringify(rows),snapshot);
  assert.equal(result.length,rows.length);
  assert.ok(group.includes('photoAlbumPositions188(visibleMessages,photoIds124)'));
  assert.ok(group.includes('data={visibleMessages}'));
  assert.ok(group.includes('keyExtractor={item => item.id}'));
  assert.ok(group.includes('onPress={()=>movePhoto124(thumb.id)}'));
  assert.ok(group.includes('onLongPress={event => {'));
  assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
  assert.ok(group.includes('setReplyTo(item); setActionMessage(null);'));
  assert.ok(group.includes('displayMessageTime(item.sent_at)'));
});

test('v188 connected tiles are compact but still have independent full photo targets',()=>{
  assert.ok(group.includes('albumJoinedBefore188&&styles.photoAlbumRow188'));
  assert.ok(group.includes('!albumJoinedBefore188 && (onLoadMembers'));
  assert.ok(group.includes("photoAlbum188?.placement==='middle'&&styles.photoAlbumMiddle188"));
  assert.ok(group.includes('album={photoAlbum188}'));
  assert.ok(media.includes('albumPhoto188:{height:136,borderRadius:5}'));
  assert.ok(media.includes("album?.placement==='first'"));
  assert.ok(media.includes("album?.placement==='last'"));
  assert.ok(media.includes('{album.count} photos'));
  assert.ok(media.includes('privateGroupPhotoSource124(baseUrl,activityId,messageId,authToken)'));
});

test('v188 helper and two chat source files still parse as TS/TSX',()=>{
  for(const [name,src,kind] of [
    ['photoAlbum188.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
    ['GroupMediaBubble186.tsx',media,ts.ScriptKind.TSX],
  ]){
    const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
