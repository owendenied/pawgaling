-- Symptom checks and their media.
--
-- An owner saves a check (pet, tapped region, description, answers) and
-- its clip, photo and voice note, then the server analyzes it. The result
-- columns are written only by the server's finalize step, with the secret
-- key: owners can insert and delete their own checks but never update
-- one, so a result can't be forged or edited from the browser.

-- Enums mirror the Zod enums in src/lib/types.
create type public.body_region as enum (
  'head',
  'eyes',
  'ears',
  'mouth',
  'chest',
  'belly',
  'back',
  'front_left_leg',
  'front_right_leg',
  'back_left_leg',
  'back_right_leg',
  'tail'
);
create type public.urgency as enum ('go_now', 'see_vet_soon', 'monitor');
create type public.check_status as enum ('analyzing', 'done', 'failed');
create type public.media_kind as enum ('video', 'photo', 'voice_note');

-- Symptom checks -------------------------------------------------------------

create table public.symptom_checks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  pet_id uuid not null,
  -- Typed by the owner; may be empty when they sent a voice note.
  description text not null default ''
    check (char_length(description) <= 2000),
  -- Where the owner tapped on the avatar; null if they skipped it.
  body_region public.body_region,
  -- A person was bitten: the result also points to an Animal Bite
  -- Treatment Center.
  person_bitten boolean not null,
  -- Yes/no answers to the urgent-sign questions, by rule code.
  answers jsonb not null default '{}'::jsonb
    check (jsonb_typeof(answers) = 'object'),
  status public.check_status not null default 'analyzing',
  -- Set together by the finalize step, never by owners.
  urgency public.urgency,
  result jsonb,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade,
  check ((status = 'done') = (result is not null)),
  check ((result is null) = (urgency is null)),
  check ((result is null) = (finalized_at is null))
);

create index symptom_checks_owner_id_pet_id_created_at_idx
  on public.symptom_checks (owner_id, pet_id, created_at desc);

create trigger symptom_checks_set_updated_at
  before update on public.symptom_checks
  for each row execute function public.set_updated_at();

alter table public.symptom_checks enable row level security;

create policy "Owners read their own checks"
  on public.symptom_checks for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners add checks for themselves"
  on public.symptom_checks for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners delete their own checks"
  on public.symptom_checks for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Owners choose only what they describe; status and result keep their
-- defaults until the server finalizes the check.
revoke all on table public.symptom_checks from anon, authenticated;
grant select, delete on table public.symptom_checks to authenticated;
grant insert (pet_id, description, body_region, person_bitten, answers)
  on table public.symptom_checks to authenticated;

-- Check media ----------------------------------------------------------------

create table public.check_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  check_id uuid not null,
  kind public.media_kind not null,
  -- A path in the private pet-media bucket, in the owner's checks folder.
  path text not null
    check (starts_with(path, owner_id::text || '/checks/')),
  -- Null when the browser couldn't tell (e.g. some voice notes).
  duration_seconds numeric(5, 2)
    check (duration_seconds > 0 and duration_seconds <= 120),
  created_at timestamptz not null default now(),
  -- One clip or photo and one voice note per check.
  unique (check_id, kind),
  foreign key (owner_id, check_id)
    references public.symptom_checks (owner_id, id) on delete cascade
);

create index check_media_owner_id_check_id_idx
  on public.check_media (owner_id, check_id);

alter table public.check_media enable row level security;

create policy "Owners read their own check media"
  on public.check_media for select to authenticated
  using (owner_id = (select auth.uid()));

-- Media can only be added while the check is still being analyzed, so a
-- finished result never changes what it was based on.
create policy "Owners add media to their own unfinished checks"
  on public.check_media for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1
      from public.symptom_checks c
      where c.id = check_id
        and c.status = 'analyzing'
    )
  );

create policy "Owners delete their own check media"
  on public.check_media for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on table public.check_media from anon, authenticated;
grant select, delete on table public.check_media to authenticated;
grant insert (check_id, kind, path, duration_seconds)
  on table public.check_media to authenticated;
