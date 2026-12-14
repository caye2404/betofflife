-- Apply after 202612140001_progress.sql on a dedicated test project.
begin;
-- Allow the gateway to distinguish an expired/revoked session from an
-- authenticated account with no progress. No arguments and no privileged role.
create function public.bl_session_owner() returns uuid
language sql stable security invoker set search_path = ''
as $$ select bl_private.current_owner() $$;

-- A single PostgREST transaction. An error in either delete rolls back both.
create function public.bl_erase_progress() returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  caller uuid := bl_private.current_owner();
begin
  if caller is null then raise insufficient_privilege; end if;
  delete from public.bl_consent where owner=caller;
  delete from public.bl_steps where owner=caller;
  return true;
end;
$$;
revoke all on function public.bl_session_owner(),public.bl_erase_progress() from public, anon;
grant execute on function public.bl_session_owner(),public.bl_erase_progress() to authenticated;
commit;
