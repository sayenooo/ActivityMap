import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const schema=readFileSync(new URL('../schema.sql',import.meta.url),'utf8');
test('v322 fresh schema has one transaction and no repeated core tables',()=>{
 assert.equal((schema.match(/^begin;$/gm)||[]).length,1);
 assert.equal((schema.match(/^commit;$/gm)||[]).length,1);
 for(const table of ['activities','participations','stations','card_links','chats','messages']){
  assert.equal((schema.match(new RegExp('^create table public\\.'+table+' \\(','gm'))||[]).length,1,table);
 }
 assert.ok(!/\bas \$(?:\s|$)|end \$;/.test(schema));
});
test('v322 username and member definitions preserve restricted callable surface',()=>{
 assert.ok(schema.includes("create or replace function public.claim_username(p_username text)"));
 assert.ok(schema.includes("create or replace function public.activity_members(p_activity_id uuid)"));
 assert.ok(schema.includes('alter table public.account_usernames enable row level security'));
 assert.ok(schema.includes('revoke all on public.account_usernames from public, anon, authenticated'));
 assert.ok(schema.includes('grant execute on function public.login_email_for_username(text,text) to anon'));
 assert.ok(schema.includes("raise exception 'unauthorized lookup'"));
 assert.ok(schema.includes('revoke all on function private.record_signup_username() from public, anon, authenticated'));
});

test('SQL test auth fixtures use valid dollar-quoted function bodies',()=>{
 for(const name of ['schema.test.mjs','proposalLifecycleV300.test.mjs','proposalAttendanceAuditV302.test.mjs','proposalCardLifecycleV303.test.mjs','proposalIntegrationV323.test.mjs']){
  const source=readFileSync(new URL('./'+name,import.meta.url),'utf8');
  assert.ok(!/\bas \$(?:\s|$)|\s\$;/.test(source),name+' contains a single-dollar SQL delimiter');
  assert.ok(/create function auth\.uid\(\) returns uuid language sql stable as \$\$/.test(source),name+' lacks valid auth.uid fixture');
 }
});
