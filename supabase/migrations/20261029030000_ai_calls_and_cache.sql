-- AI usage log and result cache.
--
-- We're on the Gemini API free tier, where each model has its own small
-- daily quota, so the server logs every live call (ai_calls) to route
-- around used-up models and to cap each owner's calls per day. Results
-- are cached by a hash of their inputs (ai_cache), so the same photo or
-- clip is never analyzed twice, and the raw model output is kept next to
-- the validated result for debugging and evaluation.
--
-- Only the server reads and writes these tables, with the secret key
-- (service_role bypasses RLS). RLS is on with no policies, and owners
-- have no grants: an owner who could write here could reset their own
-- daily cap.

-- One value per pipeline step that calls a model. Mirrors AI_TASKS in
-- src/lib/ai/models.ts.
create type public.ai_task as enum (
  'traits',
  'record_scan',
  'triage',
  'followup',
  'vet_summary',
  'recovery_recap'
);

create type public.ai_call_outcome as enum (
  -- The model answered and the answer passed its schema.
  'ok',
  -- 429 or 503: the model refused; the call moved on to the next model.
  'busy',
  -- No answer before the pipeline's timeout.
  'timeout',
  -- The model answered, but not in the expected shape.
  'invalid_output',
  -- Anything else (bad request, network).
  'error'
);

-- AI calls -----------------------------------------------------------------

create table public.ai_calls (
  id bigint generated always as identity primary key,
  -- Kept as null when the account is deleted, so the day's model counts
  -- stay right without pointing at anyone.
  owner_id uuid references auth.users (id) on delete set null,
  task public.ai_task not null,
  -- The exact model ID from the AI_MODELS_* list that was tried.
  model text not null check (char_length(model) between 1 and 100),
  outcome public.ai_call_outcome not null,
  duration_ms integer not null check (duration_ms >= 0),
  -- The model's text when it didn't pass the schema, for debugging.
  raw_output text,
  created_at timestamptz not null default now()
);

-- Today's calls per model (quota routing) and per owner and task (caps).
create index ai_calls_model_created_at_idx
  on public.ai_calls (model, created_at);
create index ai_calls_owner_id_task_created_at_idx
  on public.ai_calls (owner_id, task, created_at);

alter table public.ai_calls enable row level security;
revoke all on table public.ai_calls from anon, authenticated;

-- AI cache -----------------------------------------------------------------

create table public.ai_cache (
  id bigint generated always as identity primary key,
  -- Per owner, so one owner's results are never shown to another.
  owner_id uuid not null references auth.users (id) on delete cascade,
  task public.ai_task not null,
  -- SHA-256 (hex) of the inputs that decide the result, e.g. the photo's
  -- bytes for traits, read from storage on the server.
  input_hash text not null check (input_hash ~ '^[0-9a-f]{64}$'),
  -- A new prompt version means a fresh answer, not the old one.
  prompt_version text not null
    check (char_length(prompt_version) between 1 and 40),
  model text not null check (char_length(model) between 1 and 100),
  -- The model's answer as it came back, and after Zod validation.
  raw_output text not null,
  output jsonb not null,
  created_at timestamptz not null default now(),
  unique (owner_id, task, input_hash, prompt_version)
);

alter table public.ai_cache enable row level security;
revoke all on table public.ai_cache from anon, authenticated;
