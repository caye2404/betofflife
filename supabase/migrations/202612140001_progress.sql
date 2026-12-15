-- Dedicated, empty BetOffLife project only. Never grant the browser admin rights.
begin;
create schema bl_private;
revoke all on schema bl_private from public, anon, authenticated;
grant usage on schema bl_private to authenticated;

-- A signed token alone may outlive a revoked session.
create function bl_private.current_owner() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u join auth.sessions s on s.user_id = u.id
  where u.id = auth.uid() and u.email_confirmed_at is not null
    and u.deleted_at is null and not u.is_anonymous
    and s.id::text = auth.jwt()->>'session_id'
    and (s.not_after is null or s.not_after > now())
    and (u.banned_until is null or u.banned_until <= now())
$$;
revoke all on function bl_private.current_owner() from public, anon;
grant execute on function bl_private.current_owner() to authenticated;

create table public.bl_consent (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 granted_at timestamptz not null default now()
);
create table public.bl_steps (
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 step smallint not null check (step between 1 and 90),
 primary key(owner, step)
);
alter table public.bl_steps enable row level security;
alter table public.bl_consent enable row level security;
revoke all on public.bl_consent, public.bl_steps from anon, authenticated, public;
grant select, delete on public.bl_consent, public.bl_steps to authenticated;
grant insert(owner) on public.bl_consent to authenticated;
grant insert(owner,step) on public.bl_steps to authenticated;
create policy own_consent on public.bl_consent for all to authenticated
 using (owner=(select bl_private.current_owner()))
 with check (owner=(select bl_private.current_owner()));
create policy read_own on public.bl_steps for select to authenticated
 using (owner=(select bl_private.current_owner()));
create policy erase_own on public.bl_steps for delete to authenticated
 using (owner=(select bl_private.current_owner()));
create policy add_with_consent on public.bl_steps for insert to authenticated
 with check (owner=(select bl_private.current_owner())
   and exists(select 1 from public.bl_consent where owner=(select auth.uid())));
commit;
