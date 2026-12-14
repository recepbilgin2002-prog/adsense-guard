# Contributing

Thanks for helping! The easiest ways to contribute:

1. **Add a language pack.** Legal-page slugs and keywords live in `src/core/rules.ts` (`legal.*.slugs` / `keywords`). Add your language's words (for example `datenschutz`, `impressum`, `politica-de-privacidad`) and a test.
2. **Add a CMP signature** to `cmpSignatures`.
3. **Add a check.** A check is one small file implementing the `Check` interface in `src/core/types.ts`.
4. **Report a false positive/negative** with the URL and the check id. Real-world cases make the scoring better.

## Setup

```bash
git clone https://github.com/recepbilgin2002-prog/adsense-guard
cd adsense-guard
npm install
npm test
```

## Guidelines

- `src/core/` must stay free of CLI concerns (no `process.exit`, no chalk). The CLI and the reporters sit on top of `audit()`.
- Every user-facing message is bilingual: use `ctx.t(turkish, english)`.
- Tests use local fixture sites (`tests/helpers/site.ts`); do not hit the real internet in tests.
- Never log API keys. Provider errors must not echo request details.
- Keep the honesty rule: the tool measures readiness, it does not predict Google's decision. Do not add "approval probability" wording.
- Conventional commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).

## Adding a check

```ts
import type { Check } from '../types.js';
import { result } from './helpers.js';

export const myChecks: Check[] = [
  {
    id: 'my-check',
    category: 'technical', // decides the weight group
    weight: 1,             // weight inside the category
    blocker: false,        // true => a failure caps the total score
    async run(ctx) {
      const ok = /* inspect ctx.pages, ctx.home, ctx.robotsTxt ... */ true;
      return ok
        ? result('pass', 1, ctx.t('Tamam', 'Looks good'))
        : result('warn', 0.4, ctx.t('Sorun', 'Problem'), ctx.t('Şunu yapın', 'Do this'));
    },
  },
];
```

Register it in `src/core/checks/index.ts` and add a test in `tests/`.
