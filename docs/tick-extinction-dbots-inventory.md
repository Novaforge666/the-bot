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
| Gallery catalogue (glyph, epithet, symbol/contract/duration) | `FREE_BOT_TEMPLATES` holds three simple 3-run bots: Rebound-60, Momentum-70, ParityPulse-50. One analysed signal, then up to 3 consecutive attempts (no re-analysis, no cooldowns) with capped ×2 recovery stakes on a high-payout tier. Trade definitions use `TYPE_LIST=both`; Over/Under side+barrier are preset per cycle in after-purchase, parity direction is chosen at signal time. Execution-speed fix: before-purchase does no digit read at all (buys the preset immediately); one last-digit-list snapshot per sequence end runs the last-20 analysis — no streak/cooldown waiting | `src/features/tick-extinction/gallery-templates.ts` |
| Bundled bot `rebound60_bot.xml` (1HZ100V, 1 tick, 3-run reversion vars) | `SEED_BOT_XML` using current `BEFOREPURCHASE_STACK` schema; seeded into library on first visit (`te_rebound60`) | `gallery-templates.ts`, `library-store.ts#seedIfEmpty` |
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

The gallery holds three simple, fast 3-run bots, all on Volatility 100 (1s) 1-tick
digit contracts, with **no waiting gates**: before-purchase reads nothing and buys the
preset side on the current tick, so there is effectively a trade every tick. The
**analysis runs once per sequence at settlement** (after-purchase): the bot snapshots
`Bot.getLastDigitList()` once into `Digits` and a single loop tallies the **last 20
digits** into two counters (High/Low digit halves for Over/Under, Even/Odd for parity).
12+ of one side presets that side (Momentum) or against it (Rebound/ParityPulse);
a balanced window follows the majority side. One analysed signal then runs up to 3
consecutive attempts with no re-analysis: Run 1 at `BaseStake`; a loss advances to
Run 2 at `BaseStake ×2` and Run 3 at `BaseStake ×4` (automatic martingale) on a
high-payout recovery tier; any win (or a third straight loss) resets to `BaseStake`
and re-analyses. **One stake setting only**: `BaseStake` (default $1) in
Run-once-at-start — recovery stakes and the session guard (`TakeProfit = BaseStake ×3`,
`StopLoss = BaseStake ×7`) are calculated automatically; no `RecoveryStake*` variables
exist. Gallery cards load straight into Bot Builder (`loadTemplateToBuilder`). Base
probabilities are for independent uniform digits — the analysis only chooses
direction; live Deriv payouts are shown at purchase and are not guaranteed.

- **Rebound-60** — plays AGAINST the last-20 majority (high majority → Digit Under 6,
  low majority → Digit Over 3; 60% tier). Recovery tier Over 5 / Under 4 at ×2/×4 stakes.
- **Momentum-70** — plays WITH the last-20 majority (high → Digit Over 2, low →
  Digit Under 7; 70% tier). Same Over 5 / Under 4 ×2/×4 recovery.
- **ParityPulse-50** — plays the MINORITY parity of the last 20 (even majority →
  Digit Odd, odd majority → Digit Even; 50% tier, high payout). Recovery stays on
  the same parity at ×2/×4 stakes.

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
