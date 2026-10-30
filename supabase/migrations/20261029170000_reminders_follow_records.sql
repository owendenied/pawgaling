-- Reminders that follow health records.
--
-- A vaccine, deworming or vet visit with a next due date gets two
-- reminders: 7 days before and on the day, both at 9:00 AM Manila time.
-- Each points at the record it came from, so editing the record moves its
-- reminders and deleting it deletes them. Reminders made for other reasons
-- (recovery check-ins, medicine) leave the link empty.

-- The target of the composite foreign key below, like pets (owner_id, id).
alter table public.health_records
  add constraint health_records_owner_id_id_key unique (owner_id, id);

-- With owner_id in the key, a reminder can only point at its own owner's
-- record. A null health_record_id skips the check (MATCH SIMPLE).
alter table public.reminders
  add column health_record_id uuid,
  add constraint reminders_owner_id_health_record_id_fkey
    foreign key (owner_id, health_record_id)
    references public.health_records (owner_id, id) on delete cascade;

-- One reminder per record per moment, so two saves at once can't double
-- a reminder. Nulls are distinct, so other reminders aren't limited.
create unique index reminders_health_record_id_due_at_key
  on public.reminders (health_record_id, due_at);

-- The daily scheduling job looks for unsent reminders due soon.
create index reminders_unsent_due_at_idx
  on public.reminders (due_at)
  where sent_at is null;
