# Testing

How to run the checks and tests, and where each kind of test lives.

## Before every commit

```bash
pnpm typecheck   # route types + tsc --noEmit
pnpm lint        # ESLint
pnpm test        # Vitest unit tests
```

The git hooks also run on every commit: lint-staged applies ESLint fixes and Prettier to the staged files, and commitlint checks the message format.

## Unit tests (Vitest)

```bash
pnpm test         # run once
pnpm test:watch   # re-run on save
```

- Test files sit next to the code they test, named `*.test.ts` or `*.test.tsx` (e.g. `src/lib/utils.test.ts`). Only files under `src/` are picked up.
- Tests run in jsdom, so components can be rendered with React Testing Library (see `src/app/page.test.tsx`).
- Vitest can't render `async` Server Components. Cover those with end-to-end tests instead.
- Config: [`vitest.config.mts`](../vitest.config.mts) and [`vitest.setup.ts`](../vitest.setup.ts).

## End-to-end tests (Playwright)

One-time setup on each computer, to download the browser:

```bash
pnpm exec playwright install chromium
```

Then:

```bash
pnpm test:e2e                     # all tests
pnpm test:e2e tests/e2e/home.spec.ts
pnpm exec playwright test --ui    # step through tests in a window
```

- Tests live in `tests/e2e/` and are named `*.spec.ts`.
- Every test runs twice: on a phone (`mobile`, Pixel 7) and on a desktop screen (`desktop`).
- Playwright starts `pnpm dev` by itself, or reuses a dev server that's already running on port 3000. In CI it runs against the production build (`pnpm build`, then `pnpm start`).
- Check for console errors in new page tests, like `tests/e2e/home.spec.ts` does. "No console errors" is part of done.
- Config: [`playwright.config.ts`](../playwright.config.ts).
