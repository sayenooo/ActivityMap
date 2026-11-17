import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REPORT_REASONS, cleanReportDetails} from '../reporting.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const sql=read('../../database/updates/20261117_member_reports.sql');
const app=read('../../backend/app/main.py');
const schema=read('../../backend/app/schemas.py');
const chat=read('../ChatScreen.tsx');
const card=read('../MemberProfileCard.tsx');
const panel=read('../MemberReportPanel.tsx');

test('report categories fixed, details bounded',()=>{
 assert.deepEqual(REPORT_REASONS.map(x=>x.value),['harassment','spam','unsafe','other']);
 assert.equal(cleanReportDetails('  example  '),'example');
 assert.throws(()=>cleanReportDetails('x'.repeat(501)));
 assert.throws(()=>cleanReportDetails('a\u0000b'));
});

test('report is available only from membership-verified profile',()=>{
 assert.ok(chat.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
 assert.ok(chat.includes('friendTargetRef.current !== verifiedId'));
 assert.ok(chat.includes("api<{status: 'submitted'}>('/me/reports', authToken, 'POST'"));
 assert.ok(chat.includes('target_id: verifiedId, activity_id: activityId, reason, details'));
 assert.ok(chat.includes('onReportMember={authToken && activityId ? submitMemberReport : undefined}'));
 assert.ok(card.includes('!isSelf && onReportMember'));
 assert.ok(chat.includes('key={`${activityId ?? \'\'}:${selectedMember.user_id}`}'),
   'switching members or activities resets report form state');
 assert.ok(!card.includes('member.user_id'),
   'profile card must not reference internal member IDs');
 assert.ok(panel.includes('REPORT_REASONS.map'));
 assert.ok(panel.includes('Submit report'));
 assert.ok(panel.includes('Report recorded privately'));
 assert.ok(!panel.includes('AsyncStorage'));
});

test('authenticated API validates caller and only returns acknowledgement',()=>{
 assert.ok(schema.includes('class MemberReport(Request):'));
 assert.ok(schema.includes("Literal['harassment', 'spam', 'unsafe', 'other']"));
 assert.ok(app.includes("@app.post('/api/v1/me/reports', status_code=201)"));
 assert.ok(app.includes("rpc('member_report_submit'"));
 assert.ok(app.includes("return {'status': 'submitted'}"));
});

test('SQL checks shared group chat and does not grant reports table access',()=>{
 assert.ok(sql.includes('alter table public.member_reports enable row level security'));
 assert.ok(sql.includes('revoke all on public.member_reports from public,anon,authenticated'));
 assert.ok(sql.includes('if not private.chat_readable(p_activity_id)'));
 assert.ok(sql.includes('and p.user_id = p_reported and p.left_at is null'));
 assert.ok(sql.includes('pg_advisory_xact_lock'));
 assert.ok(sql.includes("r.created_at > now() - interval '24 hours'"));
 assert.ok(sql.includes('>= 5'));
 assert.ok(sql.includes("return jsonb_build_object('status','submitted')"));
 assert.ok(sql.includes('grant execute on function public.member_report_submit(uuid,uuid,text,text) to authenticated'));
 assert.ok(!sql.includes('grant select on public.member_reports'));
 assert.ok(!sql.includes('to anon;'));
});
