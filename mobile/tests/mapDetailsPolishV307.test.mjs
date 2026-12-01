import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const details=readFileSync(new URL('../ActivityDetailsPanel.tsx',import.meta.url),'utf8');
test('v307 map appears before event picker and focused preview',()=>{
 const start=app.indexOf("{exploreMode === 'map' && <View style={styles.mapContainer}");
 const map=app.indexOf('<MapView ref={exploreMapRef}',start);
 const picker=app.indexOf('accessibilityLabel="Toggle map event strip"',start);
 const preview=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>',start);
 assert.ok(start>=0&&map>start&&picker>map&&preview>picker);
 assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates)'));
 assert.ok(app.includes('quickMapPage91.total'));
 assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"));
});
test('v307 details time boundary updates without reopening and guards chat taps',()=>{
 assert.ok(details.includes('setInterval(()=>setClock307(Date.now()),1000)'));
 assert.ok(details.includes('return ()=>clearInterval(timer)'));
 assert.ok(details.includes('canJoinActivity(activity, clock307)'));
 assert.ok(details.includes('canLeaveActivity(activity, clock307)'));
 assert.ok(details.includes('!chatWindowOpen119(activity,Date.now())'));
 assert.ok(details.includes("chat?.status==='ACTIVE'"));
 assert.ok(details.includes('Event chat is closed.'));
});
test('v307 changed source parses',()=>{
 for(const [name,source] of [['App.tsx',app],['ActivityDetailsPanel.tsx',details]]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
