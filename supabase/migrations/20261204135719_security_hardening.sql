-- Security hardening: column-level write restrictions on vet_summaries and
-- reminders, permanent revocation on summary_links, safe storage path checks,
-- and JSONB size caps to prevent direct PostgREST tampering or storage abuse.

-- Vet summaries -------------------------------------------------------------
-- Owners write and edit their own text (`written` and `edited_at`), while
-- AI attribution (`model` and `prompt_version`) is written only by the server
-- with the secret key so a shared link cannot falsely claim AI authorship.
revoke all on table public.vet_summaries from anon, authenticated;
grant select, delete on table public.vet_summaries to authenticated;
grant insert (pet_id, written, edited_at)
  on table public.vet_summaries to authenticated;
grant update (written, edited_at)
  on table public.vet_summaries to authenticated;

alter table public.vet_summaries
  add constraint vet_summaries_written_size
    check (octet_length(written::text) <= 32768);

-- Reminders -----------------------------------------------------------------
-- Owners schedule, update and cancel their own unsent reminders, but only
-- the server marks `sent_at`, so a sent reminder cannot be replayed.
revoke all on table public.reminders from anon, authenticated;
grant select, delete on table public.reminders to authenticated;
grant insert (
  pet_id,
  health_record_id,
  check_in_id,
  medication_id,
  kind,
  title,
  due_at,
  channels
) on table public.reminders to authenticated;
grant update (kind, title, channels)
  on table public.reminders to authenticated;

drop policy "Owners update their own reminders" on public.reminders;
create policy "Owners update their own reminders"
  on public.reminders for update to authenticated
  using ((select auth.uid()) = owner_id and sent_at is null)
  with check ((select auth.uid()) = owner_id and sent_at is null);

-- Summary links -------------------------------------------------------------
-- Once a share link is revoked, it stays revoked permanently.
drop policy "Owners revoke their own summary links" on public.summary_links;
create policy "Owners revoke their own summary links"
  on public.summary_links for update to authenticated
  using ((select auth.uid()) = owner_id and revoked_at is null)
  with check ((select auth.uid()) = owner_id and revoked_at is not null);

-- Storage path safety & JSONB size caps -------------------------------------
-- Reject path traversal (`..`), backslashes, newlines, query/fragment chars,
-- and oversized paths or JSONB blobs inserted directly via the Data API.
alter table public.pets
  add constraint pets_photo_path_safe
    check (
      photo_path is null
      or (
        char_length(photo_path) <= 200
        and photo_path !~ '(\.\.|[\\\r\n?#])'
      )
    ),
  add constraint pets_traits_size
    check (octet_length(traits::text) <= 8192);

alter table public.health_records
  add constraint health_records_source_image_path_safe
    check (
      source_image_path is null
      or (
        char_length(source_image_path) <= 200
        and source_image_path !~ '(\.\.|[\\\r\n?#])'
      )
    );

alter table public.symptom_checks
  add constraint symptom_checks_answers_size
    check (octet_length(answers::text) <= 8192);

alter table public.check_media
  add constraint check_media_path_safe
    check (
      char_length(path) <= 200
      and path !~ '(\.\.|[\\\r\n?#])'
    );

alter table public.check_ins
  add constraint check_ins_answers_size
    check (answers is null or octet_length(answers::text) <= 8192);

alter table public.check_in_media
  add constraint check_in_media_path_safe
    check (
      char_length(path) <= 200
      and path !~ '(\.\.|[\\\r\n?#])'
    );
