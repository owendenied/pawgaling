-- Web push subscriptions: one row per browser that turned on reminder
-- notifications. Email stays the dependable channel; push is the extra.
--
-- The endpoint is the push service URL for one browser on one device,
-- unique across owners: when someone else turns push on in the same
-- browser, the server moves the row to them, so a device never gets
-- another account's reminders. Owners read and delete their own rows;
-- the server writes them (and reads them to send) with the secret key.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  endpoint text not null unique
    check (starts_with(endpoint, 'https://') and char_length(endpoint) <= 1000),
  -- The browser's keys for encrypting each message (base64url).
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  created_at timestamptz not null default now()
);

create index push_subscriptions_owner_id_idx
  on public.push_subscriptions (owner_id);

alter table public.push_subscriptions enable row level security;

create policy "Owners read their own push subscriptions"
  on public.push_subscriptions for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners delete their own push subscriptions"
  on public.push_subscriptions for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on table public.push_subscriptions from anon, authenticated;
grant select, delete on table public.push_subscriptions to authenticated;
