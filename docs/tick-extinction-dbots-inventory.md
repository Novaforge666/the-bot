# Tick Extinction × DBots capability inventory

Source gathered from the DBots handoff (`BOT_EDITOR_AI_HANDOFF.pdf`) and the
pinned `Novaforge666/the-last` snapshot (`093eda6`) — the single-file vanilla-JS
`DBots` terminal. This engine is **not** a copy of that code: capabilities are
ported onto this app's existing Blockly/MobX stores (`load_modal`,
`run_panel`, `journal`, `transactions`, `quick_strategy`) and current
`main.xml` schema (`TRADETYPECAT_LIST`, `BEFOREPURCHASE_STACK`,
`DURING_PURCHASE_STACK`, uppercase `PURCHASE_LIST` contracts).

## Phase 1 (this change) — Gallery / Library / Build Bot / Checks

| DBots activity (source) | Ported behaviour | Where |
| --- | --- | --- |
| Gallery catalogue (glyph, epithet, symbol/contract/duration) | `FREE_BOT_TEMPLATES` holds four bots: Sentinel-90, Bastion-90, Pendulum-70, Weaver-50 (the earlier eight-bot catalogue was deleted at user request). Trade definitions use `TYPE_LIST=both` with the next contract/barrier preset per leg in after-purchase | `src/features/tick-extinction/gallery-templates.ts` |
| Bundled bot `sentinel90_bot.xml` (1HZ100V, 1 tick, shell + recovery-ladder vars) | `SENTINEL_BOT_XML` using current `BEFOREPURCHASE_STACK` schema; seeded into library on first visit (`te_sentinel90`) | `gallery-templates.ts`, `library-store.ts#seedIfEmpty` |
| `DBots.add()` — busy guard, 2 MB limit, name cleaning, whitespace-normalized dedupe, unshift + cap (40), select + toast | `TickExtinctionLibraryStore.addXml` with same guards; cap 40; persisted under `tick-extinction.library.v1` | `library-store.ts` |
| `readFile()` import — size/XML-type rejection | `importFile()` (with `FileReader` fallback where `File.text()` is unavailable) | `library-store.ts` |
| `addTemplate()` — reuses existing gallery record, never duplicates | `addTemplateXml()` keyed by `galleryKind` | `library-store.ts` |
| `parse()` — symbol/contract/purchase/barrier/duration/vars/issues; barrier default 3 for digit contracts; missing market/contract errors; no-purchase warning; restart-on-error info | `analyzeStrategyXml()` producing `StrategyAnalysis` (valid, hasErrors, vars, outline, blockTypes) | `xml-analyzer.ts` |
| Checks UI — up to 6 issues; Start disabled on errors | Checks panel in `TickExtinctionPanel`; `canStartSelected` gates Start; `startBot` re-checks and refuses | `library-store.ts`, `tick-extinction-panel.tsx` |
| Build Bot wizard (`initBuilder(dbotsBuild)`) — market fields, tradetype derived from contract, TYPE_LIST/PURCHASE_LIST, candle, restart-on-error, init Stake/TP/SL, comparison OP + digit 0–9, streak 1–20, duration 1–10, prediction 0–9, name sanitized (40 chars) | Builder engine and its form UI removed at user request (the former Pythia-clone digit builder is deleted) — the gallery templates + Bot Builder + XML import are the creation paths now | — |
| Start = load + run | `startBot()` loads via `load_modal.loadStrategyToBuilder` (strategy-object form), switches to Bot Builder tab, then calls the real `run_panel.onRunButtonClick()` | `library-store.ts` |

Every gallery bot is also shipped as a standalone importable file (`bots/<name>_bot.xml`,
generated from the same builders — a test guards the drift) and loads straight into
Bot Builder with one click from the gallery.

UI placement: the gallery, library, and checks live in the **Free Bots**
tab next to Bot Builder (`#free_bots`); the Dashboard Bot Gallery card jumps
straight to that tab and section.

Deliberately **not** changed in Phase 1: the money path (`run-panel-store`,
trade engine, interpreter), saved-workspace storage (`saveWorkspaceToRecent`,
still capped at 10 for Bot Builder saves — the new library is a separate
40-entry catalogue that coexists with it), and `quick_strategy`.

## Phase 2 — Runner safety wrapper (next)

Wrap `run_panel.onRunButtonClick()` callers (library Start, future Auto Scan)
behind a single guarded entry: busy/starting checks, login check, mandatory
block validation, TP/SL session limits from init variables, and a stop
reason surface. Reuse `run-panel-store` flags (`is_running`,
`is_contract_buying_in_progress`) instead of DBots' bespoke flags.

