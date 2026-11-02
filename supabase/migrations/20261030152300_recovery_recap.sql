-- The recap written when a recovery plan ends in recovery: an AI-written
-- story for the "Galing!" celebration, saved after the safety finalize
-- step (medication filter and disclaimer), with the model that wrote it.
--
-- Written only by the server: the column isn't in the owners' insert or
-- update grants, so an owner can't put words in the app's mouth.

alter table public.recovery_plans
  add column recap jsonb
    check (jsonb_typeof(recap) = 'object'),
  add constraint recovery_plans_recap_when_recovered
    check (recap is null or status = 'recovered');
