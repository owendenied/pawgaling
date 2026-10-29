-- Red-flag rules: signs that always mean "Go to a vet now".
--
-- They run before the AI call (on the owner's answers and description)
-- and again after it (on the AI's answer), and any match overrides the
-- AI. They are vet-reviewed data, not code: the rows below are a starter
-- set written by the team and marked vet_reviewed = false until a
-- licensed vet reviews them (see docs/safety.md). Changing a rule means a
-- new migration, so every change is reviewed and recorded.

create table public.red_flag_rules (
  id uuid primary key default gen_random_uuid(),
  -- A stable name for answers, tests and logs, e.g. 'breathing'.
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  -- Null when the rule is for both dogs and cats.
  species public.species,
  -- A yes/no question asked before every check; null for keyword-only rules.
  question text check (char_length(question) between 1 and 200),
  -- Lowercase words and phrases (English, Filipino, Taglish) that match in
  -- the owner's description or the AI's answer.
  keywords text[] not null default '{}',
  -- What the emergency screen says when the rule matches.
  message text not null check (char_length(message) between 1 and 200),
  vet_reviewed boolean not null default false,
  reviewed_by text check (char_length(reviewed_by) between 1 and 120),
  reviewed_on date,
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (question is not null or cardinality(keywords) > 0),
  check (vet_reviewed = (reviewed_by is not null and reviewed_on is not null))
);

create trigger red_flag_rules_set_updated_at
  before update on public.red_flag_rules
  for each row execute function public.set_updated_at();

alter table public.red_flag_rules enable row level security;

-- Everyone using the app sees the same questions, the demo included.
create policy "Anyone reads the active rules"
  on public.red_flag_rules for select to anon, authenticated
  using (active);

revoke all on table public.red_flag_rules from anon, authenticated;
grant select on table public.red_flag_rules to anon, authenticated;

-- Starter rules, not yet reviewed by a vet. -------------------------------

insert into public.red_flag_rules
  (code, species, question, keywords, message, sort_order)
values
  (
    'breathing',
    null,
    'Struggling to breathe, breathing with the mouth open, or blue or gray gums?',
    array[
      'can''t breathe', 'cannot breathe', 'struggling to breathe',
      'difficulty breathing', 'hard to breathe', 'choking', 'blue gums',
      'gray gums', 'grey gums', 'hirap huminga', 'hindi makahinga',
      'nabubulunan'
    ],
    'Trouble breathing. This needs a vet right away.',
    10
  ),
  (
    'collapse',
    null,
    'Collapsed, fainted, or can''t stand up?',
    array[
      'collapsed', 'fainted', 'unconscious', 'can''t stand', 'cannot stand',
      'won''t wake up', 'hinimatay', 'bumagsak', 'hindi makatayo',
      'walang malay'
    ],
    'Collapse or can''t stand. This needs a vet right away.',
    20
  ),
  (
    'seizure',
    null,
    'A seizure (shaking, stiff, not responding) now or in the last day?',
    array[
      'seizure', 'seizures', 'seizing', 'convulsion', 'convulsing',
      'nangingisay', 'kinokombulsyon', 'kombulsyon'
    ],
    'A seizure. This needs a vet right away.',
    30
  ),
  (
    'bleeding',
    null,
    'Bleeding that won''t stop?',
    array[
      'won''t stop bleeding', 'bleeding a lot', 'heavy bleeding',
      'lots of blood', 'maraming dugo', 'hindi tumitigil ang dugo',
      'dumudugo nang husto'
    ],
    'Bleeding that won''t stop. This needs a vet right away.',
    40
  ),
  (
    'poisoning',
    null,
    'Might have eaten something poisonous (chocolate, rat poison, human medicine, chemicals)?',
    array[
      'chocolate', 'rat poison', 'rodenticide', 'poison', 'poisoned',
      'lason', 'nalason', 'pesticide', 'insecticide', 'bleach', 'xylitol',
      'paracetamol', 'ibuprofen', 'grapes', 'ubas', 'antifreeze'
    ],
    'Possible poisoning. This needs a vet right away.',
    50
  ),
  (
    'trauma',
    null,
    'Hit by a vehicle, or badly hurt in a fall or a fight?',
    array[
      'hit by a car', 'hit by a motorcycle', 'hit by a vehicle',
      'nasagasaan', 'nabundol', 'nabangga', 'nahulog mula'
    ],
    'A serious injury. This needs a vet right away, even if your pet seems fine.',
    60
  ),
  (
    'bloat',
    'dog',
    'A swollen, hard belly, or trying to vomit with nothing coming out?',
    array[
      'swollen belly', 'bloated belly', 'hard belly', 'dry heaving',
      'retching', 'matigas ang tiyan', 'lumaki ang tiyan',
      'gustong sumuka pero walang lumalabas'
    ],
    'A swollen belly or retching. This needs a vet right away.',
    70
  ),
  (
    'urine_blocked',
    'cat',
    'Straining to pee with little or nothing coming out?',
    array[
      'can''t pee', 'cannot pee', 'straining to pee', 'no urine',
      'hindi makaihi', 'hirap umihi'
    ],
    'Can''t pee. This needs a vet right away.',
    80
  ),
  (
    'heatstroke',
    null,
    null,
    array['heatstroke', 'heat stroke', 'overheated', 'na-heatstroke'],
    'Possible heatstroke. This needs a vet right away.',
    90
  );
