# AGENTS.md — guidance for working in this repo

Deriv Bot: a self-hosted, Rsbuild + React (MobX stores, React Router) SPA for
building/running visual trading bots on the Deriv WebSocket API. It is **not**
Next.js — see `README.md` for setup. In short:

```bash
nvm use            # Node >= 22.12 (see .nvmrc / package.json engines)
npm ci
cp .env.example .env   # fill in NEXT_PUBLIC_DERIV_APP_ID
npm run dev        # http://localhost:4003
npm test           # Jest (coverage is opt-in: npm run test:coverage)
npm run type-check
npm run build      # runs prebuild -> scripts/generate-brand-css.js first
```

## Code boundaries (important)

- **Owned app code** — safe to edit: `src/app`, `src/components` (except the
  vendored bits noted below), `src/pages`, `src/hooks`, `src/utils`,
  `src/services`, `src/adapters/smartcharts-champion`, `src/stores`.
- **Vendored upstream code** — treat as read-only unless the task is explicitly
  about it; changes here are hard to upstream and easy to lose on re-vendor:
  `src/external/bot-skeleton` (Blockly blocks, trade engine, API base) and
  `src/external/deriv-core` (OAuth/PKCE). Many files in the app carry
  `// @ts-nocheck — vendored bot code …` headers; the vendored trees carry the
  original upstream code. Prefer fixing at the app-code boundary (adapter,
  store, util) over patching vendored internals.
- `brand.config.json` is the white-label source of truth for name/colors/fonts.
  After editing it run `npm run generate:brand-css` (also runs on `prebuild`).

## Risky areas — extra care / tests required

- **Money paths have no test coverage yet**: `src/stores/run-panel-store.ts`,
  `transactions-store.ts`, `quick-strategy-store.ts`, and the trade engine in
  `src/external/bot-skeleton/services/tradeEngine`. Add tests alongside changes.
- **Sandbox boundary**: strategy code must only execute via
  `@deriv/js-interpreter` (`tradeEngine/utils/interpreter.js`). Never add
  `eval` / `new Function` on workspace-derived strings.
- **Auth storage**: tokens/account lists live in localStorage under several
  keys (`auth_info`, `deriv_accounts`, `accountsList`, `clientAccounts`,
  `active_loginid`, …). Any change to login/logout/account-switching must
  clear *all* of them — see `src/external/deriv-core/auth/storage.ts` and
  `src/utils/safe-json-parse.ts` for parse/clear helpers.
- **Untrusted strings**: backend error params, journal messages, and imported
  strategy XML are untrusted. Sanitize HTML with DOMPurify before
  `dangerouslySetInnerHTML`, and parse stored JSON via `safeJsonParse`.
- **Env is build-time**: `rsbuild.config.ts` inlines `NEXT_PUBLIC_*` via
  `source.define` and loads `.env.production`. Changing env requires a rebuild.

## Conventions

- Tests live in `__tests__/` next to the code (`*.spec.*` / `*.test.*`) and run
  under jsdom via `jest.config.ts` (path aliases `@/utils`, `@/components`, …).
- Do not assume upstream branding in tests: derive expected app name/letters
  from `getAppName()` (`src/utils/branding.ts`), not hardcoded strings.
- Keep vendored `@ts-nocheck` files as-is; new/owned code should be typed
  (the repo is mid-migration away from the 100 legacy nocheck files).
