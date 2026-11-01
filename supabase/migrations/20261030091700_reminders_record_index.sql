-- Covers the reminders → health_records foreign key.
--
-- The Performance Advisor flagged reminders_owner_id_health_record_id_fkey
-- as unindexed: without an index on (owner_id, health_record_id), deleting
-- a record makes Postgres scan reminders to find the ones to delete with
-- it. The unique index on (health_record_id, due_at) doesn't help, because
-- it doesn't start with owner_id.
create index reminders_owner_id_health_record_id_idx
  on public.reminders (owner_id, health_record_id);
