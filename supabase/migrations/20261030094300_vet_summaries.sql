-- Vet summaries and their share links.
--
-- vet_summaries holds the written part of a pet's summary: drafted by AI
-- from the pet's records and edited by the owner. One per pet; writing it
-- again replaces it.
--
-- summary_links lets an owner hand a summary to a vet without an account.
-- Each link freezes the whole summary as it was when it was made, so a
-- link already sent never changes. It expires (7 days unless the owner
-- picks otherwise, 30 at most) and can be revoked. The link carries a
-- random token; only its SHA-256 is stored, so the table alone can't open
-- a summary. Only the server writes links, with the secret key, after
-- building the snapshot from the owner's own rows: a link can't carry
-- made-up checks or results.

-- Vet summaries -------------------------------------------------------------

create table public.vet_summaries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  pet_id uuid not null unique,
  -- overview, timeline and questions for the vet; the app validates it
  -- with vetSummaryOutputSchema.
  written jsonb not null check (jsonb_typeof(written) = 'object'),
  -- Which model and prompt drafted it; null when the owner wrote it all.
  model text check (char_length(model) between 1 and 100),
  prompt_version text check (char_length(prompt_version) between 1 and 40),
  -- Set when the owner changes the draft, so readers know it was checked.
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade
);

create index vet_summaries_owner_id_pet_id_idx
  on public.vet_summaries (owner_id, pet_id);

create trigger vet_summaries_set_updated_at
  before update on public.vet_summaries
  for each row execute function public.set_updated_at();

alter table public.vet_summaries enable row level security;

create policy "Owners read their own vet summaries"
  on public.vet_summaries for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners add their own vet summaries"
  on public.vet_summaries for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their own vet summaries"
  on public.vet_summaries for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their own vet summaries"
  on public.vet_summaries for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on table public.vet_summaries from anon;

-- Summary links -------------------------------------------------------------

create table public.summary_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  pet_id uuid not null,
  -- SHA-256 (hex) of the token in the link.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  -- The whole summary as the vet sees it; the app validates it with
  -- vetSummarySchema.
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > created_at),
  check (expires_at <= created_at + interval '30 days'),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade
);

create index summary_links_owner_id_pet_id_idx
  on public.summary_links (owner_id, pet_id);

alter table public.summary_links enable row level security;

create policy "Owners read their own summary links"
  on public.summary_links for select to authenticated
  using ((select auth.uid()) = owner_id);

-- Revoking is the only change an owner can make to a link.
create policy "Owners revoke their own summary links"
  on public.summary_links for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their own summary links"
  on public.summary_links for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on table public.summary_links from anon, authenticated;
grant select, delete on table public.summary_links to authenticated;
grant update (revoked_at) on table public.summary_links to authenticated;
