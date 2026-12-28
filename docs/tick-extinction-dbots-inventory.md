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
| Gallery catalogue (glyph, epithet, symbol/contract/duration) | `FREE_BOT_TEMPLATES` holds three simple 3-run bots: Rebound-60, Momentum-70, ParityPulse-50. One analysed signal, then up to 3 consecutive attempts (no re-analysis, no cooldowns) with capped ×2 recovery stakes on a high-payout tier. Trade definitions use `TYPE_LIST=both`; Over/Under side+barrier are preset per cycle in after-purchase, parity direction is chosen at signal time. Execution-speed fix: before-purchase does no digit read at all (buys the preset immediately); one last-digit-list snapshot per sequence end runs the analysis — no streak/cooldown waiting | `src/features/tick-extinction/gallery-templates.ts` |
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

The gallery holds three fast 3-run bots, all on Volatility 100 (1s) 1-tick digit
contracts, with **no waiting gates**: before-purchase reads nothing and buys the preset
side on the current tick (a trade on essentially every tick). The **analysis runs once
per sequence at settlement** (after-purchase): snapshot `Bot.getLastDigitList()` once
into `Digits` (the interpreter awaits every tick-interface call, so the list is live
data, not a pending promise), then one loop tallies a trailing window and presets the
next signal — trade options evaluate at cycle start, so Run 1 of the next sequence is
already armed. Because the analysis is recomputed from the live tick list every
sequence, a disconnect/reconnect cannot leave stale signal state; the trade definition
also enables restart-on-error and the engine re-requests proposals every cycle.
**Client settings (the only two numbers): `BaseStake` (default $1) and
`MartingaleMultiplier` (default 2)** in Run-once-at-start. After a loss,
`Stake = Stake × MartingaleMultiplier` on the recovery tier, max 3 runs per sequence.
`TakeProfit = BaseStake ×3` and `StopLoss = BaseStake × (1 + M + M²)` (one full
sequence at the client's own settings) are calculated automatically — no
`RecoveryStake*` variables are listed. **Honest edge assessment:** Volatility digits
are independent uniform draws, so no past-digit analysis (frequency, absence, trend)
changes the next digit's odds, and martingale creates no edge — it reshapes outcomes
(more small wins, occasional full-sequence loss) while expected value remains negative
by the payout margin. The bots are transparent execution/risk tools, not predictive
systems; cards say so explicitly.

- **FrequencyFade-60** — tallies the last 30 digits (high 5–9 / low 0–4) and **fades**
  the majority with an adaptive barrier: 21+ → Under 7 / Over 2 (70% tier), 18+ →
  Under 6 / Over 3 (60% tier), balanced → fade the majority side. Recovery Over 5 /
  Under 4 (40%, high payout) at `Stake × MartingaleMultiplier`.
- **AbsentDigit-50** — counts every digit 0–9 over the last 30, finds the least
  frequent ("absent") digit (ties keep the smaller digit) and plays **its parity**
  next (absent even → Digit Even, absent odd → Digit Odd). Recovery stays on the same
  parity at `Stake × MartingaleMultiplier`.
- **TrendRide-70** — tallies only the last 10 digits and **rides** the majority:
  7+ → Over 2 / Under 7 (70% tier), weaker majority → Over 3 / Under 6 (60% tier),
  balanced → follow the final digit's half. Same Over 5 / Under 4 ×multiplier recovery.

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
