-- More wordings for the breathing red flag.
--
-- Keywords match as whole words in order, with nothing in between, so
-- "hirap huminga" and "hindi makahinga" miss forms owners often type or
-- say: the verb form ("nahihirapang huminga"), a pronoun in the middle
-- ("hirap siyang huminga", "hindi siya makahinga"), the short "di", the
-- texting spelling "sya", "hirap sa paghinga", Taglish "hirap
-- mag-breathe", Philippine English "difficulty in breathing", and
-- misspellings of "can't breathe". Found in the Dec 3, 2026 eval batch.
--
-- Only wordings of the same sign are added: the question, message and
-- sources (docs/safety.md) stay as they are, and vet_reviewed stays false.
-- English phrases the AI itself writes ("trouble breathing", "labored
-- breathing") are left out on purpose: the re-check after the AI scans its
-- summary and reasoning, where they would turn ordinary results into
-- emergencies.

do $$
begin
  update public.red_flag_rules
  set keywords = keywords || array(
    select keyword
    from unnest(array[
      'cant breathe', 'can''t breath', 'cant breath', 'cannot breath',
      'difficulty in breathing',
      'hirap siyang huminga', 'hirap syang huminga',
      'hirap siya huminga', 'hirap sya huminga',
      'nahihirapang huminga', 'nahihirapan huminga',
      'nahihirapan siyang huminga', 'nahihirapan syang huminga',
      'nahihirapan siya huminga', 'nahihirapan sya huminga',
      'hirap sa paghinga', 'nahihirapan sa paghinga',
      'hindi siya makahinga', 'hindi sya makahinga',
      'di makahinga', 'di siya makahinga', 'di sya makahinga',
      'hirap mag-breathe', 'hirap mag breathe'
    ]) with ordinality as added(keyword, n)
    where keyword <> all (keywords)
    order by n
  )
  where code = 'breathing';

  if not found then
    raise exception 'red_flag_rules has no breathing rule to update';
  end if;
end
$$;
