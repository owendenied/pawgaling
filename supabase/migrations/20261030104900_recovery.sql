-- Recovery: plans started from a symptom check's result, their scheduled
-- check-ins (with a new clip or photo), the medicines the owner copies
-- from the vet's prescription, and the doses they mark as given.
--
-- Owners write what they decide or enter: a plan's title and status,
-- their check-in answers, medicines and dose logs. The urgency of a plan
-- and the result of a check-in are written only by the server: a plan's
-- urgency follows its check-ins and can be raised by a red flag or a
-- worse result, so owners can't lower it. Pawgaling never suggests a
-- medicine or dose; medicines are stored exactly as the owner typed them.

create type public.recovery_status as enum ('active', 'recovered', 'stopped');

-- Recovery plans ------------------------------------------------------------

create table public.recovery_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  pet_id uuid not null,
  -- The check whose result started the plan; kept if the check is deleted.
  source_check_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  body_region public.body_region,
  status public.recovery_status not null default 'active',
  -- The latest urgency, written by the server: from the result that
  -- started the plan, then from each check-in.
  urgency public.urgency not null,
  -- "See a vet if…" signs, from the result; check-ins ask about them.
  watch_for text[] not null
    check (cardinality(watch_for) between 1 and 8),
  started_on date not null
    default (now() at time zone 'Asia/Manila')::date,
  ended_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade,
  foreign key (owner_id, source_check_id)
    references public.symptom_checks (owner_id, id)
    on delete set null (source_check_id),
  check ((status = 'active') = (ended_on is null)),
  check (ended_on is null or ended_on >= started_on)
);

-- One active plan per pet; finished plans stay for the journal.
create unique index recovery_plans_one_active_per_pet
  on public.recovery_plans (pet_id)
  where status = 'active';

create index recovery_plans_owner_id_pet_id_idx
  on public.recovery_plans (owner_id, pet_id);

create index recovery_plans_owner_id_source_check_id_idx
  on public.recovery_plans (owner_id, source_check_id);

create trigger recovery_plans_set_updated_at
  before update on public.recovery_plans
  for each row execute function public.set_updated_at();

alter table public.recovery_plans enable row level security;

create policy "Owners read their own plans"
  on public.recovery_plans for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners start plans for themselves"
  on public.recovery_plans for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners rename, finish or stop their own plans"
  on public.recovery_plans for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners delete their own plans"
  on public.recovery_plans for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on table public.recovery_plans from anon, authenticated;
grant select, delete on table public.recovery_plans to authenticated;
grant insert (
  pet_id, source_check_id, title, body_region, urgency, watch_for
) on table public.recovery_plans to authenticated;
grant update (title, status, ended_on)
  on table public.recovery_plans to authenticated;

-- Check-ins -----------------------------------------------------------------

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  plan_id uuid not null,
  due_at timestamptz not null,
  -- Set together when the owner answers.
  completed_at timestamptz,
  answers jsonb check (jsonb_typeof(answers) = 'object'),
  notes text check (char_length(notes) <= 1000),
  -- Set together by the finalize step, never by owners.
  urgency public.urgency,
  result jsonb,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, plan_id)
    references public.recovery_plans (owner_id, id) on delete cascade,
  check ((completed_at is null) = (answers is null)),
  check ((result is null) = (urgency is null)),
  check ((result is null) = (finalized_at is null)),
  check (result is null or completed_at is not null)
);

create index check_ins_owner_id_plan_id_due_at_idx
  on public.check_ins (owner_id, plan_id, due_at);

create trigger check_ins_set_updated_at
  before update on public.check_ins
  for each row execute function public.set_updated_at();

alter table public.check_ins enable row level security;

create policy "Owners read their own check-ins"
  on public.check_ins for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners schedule check-ins for themselves"
  on public.check_ins for insert to authenticated
  with check (owner_id = (select auth.uid()));

-- An answered check-in can't be answered again, so a result never
-- changes what it was based on.
create policy "Owners answer their own open check-ins"
  on public.check_ins for update to authenticated
  using (owner_id = (select auth.uid()) and completed_at is null)
  with check (owner_id = (select auth.uid()));

-- Unanswered check-ins go when a plan ends early; answered ones stay.
create policy "Owners remove their own open check-ins"
  on public.check_ins for delete to authenticated
  using (owner_id = (select auth.uid()) and completed_at is null);

revoke all on table public.check_ins from anon, authenticated;
grant select, delete on table public.check_ins to authenticated;
grant insert (plan_id, due_at) on table public.check_ins to authenticated;
grant update (completed_at, answers, notes)
  on table public.check_ins to authenticated;

