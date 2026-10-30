-- Breed risks: what a breed is prone to, so the triage prompt knows which
-- signs matter more for this pet.
--
-- They are context for the AI, never a diagnosis: the prompt may use them
-- to weigh what it sees, not to name a condition. Aspin, Puspin and other
-- mixed breeds have none. Like the red-flag rules, they are vet-reviewed
-- data: the rows below are a starter set written by the team and marked
-- vet_reviewed = false until a licensed vet reviews them (see
-- docs/safety.md). Changing one means a new migration.

create table public.breed_risks (
  id uuid primary key default gen_random_uuid(),
  species public.species not null,
  -- The breed as owners usually write it, e.g. 'Shih Tzu'.
  breed text not null check (char_length(breed) between 1 and 80),
  -- Other spellings owners use, lowercase, e.g. '{shitzu,shih-tzu}'.
  aliases text[] not null default '{}',
  -- A short name for the risk, e.g. 'Flat face'.
  risk text not null check (char_length(risk) between 1 and 80),
  -- What it means for a symptom check, in plain words, for the prompt.
  note text not null check (char_length(note) between 1 and 300),
  vet_reviewed boolean not null default false,
  reviewed_by text check (char_length(reviewed_by) between 1 and 120),
  reviewed_on date,
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (species, breed, risk),
  check (vet_reviewed = (reviewed_by is not null and reviewed_on is not null))
);

create trigger breed_risks_set_updated_at
  before update on public.breed_risks
  for each row execute function public.set_updated_at();

alter table public.breed_risks enable row level security;

-- Reference data with nothing personal in it, read like the red-flag rules.
create policy "Anyone reads the active breed risks"
  on public.breed_risks for select to anon, authenticated
  using (active);

revoke all on table public.breed_risks from anon, authenticated;
grant select on table public.breed_risks to anon, authenticated;

-- Starter rows, not yet reviewed by a vet. --------------------------------

insert into public.breed_risks
  (species, breed, aliases, risk, note, sort_order)
values
  (
    'dog', 'Shih Tzu', array['shitzu', 'shih-tzu', 'shihtzu'], 'Flat face',
    'Short-nosed dogs breathe less easily, especially in heat or after exercise, so noisy or hard breathing matters more.',
    10
  ),
  (
    'dog', 'Shih Tzu', array['shitzu', 'shih-tzu', 'shihtzu'], 'Prominent eyes',
    'Their eyes are easily scratched or irritated, so squinting, redness, discharge or a cloudy eye matters more.',
    11
  ),
  (
    'dog', 'Pug', '{}', 'Flat face',
    'Short-nosed dogs breathe less easily, especially in heat or after exercise, so noisy or hard breathing matters more.',
    20
  ),
  (
    'dog', 'Pug', '{}', 'Prominent eyes',
    'Their eyes are easily scratched or irritated, so squinting, redness, discharge or a cloudy eye matters more.',
    21
  ),
  (
    'dog', 'French Bulldog', array['frenchie', 'french bull dog'], 'Flat face',
    'Short-nosed dogs breathe less easily, especially in heat or after exercise, so noisy or hard breathing matters more.',
    30
  ),
  (
    'dog', 'Bulldog', array['english bulldog', 'british bulldog'], 'Flat face',
    'Short-nosed dogs breathe less easily, especially in heat or after exercise, so noisy or hard breathing matters more.',
    40
  ),
  (
    'dog', 'Dachshund', array['daschund', 'dachsund', 'wiener dog'], 'Long back',
    'Their long backs are prone to disc problems, so back pain, a hunched back, wobbling or weak back legs matter more.',
    50
  ),
  (
    'dog', 'German Shepherd', array['german shepherd dog', 'gsd'], 'Hips and elbows',
    'Large breeds are prone to joint problems, so a limp or stiffness, especially after rest, is common and worth a vet''s look.',
    60
  ),
  (
    'dog', 'German Shepherd', array['german shepherd dog', 'gsd'], 'Deep chest',
    'Deep-chested dogs are more prone to bloat, so a swollen belly with retching is an emergency.',
    61
  ),
  (
    'dog', 'Labrador Retriever', array['labrador', 'lab'], 'Hips and elbows',
    'Large breeds are prone to joint problems, so a limp or stiffness, especially after rest, is common and worth a vet''s look.',
    70
  ),
  (
    'dog', 'Golden Retriever', array['golden'], 'Hips and elbows',
    'Large breeds are prone to joint problems, so a limp or stiffness, especially after rest, is common and worth a vet''s look.',
    80
  ),
  (
    'dog', 'Siberian Husky', array['husky'], 'Thick coat in hot weather',
    'Thick-coated dogs overheat easily in Philippine heat, so heavy panting, drooling or weakness matters more.',
    90
  ),
  (
    'dog', 'Pomeranian', array['pom'], 'Kneecaps',
    'Small dogs'' kneecaps can slip out of place, so skipping a step or briefly holding up a back leg is common in them.',
    100
  ),
  (
    'dog', 'Chihuahua', '{}', 'Kneecaps',
    'Small dogs'' kneecaps can slip out of place, so skipping a step or briefly holding up a back leg is common in them.',
    110
  ),
  (
    'cat', 'Persian', '{}', 'Flat face',
    'Flat-faced cats breathe less easily and often have runny eyes, so breathing trouble or eye changes matter more.',
    120
  ),
  (
    'cat', 'Persian', '{}', 'Kidneys',
    'Persians can inherit kidney cysts, so drinking or peeing more, or losing weight, matters more.',
    121
  ),
  (
    'cat', 'Scottish Fold', array['fold'], 'Joints',
    'The folded ears come with joint problems, so stiffness, a stiff tail or not wanting to jump matters more.',
    130
  );
