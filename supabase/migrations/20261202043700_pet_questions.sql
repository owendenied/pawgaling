-- "Ask about {name}": an owner's questions about one pet, and the answers.
--
-- One question is one row, written whole by the server after the safety
-- steps (finalizeAnswer in src/lib/safety/finalize.ts), the same way a
-- symptom check's result is: owners can read, delete and mark their own
-- questions for the vet, but never write an answer.
--
-- - kind = 'answer': the AI answered; the answer went through the red-flag
--   re-check, the medication filter and the diagnosis filter first.
-- - kind = 'medicine': a medicine or dose question; the app's fixed reply,
--   no AI call.
-- - kind = 'emergency': a red-flag rule matched, before or after the AI;
--   the answer is the rule's message and "Go to a vet now".
--
-- raw_output keeps the model's own words for debugging and evaluation.
-- Owners can't select it: only the finalized answer reaches them.

alter type public.ai_task add value 'ask';

create type public.answer_kind as enum ('answer', 'medicine', 'emergency');

create table public.pet_questions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  pet_id uuid not null,
  -- Where it was asked: a check's result or a recovery plan. Both stay
  -- null when it was asked about the pet in general.
  check_id uuid,
  plan_id uuid,
  question text not null check (char_length(question) between 1 and 500),
  kind public.answer_kind not null,
  -- The finalized answer, shaped by petAnswerSchema (src/lib/types/ask.ts).
  answer jsonb not null,
  -- The model's output as it came back; null when no AI call was made.
  raw_output text,
  -- "Add to vet questions": listed on the vet summary in the owner's words.
  for_vet boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (owner_id, pet_id)
    references public.pets (owner_id, id) on delete cascade,
  foreign key (owner_id, check_id)
    references public.symptom_checks (owner_id, id)
    on delete set null (check_id),
  foreign key (owner_id, plan_id)
    references public.recovery_plans (owner_id, id)
    on delete set null (plan_id),
  -- An answer always comes from the AI; the medicine reply never does.
  -- An emergency may (a red flag in the AI's own answer) or may not.
  check (kind <> 'answer' or raw_output is not null),
  check (kind <> 'medicine' or raw_output is null)
);

create index pet_questions_owner_id_pet_id_created_at_idx
  on public.pet_questions (owner_id, pet_id, created_at desc);

create index pet_questions_owner_id_check_id_idx
  on public.pet_questions (owner_id, check_id);

create index pet_questions_owner_id_plan_id_idx
  on public.pet_questions (owner_id, plan_id);

alter table public.pet_questions enable row level security;

create policy "Owners read their own questions"
  on public.pet_questions for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners mark their own questions for the vet"
  on public.pet_questions for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners delete their own questions"
  on public.pet_questions for delete to authenticated
  using (owner_id = (select auth.uid()));

-- No insert policy or grant: only the server writes questions, with the
-- secret key, after the safety steps.
revoke all on table public.pet_questions from anon, authenticated;
grant select (
  id, owner_id, pet_id, check_id, plan_id, question, kind, answer, for_vet,
  created_at
) on table public.pet_questions to authenticated;
grant update (for_vet) on table public.pet_questions to authenticated;
grant delete on table public.pet_questions to authenticated;