## Phase 3 — Standalone analysis bots (shipped); Load-in-Builder flow

The gallery now holds four bots, all on Volatility 100 (1s) 1-tick digit contracts,
all using the preset-in-after-purchase pattern (trade options evaluate at cycle start,
so `Barrier`/side for the next cycle are set in after-purchase; before-purchase only
updates tick counters and decides when to fire). All stakes and TP/SL limits are
editable in Run-once-at-start; gallery cards load straight into Bot Builder
(`loadTemplateToBuilder`). Base probabilities below are for independent uniform digits
— the filters gate timing only.

- **Sentinel-90** — 90% shell (Digit Over 0 / Under 9 alternating) gated on last digit
  3–7 + no 0/9 in the last 2 ticks; contract-switch recovery Over 3/Under 6 ($2) then
  Over 2/Under 7 ($8.86); bust after 3 straight losses + 25-tick cooldown. +$3/−$12.
  Simulated cycle completion 98.8% at example payouts.
- **Bastion-90** — flat 90% shell, NO recovery ladder: alternating Over 0/Under 9 gated
  on last digit 4–6 + no 0/9 in the last 3 ticks; a loss just resets stake to base,
  flips side, cools down 10 ticks (max loss/trade = stake). +$2/−$5.
- **Pendulum-70** — band mean-reversion: the next side is preset against the settlement
  exit band (exit 0–2 → Digit Over 2, exit 7–9 → Digit Under 7; 70% base) and buys only
  after 2 consecutive digits in the losing band (`LowStreak`/`HighStreak`). Recovery
  switches class: Over 3/Under 6 ($2), then Over 1/Under 8 ($14.09); bust after 3
  straight losses + 25-tick cooldown. +$3/−$18. Simulated completion 97.6%.
- **Weaver-50** — parity streaks (Digit Even/Odd, `TYPE_LIST=both` on `evenodd`, no
  prediction): presets the opposite parity to each exit digit, buys after 3 consecutive
  digits of the preset parity (`EvenStreak`/`OddStreak`). Recovery stays on parity with
  payout-sized stakes $2.18 → $4.74 → $10.32; bust after 4 straight losses + 25-tick
  cooldown. +$3/−$20. Simulated completion 93.8% at an 85% payout.

Still future work under this heading: DBots-style external Entry Points and
Auto Scan coordination (scanner proposes entries; a runner wrapper starts
the matching signal bot with the scan-supplied prediction). Execution has no
artificial delay by default: the Run panel's Fast mode (default on) collapses
the engine `sleep()` polls so analysis and purchase run on every tick
(`tradeEngine/utils/execution-speed`).

## Phase 4 — Simplified canvas/pills editor

Port DBots canvas activities (`applyEdit`, `addVar`, pill/barrier editing,
money-field clamps: stake ≥ 0.35, TP/SL mirrored to init vars, martingale
1.05–5 ×, maxSteps 1–8, maxLoss 1–20) as a pre-Blockly editor that writes the
same XML the analyzer parses. `addVar`-style variable creation maps to
`variables_set` chains in `INITIALIZATION`.

## Non-ported DBots specifics

- localStorage keys `tickforge.dbots.*` and the DBots settlement/journal
  renderers — this app already has `journal-store`/`transactions-store` and
  its own persistence; only behaviours were ported.
- The DBots `JSInterpreter` subset interpreter — this app's full Blockly
  generator + sandboxed interpreter remains the execution engine.
- PR #53/#54 settlement changes described in the handoff were reverted
  upstream and are not reintroduced here.

## Landing page

Bare visits to `/` (no tab hash, no OAuth params, not same-session entered)
show `src/pages/landing` instead of the app shell (`Layout` renders a bare
outlet while the landing gate is active). Style follows the
traderscheme-style reference: branded header (Log In / Get Started), live
volatility ticker strip fed by Deriv's public ticks feed
(`use-market-ticker`, graceful '—' fallback), pill badge, gradient
headline, dual CTAs (Log In and Trade → `#dashboard`, Create Free Account →
deriv.com/signup), stat cards (Free / 24/7 / branded workspace / live
market status tied to the ticker socket), then data-driven bot cards from
`FREE_BOT_TEMPLATES`, features, and how-it-works. CTAs enter at `#free_bots`
/ `#bot_builder` / `#dashboard`; sessionStorage
`tick-extinction.entered-app` (also set on OAuth callback) keeps the rest of
the session in the app. The `/preview` embed route never shows it.
