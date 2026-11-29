\set ON_ERROR_STOP on
-- Run only inside the disposable ActivityMap-Restore-Lab PostgreSQL container.
-- Synthetic identities and all writes are rolled back. No network or Storage
-- binaries; the checks exercise real installed RPCs under authenticated RLS.
BEGIN;
SET LOCAL plpgsql.check_asserts = on;
SELECT gen_random_uuid() AS actor_a, gen_random_uuid() AS actor_b,
       gen_random_uuid() AS actor_c \gset
INSERT INTO auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
SELECT id,'authenticated','authenticated',id::text||'@activitymap-acceptance.invalid',
       '{}'::jsonb,jsonb_build_object('display_name','Acceptance fixture'),now(),now()
FROM (VALUES (:'actor_a'::uuid),(:'actor_b'::uuid),(:'actor_c'::uuid)) AS fixtures(id);
SELECT set_config('activitymap.lab.a',:'actor_a',true),
       set_config('activitymap.lab.b',:'actor_b',true),
       set_config('activitymap.lab.c',:'actor_c',true);
SET LOCAL ROLE authenticated;
DO $test$
DECLARE
  a uuid := current_setting('activitymap.lab.a')::uuid;
  b uuid := current_setting('activitymap.lab.b')::uuid;
  c uuid := current_setting('activitymap.lab.c')::uuid;
  event_id uuid;
  group_msg uuid;
  reply_msg uuid;
  dm_msg uuid;
  dm_reply uuid;
  r jsonb;
  path text;
