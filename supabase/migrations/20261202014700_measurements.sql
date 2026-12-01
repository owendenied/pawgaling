-- Measurements: what an owner records about a pet between checks.
--
-- - The daily check: two taps on Home, energy and appetite, each stored
--   as a level (2 normal, 1 lower or less, 0 very low or not eating).
--   One answer per kind per pet per Manila day; answering again replaces
--   it.
-- - Breaths a minute, counted by tapping for 30 seconds, with whether the
--   pet was asleep, resting or awake.
--
-- Owners write their own rows. A measurement is never turned into a
-- diagnosis: a value is only compared with measurement_rules, which are
-- data with a published source (docs/safety.md), written by the team
-- and marked vet_reviewed = false. A rule can only raise the urgency to
-- see_vet_soon; anything that needs a vet now is a red-flag rule.

create type public.measurement_kind as enum (
  'energy_level',
  'appetite_level',
  'breaths_per_min'
);

create type public.measurement_method as enum ('daily_check', 'tap');

create type public.breath_context as enum ('asleep', 'resting', 'awake');

-- Measurements --------------------------------------------------------------

create table public.pet_measurements (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  pet_id uuid not null,
  kind public.measurement_kind not null,
  value numeric(5, 1) not null,
  method public.measurement_method not null,
  -- Breath counts only: what the pet was doing.
  context public.breath_context,
  measured_at timestamptz not null default now(),
  -- The Manila day it counts for, set by the server, so "today" is the
  -- owner's day and can't be backdated.
  measured_on date not null
    default (now() at time zone 'Asia/Manila')::date,
  created_at timestamptz not null default now(),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade,
  check ((kind = 'breaths_per_min') = (context is not null)),
  check (
    kind <> 'breaths_per_min'
    or (method = 'tap' and value between 4 and 150)
  ),
  check (
    kind = 'breaths_per_min'
    or (method = 'daily_check' and value in (0, 1, 2))
  )
);

-- One daily-check answer per kind, pet and day: a second answer updates it.
create unique index pet_measurements_one_daily_answer
  on public.pet_measurements (pet_id, kind, measured_on)
  where method = 'daily_check';

create index pet_measurements_owner_id_pet_id_measured_at_idx
  on public.pet_measurements (owner_id, pet_id, measured_at desc);

alter table public.pet_measurements enable row level security;

create policy "Owners read their own measurements"
  on public.pet_measurements for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners record measurements for their own pets"
  on public.pet_measurements for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners correct their own measurements"
  on public.pet_measurements for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners delete their own measurements"
  on public.pet_measurements for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on table public.pet_measurements from anon, authenticated;
grant select, delete on table public.pet_measurements to authenticated;
grant insert (pet_id, kind, value, method, context)
  on table public.pet_measurements to authenticated;
grant update (value) on table public.pet_measurements to authenticated;

-- Measurement rules ---------------------------------------------------------

create table public.measurement_rules (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  kind public.measurement_kind not null,
  -- Null when the rule is for both dogs and cats.
  species public.species,
  -- Younger pets are left out: their normal values differ.
  min_age_months smallint not null default 12 check (min_age_months >= 0),
  -- Breath counts only: the one context the rule's source measured.
  context public.breath_context,
  -- A value above this raises the urgency.
  above numeric(5, 1) not null,
  urgency public.urgency not null default 'see_vet_soon'
    check (urgency = 'see_vet_soon'),
  -- What the owner sees with the urgency, in plain words, no diagnosis.
  message text not null check (char_length(message) between 1 and 200),
  -- The published reference the threshold comes from.
  source text not null check (char_length(source) between 1 and 400),
  vet_reviewed boolean not null default false,
  reviewed_by text check (char_length(reviewed_by) between 1 and 120),
  reviewed_on date,
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'breaths_per_min') = (context is not null)),
  check (vet_reviewed = (reviewed_by is not null and reviewed_on is not null))
);

create trigger measurement_rules_set_updated_at
  before update on public.measurement_rules
  for each row execute function public.set_updated_at();

alter table public.measurement_rules enable row level security;

-- Everyone using the app compares with the same rules, the demo included.
create policy "Anyone reads the active measurement rules"
  on public.measurement_rules for select to anon, authenticated
  using (active);

revoke all on table public.measurement_rules from anon, authenticated;
grant select on table public.measurement_rules to anon, authenticated;

-- Starter rules, written by the team from the sources named, not yet
-- reviewed by a vet. Healthy adult dogs and cats rarely breathe more than
-- 30 times a minute while asleep (see docs/safety.md).
insert into public.measurement_rules
  (code, kind, species, min_age_months, context, above, message, source,
   sort_order)
values
  (
    'sleeping_breaths_dog',
    'breaths_per_min',
    'dog',
    12,
    'asleep',
    30,
    'That''s faster breathing while asleep than healthy adult dogs usually have.',
    'Ohad DG, Rishniw M, Ljungvall I, Porciello F, Häggström J. Sleeping and resting respiratory rates in dogs with subclinical heart disease. J Am Vet Med Assoc. 2013;243(6):839-843.',
    10
  ),
  (
    'sleeping_breaths_cat',
    'breaths_per_min',
    'cat',
    12,
    'asleep',
    30,
    'That''s faster breathing while asleep than healthy adult cats usually have.',
    'Ljungvall I, Rishniw M, Porciello F, Ferasin L, Ohad DG. Sleeping and resting respiratory rates in healthy adult cats and cats with subclinical heart disease. J Feline Med Surg. 2014;16(4):281-290.',
    20
  );
