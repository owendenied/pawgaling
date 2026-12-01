## What and why

<!-- What does this change, and why? Link the issue: Closes #… -->

## How to test

1.
2.

## Screenshots or clips

<!-- Required for UI changes. Show phone and desktop. -->

## Checklist

- [ ] Title follows Conventional Commits (e.g. `feat(check): …`)
- [ ] Focused: one feature or fix, with nothing unrelated mixed in
- [ ] Commits are clean and follow Conventional Commits
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass
- [ ] Docs updated in this PR (README, `docs/…`, TSDoc), or not needed because: <!-- say why -->
- [ ] Works on phone and desktop; loading, empty and error states handled
- [ ] No secrets, real owner data or evaluation clips committed

### If this touches the symptom check, results or safety

- [ ] Results still go through the finalize function in `src/lib/safety/`
- [ ] Disclaimer shown; no medication or dose wording; no "no vet needed"
- [ ] `pnpm eval` passes, and the score is recorded in the evaluation docs
