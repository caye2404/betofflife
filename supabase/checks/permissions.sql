-- Read only. Run after both migrations. Expect a single true value.
-- Does not read auth users, journal entries, consent or progress.
with tables as (
  select c.oid, c.relrowsecurity
  from pg_class c
  where c.oid in ('public.bl_consent'::regclass, 'public.bl_steps'::regclass)
), routines as (
  select p.oid, p.prosecdef from pg_proc p
  where p.oid in ('public.bl_session_owner()'::regprocedure,
                  'public.bl_erase_progress()'::regprocedure)
)
select
  (select count(*)=2 and bool_and(
    relrowsecurity
    and not has_table_privilege('anon', oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    and not has_any_column_privilege('anon', oid, 'SELECT,INSERT,UPDATE,REFERENCES')
    and has_table_privilege('authenticated', oid, 'SELECT')
    and has_table_privilege('authenticated', oid, 'DELETE')
    and not has_table_privilege('authenticated', oid, 'UPDATE,TRUNCATE,TRIGGER')
    and not has_any_column_privilege('authenticated', oid, 'UPDATE')
  ) from tables)
  and (select count(*)=2 and bool_and(
    not prosecdef and has_function_privilege('authenticated',oid,'EXECUTE')
    and not has_function_privilege('anon',oid,'EXECUTE')
  ) from routines)
  and not has_schema_privilege('anon','bl_private','USAGE')
  and not has_function_privilege('anon','bl_private.current_owner()','EXECUTE')
  and not has_column_privilege('authenticated','public.bl_consent','granted_at','INSERT')
  and (select count(*)=2 and bool_and(not rolbypassrls and not rolsuper)
       from pg_roles where rolname in ('anon','authenticated'))
  as expected_permissions;