-- Check-in media ------------------------------------------------------------

create table public.check_in_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  check_in_id uuid not null,
  kind public.media_kind not null,
  -- In the owner's checks folder, like a symptom check's files.
  path text not null
    check (starts_with(path, owner_id::text || '/checks/')),
  duration_seconds numeric(5, 2)
    check (duration_seconds > 0 and duration_seconds <= 120),
  created_at timestamptz not null default now(),
  unique (check_in_id, kind),
  foreign key (owner_id, check_in_id)
    references public.check_ins (owner_id, id) on delete cascade
);

create index check_in_media_owner_id_check_in_id_idx
  on public.check_in_media (owner_id, check_in_id);

alter table public.check_in_media enable row level security;

create policy "Owners read their own check-in media"
  on public.check_in_media for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners add media to their own open check-ins"
  on public.check_in_media for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1
      from public.check_ins c
      where c.id = check_in_id
        and c.completed_at is null
    )
  );

create policy "Owners delete their own check-in media"
  on public.check_in_media for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on table public.check_in_media from anon, authenticated;
grant select, delete on table public.check_in_media to authenticated;
grant insert (check_in_id, kind, path, duration_seconds)
  on table public.check_in_media to authenticated;

-- Medicines -----------------------------------------------------------------

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  plan_id uuid not null,
  -- Exactly as written on the vet's prescription.
  name text not null check (char_length(btrim(name)) between 1 and 80),
  instructions text not null
    check (char_length(btrim(instructions)) between 1 and 300),
  -- Local times (Asia/Manila) to remind the owner, e.g. {08:00,20:00}.
  dose_times text[] not null
    check (
      cardinality(dose_times) between 1 and 6
      and array_to_string(dose_times, ',')
        ~ '^([01][0-9]|2[0-3]):[0-5][0-9](,([01][0-9]|2[0-3]):[0-5][0-9])*$'
    ),
  start_on date not null,
  end_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, plan_id)
    references public.recovery_plans (owner_id, id) on delete cascade,
  check (end_on is null or end_on >= start_on)
);

create index medications_owner_id_plan_id_idx
  on public.medications (owner_id, plan_id);

create trigger medications_set_updated_at
  before update on public.medications
  for each row execute function public.set_updated_at();

alter table public.medications enable row level security;

create policy "Owners read their own medicines"
  on public.medications for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners add their own medicines"
  on public.medications for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners update their own medicines"
  on public.medications for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners delete their own medicines"
  on public.medications for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on table public.medications from anon;

-- Dose logs -----------------------------------------------------------------

create table public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  medication_id uuid not null,
  -- The dose time this log is for, e.g. today at 08:00 Manila time.
  scheduled_for timestamptz not null,
  given_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  -- A dose is given once; marking it twice keeps one log.
  unique (medication_id, scheduled_for),
  foreign key (owner_id, medication_id)
    references public.medications (owner_id, id) on delete cascade
);

create index dose_logs_owner_id_medication_id_idx
  on public.dose_logs (owner_id, medication_id);

alter table public.dose_logs enable row level security;

create policy "Owners read their own dose logs"
  on public.dose_logs for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners log their own doses"
  on public.dose_logs for insert to authenticated
  with check (owner_id = (select auth.uid()));

-- Undoing a dose marked by mistake.
create policy "Owners delete their own dose logs"
  on public.dose_logs for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on table public.dose_logs from anon, authenticated;
grant select, delete on table public.dose_logs to authenticated;
grant insert (medication_id, scheduled_for, given_at)
  on table public.dose_logs to authenticated;

-- Reminders for check-ins and doses ----------------------------------------

-- Like health_record_id: a check-in's reminder and a medicine's dose
-- reminders point at what they're for and go with it. A reminder is for
-- at most one thing.
alter table public.reminders
  add column check_in_id uuid,
  add column medication_id uuid,
  add constraint reminders_owner_id_check_in_id_fkey
    foreign key (owner_id, check_in_id)
    references public.check_ins (owner_id, id) on delete cascade,
  add constraint reminders_owner_id_medication_id_fkey
    foreign key (owner_id, medication_id)
    references public.medications (owner_id, id) on delete cascade,
  add constraint reminders_one_source
    check (num_nonnulls(health_record_id, check_in_id, medication_id) <= 1);

-- One reminder per check-in, and one per dose time of a medicine. With
-- owner_id first, the same indexes serve the foreign keys.
create unique index reminders_owner_id_check_in_id_key
  on public.reminders (owner_id, check_in_id);
create unique index reminders_owner_id_medication_id_due_at_key
  on public.reminders (owner_id, medication_id, due_at);
