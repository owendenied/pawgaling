-- A private bucket for pet photos, symptom check clips and voice notes.
--
-- Files live under the owner's folder: {owner_id}/{kind}/{file}. Browsers
-- upload straight to storage with signed upload URLs made by the server,
-- and read files only through short-lived signed URLs; the bucket is
-- never public. Files are never overwritten (every upload gets a new
-- name), so there is no update policy.
--
-- Size cap: photos are re-encoded to a 1024 px JPEG (well under 1 MB) and
-- clips to 15 s of 720p at about 1.2 Mbps (about 2.5 MB), so 10 MiB
-- leaves room without letting one file eat the 1 GB free storage.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pet-media',
  'pet-media',
  false,
  10485760,
  array[
    'image/jpeg',
    'video/mp4',
    -- Voice notes: Chrome and Android record WebM, Safari records MP4.
    'audio/webm',
    'audio/mp4',
    'audio/ogg'
  ]
);

create policy "Owners read their own pet media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Owners upload their own pet media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Owners delete their own pet media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
