-- Read-only structure check. No device data, tokens or counts of users.
-- An empty database must be provisioned separately after approval.
SELECT
  (SELECT count(*) FROM pragma_table_info('subscriptions')
    WHERE (name='id' AND pk=1 AND type='TEXT')
       OR (name IN ('data','endpoint','last_slot') AND type='TEXT' AND "notnull"=1)
       OR (name='expires' AND type='INTEGER' AND "notnull"=1))=5
  AND (SELECT count(*) FROM pragma_table_info('push_limits')
    WHERE (name='bucket' AND pk=1 AND type='TEXT')
       OR (name IN ('until_ms','attempts') AND type='INTEGER' AND "notnull"=1))=3
  AND EXISTS (SELECT 1 FROM pragma_index_list('subscriptions') AS indexes
    WHERE indexes."unique"=1 AND indexes.partial=0
      AND (SELECT group_concat(name) FROM pragma_index_info(indexes.name))='endpoint')
  AND (SELECT count(*) FROM sqlite_schema WHERE type='index'
       AND name IN ('subscriptions_expiry','push_limits_expiry'))=2
  AND NOT EXISTS (SELECT 1 FROM sqlite_schema
    WHERE type IN ('table','view','trigger')
      AND name NOT IN ('subscriptions','push_limits','_cf_KV','_cf_METADATA','d1_migrations')
      AND name NOT GLOB 'sqlite_*')
  AND (SELECT count(*) FROM pragma_table_info('subscriptions'))=5
  AND (SELECT count(*) FROM pragma_table_info('push_limits'))=3
  AND EXISTS (SELECT 1 FROM pragma_index_info('subscriptions_expiry')
    WHERE seqno=0 AND name='expires')
  AND EXISTS (SELECT 1 FROM pragma_index_info('push_limits_expiry')
    WHERE seqno=0 AND name='until_ms')
  AS compatible;
