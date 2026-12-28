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
| Gallery catalogue (glyph, epithet, symbol/contract/duration) | `FREE_BOT_TEMPLATES` holds three flat-stake bots: Rebound-60, Momentum-70, ParityPulse-50 (the previous Sentinel/Bastion/Pendulum/Weaver set was deleted at user request for low payouts, escalating recovery stakes, and unclear direction). Trade definitions use `TYPE_LIST=both`; Over/Under side+barrier are preset per cycle in after-purchase, parity direction is chosen at purchase time | `src/features/tick-extinction/gallery-templates.ts` |
| Bundled bot `rebound60_bot.xml` (1HZ100V, 1 tick, flat-stake reversion vars) | `SEED_BOT_XML` using current `BEFOREPURCHASE_STACK` schema; seeded into library on first visit (`te_rebound60`) | `gallery-templates.ts`, `library-store.ts#seedIfEmpty` |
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

The gallery holds three replacement bots, all on Volatility 100 (1s) 1-tick digit
contracts, all flat-stake (Stake always resets to BaseStake; no recovery ladder, no
martingale, no stake escalation). Over/Under bots use the preset-in-after-purchase
pattern (trade options evaluate at cycle start, so `Barrier`/side for the next cycle
are set in after-purchase from the settlement exit digit; before-purchase updates
streak counters and decides when to fire). ParityPulse chooses its contract at
purchase time (no barrier). All stakes and TP/SL limits are editable in
Run-once-at-start; gallery cards load straight into Bot Builder
(`loadTemplateToBuilder`). Base probabilities below are for independent uniform digits
— the streak filters gate timing only and do not create an edge; live Deriv payouts
are shown at purchase and are not guaranteed.

- **Rebound-60** — calculated reversion (Digit Over 3 / Under 6, 60% base tier, better
  payout than a 90% shell): presets against the exit band (low exit → Over 3, high
  exit → Under 6) and buys only after 3 consecutive digits in the preset side's losing
  band (`LowStreak`/`HighStreak`). Loss → base stake + 10-tick cooldown for a fresh
  signal; win → 3-tick cooldown. +$3/−$5.
- **Momentum-70** — calculated trend (Digit Over 2 / Under 7, 70% base tier): presets
  WITH the exit band (high exit → Over 2, low exit → Under 7) and buys only after 3
  consecutive digits in the trend band. Same flat-stake recovery rule and +$3/−$5 guard.
- **ParityPulse-50** — calculated counter-parity (Digit Even/Odd, 50% base tier, high
  payout tier): after 4 consecutive evens buys Digit Odd; after 4 consecutive odds buys
  Digit Even. Same flat-stake recovery rule and +$3/−$5 guard.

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