BEGIN
  ASSERT current_user = 'authenticated', 'RPC must run as authenticated';
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  ASSERT auth.uid() = a, 'fixture identity A';
  r := public.save_activity(NULL,jsonb_build_object(
    'title','Acceptance fixture','description','Rollback-only fixture','category','Study',
    'latitude',37.55,'longitude',127.07,'location_name','Fixture campus',
    'start_at',now()+interval '1 day','end_at',now()+interval '1 day 2 hours',
    'registration_open',true,'attendance_enabled',false,'capacity',5));
  event_id := (r->>'id')::uuid;
  ASSERT event_id IS NOT NULL AND r->>'organizer_id'=a::text, 'event created';
  r := public.send_message(event_id,'Acceptance original');
  group_msg := (r->>'id')::uuid;
  ASSERT group_msg IS NOT NULL AND r->>'sender_id'=a::text, 'organizer message';
  r := public.group_chat_settings(event_id,true,true,false,true);
  ASSERT (r->>'allow_photos')::boolean IS TRUE, 'organizer settings';

  PERFORM set_config('request.jwt.claim.sub',c::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
  ASSERT auth.uid()=c, 'fixture identity C';
  BEGIN
    PERFORM public.chat_access(event_id);
    RAISE EXCEPTION 'outsider chat access unexpectedly granted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.send_message(event_id,'Forbidden');
    RAISE EXCEPTION 'outsider send unexpectedly granted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT NOT EXISTS (SELECT 1 FROM public.messages WHERE id=group_msg), 'outsider group RLS';
  path := event_id::text||'/'||c::text||'/'||gen_random_uuid()::text||'.jpg';
  ASSERT private.chat_media_upload_allowed(path,'image/jpeg') IS FALSE, 'outsider upload denied';
  RAISE NOTICE 'PASS: outsider history, send and media authorization';

  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  ASSERT auth.uid()=b, 'fixture identity B';
  ASSERT (public.join_activity(event_id)->>'joined')::boolean IS TRUE, 'join';
  ASSERT public.chat_access(event_id)->>'status'='ACTIVE', 'member access';
  ASSERT EXISTS (SELECT 1 FROM public.messages WHERE id=group_msg), 'member group RLS';
  r := public.send_message_reply(event_id,'Acceptance reply',group_msg);
  reply_msg := (r->>'id')::uuid;
  ASSERT reply_msg IS NOT NULL AND r->>'reply_to_id'=group_msg::text, 'real group reply';
  BEGIN
    PERFORM public.chat_message_edit(event_id,group_msg,'Forbidden edit');
    RAISE EXCEPTION 'foreign message edit unexpectedly granted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT public.chat_message_edit(event_id,reply_msg,'Edited reply')->>'content'='Edited reply', 'own edit';
  PERFORM public.ensure_message_heart(event_id,group_msg);
  PERFORM public.ensure_message_heart(event_id,group_msg);
  ASSERT (SELECT count(*) FROM public.message_reactions WHERE message_id=group_msg AND user_id=b)=1,
    'double tap must not duplicate or remove heart';
  BEGIN
    PERFORM public.chat_pin_message(event_id,group_msg);
    RAISE EXCEPTION 'ordinary member pin unexpectedly granted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  path := event_id::text||'/'||b::text||'/'||gen_random_uuid()::text||'.jpg';
  ASSERT private.chat_media_upload_allowed(path,'image/jpeg') IS TRUE, 'member JPEG path';
  ASSERT private.chat_media_upload_allowed(path,'video/mp4') IS FALSE, 'mismatched MIME';
  ASSERT private.chat_media_upload_allowed(event_id::text||'/'||a::text||'/'||gen_random_uuid()::text||'.jpg','image/jpeg') IS FALSE, 'foreign upload path';
  RAISE NOTICE 'PASS: group join, history, reply, edit, heart, pin denial and upload policy';

  BEGIN
    PERFORM public.dm_send(a,'Forbidden before friendship');
    RAISE EXCEPTION 'pre-friend DM unexpectedly granted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT public.friend_command('send',a,event_id)->>'status'='outgoing', 'request';
  BEGIN
    PERFORM public.friend_command('accept',a,NULL);
    RAISE EXCEPTION 'requester accepted own request';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  ASSERT public.friend_command('accept',b,NULL)->>'status'='friends', 'recipient accepts';
  r := public.dm_send(b,'Acceptance direct original');
  dm_msg := (r->>'id')::uuid;
  ASSERT dm_msg IS NOT NULL AND r->>'sender_id'=a::text, 'direct send';

  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  r := public.dm_send_reply(a,'Acceptance direct reply',dm_msg);
  dm_reply := (r->>'id')::uuid;
  ASSERT dm_reply IS NOT NULL AND r->>'reply_to_id'=dm_msg::text, 'direct reply';
  r := public.dm_toggle_reaction(a,dm_msg,'❤️');
  ASSERT r->>'message_id'=dm_msg::text AND r->'reactions' @> '[{"emoji":"❤️","count":1,"mine":true}]'::jsonb, 'direct reaction';
  ASSERT public.dm_message_edit(a,dm_reply,'Edited direct reply')->>'content'='Edited direct reply', 'direct edit';
  ASSERT jsonb_array_length(public.dm_thread(a))=2, 'confirmed direct history';
  ASSERT public.dm_message_delete(a,dm_reply)->>'deleted_at' IS NOT NULL, 'direct delete';
  ASSERT public.block_command('block',a,event_id)->>'status'='blocked', 'block';
  BEGIN
    PERFORM public.dm_thread(a);
    RAISE EXCEPTION 'blocker still reads DM';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  BEGIN
    PERFORM public.dm_thread(b);
    RAISE EXCEPTION 'blocked peer still reads DM';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.dm_send(b,'Forbidden after block');
    RAISE EXCEPTION 'blocked peer still sends DM';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  ASSERT public.block_command('unblock',a,NULL)->>'status'='none', 'unblock';
  BEGIN
    PERFORM public.dm_thread(a);
    RAISE EXCEPTION 'unblock silently restored friendship';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT public.friend_command('send',a,event_id)->>'status'='outgoing', 'request after unblock';
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  ASSERT public.friend_command('accept',b,NULL)->>'status'='friends', 'fresh consent';
  RAISE NOTICE 'PASS: friendship, DM, reactions, editing, deletion, block and re-consent';

  ASSERT public.group_chat_set_admin107(event_id,b,true)->>'role'='Admin', 'delegation';
  PERFORM set_config('request.jwt.claim.sub',c::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
  ASSERT (public.join_activity(event_id)->>'joined')::boolean IS TRUE, 'third actor joins';
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  ASSERT public.chat_pin_message(event_id,group_msg)->>'message_id'=group_msg::text, 'admin pin';
  BEGIN
    PERFORM public.group_chat_set_admin107(event_id,c,true);
    RAISE EXCEPTION 'delegated admin promoted member';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT (public.group_chat_remove_member107(event_id,c)->>'removed')::boolean IS TRUE, 'admin removes regular member';
  PERFORM set_config('request.jwt.claim.sub',c::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
  BEGIN
    PERFORM public.join_activity(event_id);
    RAISE EXCEPTION 'removed member rejoined';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT NOT EXISTS (SELECT 1 FROM public.messages WHERE id=group_msg), 'removed member history hidden';
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  ASSERT (public.group_chat_allow_rejoin107(event_id,c)->>'allow_rejoin')::boolean IS TRUE, 'organizer restores';
  PERFORM set_config('request.jwt.claim.sub',c::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
  ASSERT (public.join_activity(event_id)->>'joined')::boolean IS TRUE, 'restored member rejoins';
  RAISE NOTICE 'PASS: delegated admin, pin, removal, denied rejoin and organizer restore';

  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  ASSERT public.set_activity_state(event_id,'CANCELLED')->>'status'='CANCELLED', 'cancel';
  BEGIN
    PERFORM public.chat_access(event_id);
    RAISE EXCEPTION 'cancelled group still accessible';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.send_message(event_id,'Forbidden after cancellation');
    RAISE EXCEPTION 'cancelled group still writable';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ASSERT NOT EXISTS (SELECT 1 FROM public.messages WHERE id=group_msg), 'cancelled history hidden';
  path := event_id::text||'/'||a::text||'/'||gen_random_uuid()::text||'.jpg';
  ASSERT private.chat_media_upload_allowed(path,'image/jpeg') IS FALSE, 'cancelled upload denied';
  RAISE NOTICE 'PASS: cancellation immediately revokes history, send and media';
END
$test$;
RESET ROLE;
ROLLBACK;
\echo PASS: restored messenger SQL acceptance (all fixture writes rolled back)
