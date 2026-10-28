-- Schema v1: consents, pets, health records and reminders.
--
-- Every row belongs to one owner (auth.users). Row-level security lets
-- owners read and write only their own rows, and the anon role gets no
-- access at all. Child tables carry owner_id too, with a composite
-- foreign key to pets (owner_id, id), so a row can only point at a pet
-- its owner owns.
--
-- Symptom checks, recovery plans, check-ins and medications get their
-- tables together with the features that write them.

-- Enums mirror the Zod enums in src/lib/types.
create type public.species as enum ('dog', 'cat');
create type public.pet_sex as enum ('male', 'female', 'unknown');
create type public.record_kind as enum ('vaccine', 'deworming', 'vet_visit');
create type public.record_source as enum ('manual', 'scan');
create type public.reminder_kind as enum (
  'vaccine',
  'deworming',
  'wellness_visit',
  'check_in',
  'medication'
);
create type public.reminder_channel as enum ('email', 'push');

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Consents -----------------------------------------------------------------

-- One row each time an owner agrees to a version of the consent screen.
-- Rows are never edited or deleted by owners, so the history stays a true
-- record; they go when the account is deleted.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  -- The consent wording's version, e.g. "2026-10-04".
  version text not null check (char_length(version) between 1 and 40),
  accepted_at timestamptz not null default now()
);

create index consents_owner_id_idx on public.consents (owner_id);

alter table public.consents enable row level security;

create policy "Owners read their own consents"
  on public.consents for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners record their own consent"
  on public.consents for insert to authenticated
  with check ((select auth.uid()) = owner_id);

-- Owners may only choose the version; owner_id and accepted_at always come
-- from the defaults, so a consent can't be back-dated.
revoke all on table public.consents from anon, authenticated;
grant select on table public.consents to authenticated;
grant insert (version) on table public.consents to authenticated;

-- Pets ---------------------------------------------------------------------

create table public.pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  species public.species not null,
  -- As the owner names it, e.g. "Aspin" or "Shih Tzu".
  breed text not null check (char_length(btrim(breed)) between 1 and 60),
  -- Aspins, Puspins and other mixes: no breed-specific risks are assumed.
  is_mixed_breed boolean not null,
  -- An estimate is fine; triage only needs the pet's rough age.
  birth_date date not null,
  sex public.pet_sex not null default 'unknown',
  weight_kg numeric(5, 2) check (weight_kg > 0 and weight_kg <= 150),
  -- A path in the private pet-media bucket, inside the owner's folder.
  photo_path text check (starts_with(photo_path, owner_id::text || '/')),
  -- The avatar traits (src/lib/types/pet.ts). A JSON object, because the
  -- trait set is expected to grow; the app validates it with Zod.
  traits jsonb not null check (
    jsonb_typeof(traits) = 'object'
    and traits ?& array['coatPrimary', 'coatSecondary', 'pattern', 'ears', 'tail', 'build']
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The target of the child tables' composite foreign keys. Its index also
  -- serves owner_id lookups and the foreign key to auth.users.
  unique (owner_id, id)
);

create trigger pets_set_updated_at
  before update on public.pets
  for each row execute function public.set_updated_at();

alter table public.pets enable row level security;

create policy "Owners read their own pets"
  on public.pets for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners add their own pets"
  on public.pets for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their own pets"
  on public.pets for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their own pets"
  on public.pets for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on table public.pets from anon;

-- Health records -----------------------------------------------------------

-- One line from a vaccine or deworming card, or a vet visit.
create table public.health_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  pet_id uuid not null,
  kind public.record_kind not null,
  -- e.g. "Anti-rabies" or "5-in-1 (DHPPiL)".
  name text not null check (char_length(btrim(name)) between 1 and 80),
  given_on date not null,
  next_due_on date check (next_due_on >= given_on),
  -- "scan" when read from a card photo and confirmed by the owner.
  source public.record_source not null default 'manual',
  source_image_path text
    check (starts_with(source_image_path, owner_id::text || '/')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade
);

create index health_records_owner_id_pet_id_idx
  on public.health_records (owner_id, pet_id);

create trigger health_records_set_updated_at
  before update on public.health_records
  for each row execute function public.set_updated_at();

alter table public.health_records enable row level security;

create policy "Owners read their own health records"
  on public.health_records for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners add their own health records"
  on public.health_records for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their own health records"
  on public.health_records for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their own health records"
  on public.health_records for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on table public.health_records from anon;

-- Reminders ----------------------------------------------------------------

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  pet_id uuid not null,
  kind public.reminder_kind not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  due_at timestamptz not null,
  -- Email is the default channel and must always be on; push is an extra.
  channels public.reminder_channel[] not null default '{email}'
    check ('email' = any (channels)),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade
);

create index reminders_owner_id_pet_id_idx
  on public.reminders (owner_id, pet_id);

create trigger reminders_set_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;

create policy "Owners read their own reminders"
  on public.reminders for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners add their own reminders"
  on public.reminders for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their own reminders"
  on public.reminders for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their own reminders"
  on public.reminders for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on table public.reminders from anon;
