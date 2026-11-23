import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const picker=read('../ForwardMessagePicker.tsx');
const joined=read('../JoinedChatPanel.tsx');

test('v236 Forward modal keeps the composer and confirm action reachable with iOS keyboard',()=>{
 assert.ok(picker.includes('KeyboardAvoidingView'));
 assert.ok(picker.includes("behavior={Platform.OS==='ios'?'padding':undefined}"));
 assert.ok(picker.includes('keyboardShouldPersistTaps="handled"'));
 assert.ok(picker.includes('<ScrollView'));
 assert.ok(picker.includes('   </KeyboardAvoidingView>'));
 assert.ok(picker.includes("minHeight:48"),'confirm action remains touch-friendly');
 assert.ok(picker.includes("minHeight:44"),'cancel action remains touch-friendly');
});

test('v236 Forward modal uses original ActivityMap dark, high-contrast chat palette',()=>{
 for(const token of [
  "root:{flex:1,backgroundColor:'#101116'",
  "title:{fontWeight:'800',fontSize:22,color:'#F5F5FF'",
  "preview:{backgroundColor:'#20232F'",
  "search:{margin:16,borderRadius:13,backgroundColor:'#252831'",
  "destination:{flexDirection:'row',alignItems:'center'",
  "selected:{borderColor:'#9294FF',backgroundColor:'#303354'",
  "footer:{borderTopWidth:1,borderTopColor:'#393D4D'",
  "send:{alignItems:'center',justifyContent:'center',minHeight:48",
 ])assert.ok(picker.includes(token),token);
 assert.ok(!picker.includes("root:{flex:1,backgroundColor:'#fff'"));
});

test('v236 group verification, retry and unavailable states do not flash a bright screen',()=>{
 for(const token of [
  "fallback: { flex: 1, padding: 22, gap: 18, backgroundColor: '#101116' }",
  "backText: { color: '#C6C8FF'",
  "message: { color: '#D6D8E7'",
  "retryBar118: { flexDirection: 'row'",
  "backgroundColor: '#34252D'",
  "notice: { flex: 1, paddingVertical: 8, fontSize: 12, color: '#FFC4C9' }",
  '<ActivityIndicator color="#AAAFFF" />',
 ])assert.ok(joined.includes(token),token);
 assert.ok(joined.includes("Chat is unavailable. You may no longer have access to this activity."));
 assert.ok(joined.includes('disabled={loading}'));
});

test('v236 modal still requires live Forward selection and exact cutoff on Send',()=>{
 assert.ok(picker.includes('const activeChosen232=currentForwardSelection232(chosen,shown);'));
 assert.ok(picker.includes('if(!destination232||submitting.current)return;'));
 assert.ok(picker.includes('forwardGroupWritable233(row.activity,Date.now())'));
 assert.ok(picker.includes('await onSend(destination232,forwardContent(text))'));
 assert.ok(picker.includes('disabled={!activeChosen232||busy}'));
 assert.ok(picker.includes("Check the destination before trying again to avoid duplicates."));
});

test('v236 My Events does not display or write group history before verified access',()=>{
 assert.ok(joined.includes('safeJoinedChat118(chat, !error && !loading && isForeground)'));
 assert.ok(joined.includes('if(!text||!joinedWritesVerified230())'));
 assert.ok(joined.includes('canWriteJoinedChat230({'));
 assert.ok(joined.includes('setChat(null);'));
 assert.ok(joined.includes('setMessages([]);'));
});

test('v236 changed React Native screens have valid TSX syntax',()=>{
 for(const [name,source] of [
  ['ForwardMessagePicker.tsx',picker],
  ['JoinedChatPanel.tsx',joined],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
