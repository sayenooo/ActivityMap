-- The Storage RLS policy evaluates these private-schema helpers as the
-- authenticated caller. EXECUTE is required, but private is not exposed as RPC.
begin;
grant usage on schema private to authenticated;
grant execute on function private.chat_media_upload_allowed(text,text) to authenticated;
grant execute on function private.chat_media_can_read(text) to authenticated;
commit;
