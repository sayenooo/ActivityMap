import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const authStart=app.indexOf('if(restoringSession||switchingAccount||(!token&&!guestExplore298))return (');
const mainStart=app.indexOf('  return (\n    <SafeAreaView style={[styles.container',authStart);
const auth=app.slice(authStart,mainStart);
test('v298 auth is separate and guest discovery requires an explicit choice',()=>{
 assert.ok(authStart>0&&mainStart>authStart);
 assert.ok(auth.includes('title="Explore as guest"'));
 assert.ok(auth.includes('setGuestExplore298(true)'));
 assert.ok(!auth.includes('<MapView'));
 assert.ok(app.slice(mainStart).includes('Sign in from guest Explore'));
});
test('v298 password visibility is explicit, reset on auth mode changes, and no empty sign-in',()=>{
 assert.ok(auth.includes('secureTextEntry={!passwordVisible298}'));
 assert.ok(auth.includes("passwordVisible298?'Hide password':'Show password'"));
 assert.ok(auth.includes('disabled={busy||!email.trim()||!password}'));
 assert.ok(auth.includes('setPasswordVisible298(false)'));
});
test('v298 search precedes favorites and filter controls; list is the default',()=>{
 const explore=app.slice(app.indexOf('<View style={styles.exploreSection}'));
 assert.ok(explore.indexOf('styles.exploreSearchRow')<explore.indexOf('styles.favoriteTabs'));
 assert.ok(explore.indexOf('styles.exploreSearchRow')<explore.indexOf('styles.quickDiscover90'));
 assert.ok(app.includes("useState<'map' | 'list'>('list')"));
 assert.ok(!explore.includes('<DiscoverHero108'));
 assert.ok(explore.includes('No upcoming activities yet'));
 assert.ok(explore.includes('Could not load activities'));
});
test('v298 App TSX parses',()=>{
 const ast=ts.createSourceFile('App.tsx',app,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
