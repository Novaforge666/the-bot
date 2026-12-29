export type FreeBotKind = 'fade' | 'absent' | 'ride' | 'matchdiff';

export interface FreeBotTemplateMeta {
    kind: FreeBotKind;
    glyph: string;
    name: string;
    epithet: string;
    description: string;
    fileName: string;
    symbol: string;
    contract: string;
    tradeTypeCategory: string;
    tradeType: string;
    barrier: number | null;
    duration: number;
    requiresEntryPoint: boolean;
    signalKind?: string;
}

export interface GeneratedFreeBotTemplate {
    kind: FreeBotKind;
    fileName: string;
    xml: string;
    symbol: string;
    contract: string;
    barrier: number | null;
    duration: number;
    requiresEntryPoint: boolean;
    signalKind?: string;
}

export const FREE_BOT_TEMPLATES: FreeBotTemplateMeta[] = [
    {
        kind: 'fade',
        glyph: '↩',
        name: 'FrequencyFade-60',
        epithet: 'The Majority Fade',
        description:
            'Volatility 100 (1s) Digit Over/Under — a trade on essentially every tick, no waiting. Analysis at EVERY settlement (win or loss): snapshot the live digit list once, tally the last 30 digits (high 5–9 / low 0–4) and fade the majority — strong majority (21+) on the 70% tier (Under 7 / Over 2), clear majority (18+) on the 60% tier (Under 6 / Over 3), so the barrier adapts and you can see the analysis in each trade. You set TWO numbers in Run-once-at-start: StartingStake (default $1 — the stake of run 1, before any multiplying) and Martingale Multiplier (default 2). After a loss the stake KEEPS MULTIPLYING by your multiplier (x2, x4, x8…) and the bot re-analyses for the next run on the high-payout recovery tier (Over 5 / Under 4), until a win resets to StartingStake or the automatic session stop-loss (31x StartingStake) stops the bot. Internal variables are just the bot’s memory, never set by you: ProfitBeforeTrade (profit before the last trade — how wins/losses are spotted), SignalIsOver (the side the analysis chose), RecoveryStep (how many times the stake has multiplied this sequence). Honest note: digits are independent random draws, so analysis cannot change the next digit’s odds or create an edge; martingale reshapes outcomes and expected value stays negative by the payout margin. Demo-test first.',
        fileName: 'frequencyfade60_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'fade',
    },
    {
        kind: 'absent',
        glyph: '∅',
        name: 'AbsentDigit-50',
        epithet: 'The Missing Digit',
        description:
            'Volatility 100 (1s) Digit Even/Odd — a trade on essentially every tick, no waiting. Analysis at EVERY settlement (win or loss): count every digit 0–9 over the last 30 digits, find the least frequent (“absent”) digit and play ITS parity next (absent even → Digit Even; absent odd → Digit Odd) — the traded parity flips as the absent digit changes, never stuck on one side. You set TWO numbers in Run-once-at-start: StartingStake (default $1 — the stake of run 1, before any multiplying) and Martingale Multiplier (default 2). After a loss the stake KEEPS MULTIPLYING by your multiplier and the bot re-scans for the next parity, until a win resets to StartingStake or the automatic session stop-loss (31x StartingStake) stops the bot. Internal variables are just memory, never set by you: ProfitBeforeTrade (spots wins/losses), SignalIsEven (the parity the scan chose), RecoveryStep (how many times the stake has multiplied this sequence). Honest note: an absent digit is not “due” — digits are independent random draws, analysis creates no edge, and martingale only reshapes outcomes (more small wins, occasional stop-loss). Demo-test first.',
        fileName: 'absentdigit50_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITEVEN / DIGITODD',
        tradeTypeCategory: 'digits',
        tradeType: 'evenodd',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'absent',
    },
    {
        kind: 'ride',
        glyph: '➜',
        name: 'TrendRide-70',
        epithet: 'The Short Trend',
        description:
            'Volatility 100 (1s) Digit Over/Under — a trade on essentially every tick, no waiting. Short-window momentum analysis at EVERY settlement (win or loss): snapshot the live digit list once and tally only the last 10 digits (high 5–9 / low 0–4). A strong short majority (7+) is ridden on the 70% tier (Digit Over 2 / Under 7); a weaker majority on the 60% tier (Over 3 / Under 6); a balanced window follows the final digit’s half — the barrier adapts to the last 10 digits, so the analysis is visible in every trade. You set TWO numbers in Run-once-at-start: StartingStake (default $1 — the stake of run 1, before any multiplying) and Martingale Multiplier (default 2). After a loss the stake KEEPS MULTIPLYING by your multiplier and the bot re-analyses for the next run on the high-payout recovery tier (Over 5 / Under 4), until a win resets to StartingStake or the automatic session stop-loss (31x StartingStake) stops the bot. Internal variables are just the bot’s memory, never set by you: ProfitBeforeTrade (spots wins/losses), SignalIsOver (the side the analysis chose), RecoveryStep (multiplications this sequence). Honest note: digits are independent random draws, so analysis cannot change the next digit’s odds or create an edge; martingale reshapes outcomes only. Demo-test first.',
        fileName: 'trendride70_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'ride',
    },
    {
        kind: 'matchdiff',
        glyph: '≠',
        name: 'MatchDiff-30',
        epithet: 'Hot or Absent Digit',
        description:
            'Volatility 100 (1s) Matches/Differs (Match & Diff digits) — a trade on essentially every tick, no waiting. Analysis at EVERY settlement (win or loss): count every digit 0–9 over the last 30 digits. If a HOT digit appeared 5+ times, bet that digit MATCHES next (DIGITMATCH on the hot digit — 10% hit chance, high payout); otherwise bet the ABSENT (least frequent) digit DIFFERS (DIGITDIFF — 90% hit chance, low payout). The chosen digit and the Match/Diff decision are re-scanned after every trade, so the analysis is visible in every purchase. You set TWO numbers in Run-once-at-start: StartingStake (default $1 — the stake of run 1, before any multiplying) and Martingale Multiplier (default 2). After a loss the stake KEEPS MULTIPLYING by your multiplier and the bot re-analyses, until a win resets to StartingStake or the automatic session stop-loss (31x StartingStake) stops the bot. Internal variables are just memory, never set by you: ProfitBeforeTrade (spots wins/losses), SignalIsMatch (Match vs Diff chosen by the scan), ChosenDigit (the digit being matched/differed), RecoveryStep (multiplications this sequence). Honest note: a hot digit is not more likely next tick and an absent digit is not due — digits are independent, there is no edge, and martingale reshapes outcomes only (note: Diff wins are small, so recovery after a Diff loss is slow; Match wins are rare but large). Demo-test first.',
        fileName: 'matchdiff30_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITMATCH / DIGITDIFF',
        tradeTypeCategory: 'digits',
        tradeType: 'matchesdiffers',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'matchdiff',
    },
];

const escapeXml = (value: string) =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

const numXml = (value: number): string => `<block type="math_number"><field name="NUM">${value}</field></block>`;

const varGetXml = (id: string, name: string): string =>
    `<block type="variables_get"><field name="VAR" id="${id}">${name}</field></block>`;

const compareXml = (op: string, a: string, b: string, id: string): string =>
    `<block type="logic_compare" id="${id}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;

const setVarXml = (blockId: string, varId: string, varName: string, valueXml: string): string =>
    `<block type="variables_set" id="${blockId}"><field name="VAR" id="${varId}">${varName}</field><value name="VALUE">${valueXml}</value></block>`;

const setConstXml = (blockId: string, varId: string, varName: string, value: number): string =>
    setVarXml(blockId, varId, varName, numXml(value));

const arithXml = (id: string, op: string, a: string, b: string): string =>
    `<block type="math_arithmetic" id="${id}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;

/** StartingStake × factor — used once at start for the ×3 take-profit derivation. */
const mulBaseXml = (id: string, factor: number): string =>
    arithXml(id, 'MULTIPLY', varGetXml('v_base', 'StartingStake'), numXml(factor));

/** Stake × MartingaleMultiplier — the client-set martingale progression, applied after each loss. */
const mulStakeXml = (id: string): string =>
    arithXml(id, 'MULTIPLY', varGetXml('v_stake', 'Stake'), varGetXml('v_mult', 'MartingaleMultiplier'));

/** Nest statement blocks into a `<next>` chain, first block outermost. Only pass single-root blocks — chaining an already-chained string would add a second <next> to its first block. */
const chainXml = (blocks: string[]): string =>
    blocks.reduceRight((next, block) => (next ? block.replace(/<\/block>$/, `<next>${next}</next></block>`) : block), '');

const purchaseXml = (contract: string, id: string): string =>
    `<block type="purchase" id="${id}"><field name="PURCHASE_LIST">${escapeXml(contract)}</field></block>`;

const ifXml = (id: string, condition: string, doBlocks: string, elseBlocks?: string): string =>
    `<block type="controls_if" id="${id}">${elseBlocks ? '<mutation else="1"></mutation>' : ''}<value name="IF0">${condition}</value><statement name="DO0">${doBlocks}</statement>${
        elseBlocks ? `<statement name="ELSE">${elseBlocks}</statement>` : ''
    }</block>`;

const eqVarXml = (varId: string, varName: string, value: number, id: string): string =>
    compareXml('EQ', varGetXml(varId, varName), numXml(value), id);

/** Increment a counter variable by 1 (used inside the analysis loop). */
const incrementXml = (blockId: string, varId: string, varName: string): string =>
    setVarXml(blockId, varId, varName, arithXml(`${blockId}_add`, 'ADD', varGetXml(varId, varName), numXml(1)));

// Snapshot cumulative profit before this cycle's purchase so after_purchase
// can tell a win from a loss (total_profit < ProfitBeforeTrade). Local read, no API.
const snapshotXml = (): string =>
    setVarXml('b_snapshot_total', 'v_prevtotal', 'ProfitBeforeTrade', '<block type="total_profit"></block>');

// Keep trading only while cumulative profit stays inside (+TP, -SL).
const limitsGuardXml = (): string =>
    `<block type="controls_if" id="b_if_limits"><value name="IF0"><block type="logic_operation" id="b_limits_and"><field name="OP">AND</field><value name="A">${compareXml(
        'LT',
        '<block type="total_profit"></block>',
        varGetXml('v_tp', 'TakeProfit'),
        'b_limits_tp'
    )}</value><value name="B">${compareXml(
        'GT',
        '<block type="total_profit"></block>',
        `<block type="math_single"><field name="OP">NEG</field><value name="NUM">${varGetXml(
            'v_sl',
            'StopLoss'
        )}</value></block>`,
        'b_limits_sl'
    )}</value></block></value><statement name="DO0"><block type="trade_again" id="b_trade_again"></block></statement></block>`;

const DURING_PURCHASE_BLOCK = `<block type="during_purchase" id="b_during" deletable="false" x="720" y="0"><statement name="DURING_PURCHASE_STACK"><block type="controls_if" id="b_check_sell"><value name="IF0"><block type="check_sell"></block></value></block></statement></block>`;

// ---------------------------------------------------------------------------
// Trade-definition head (shared shape; TYPE_LIST "both" lets purchase blocks
// choose either side of the category, PREDICTION comes from the SignalBarrier var)
// ---------------------------------------------------------------------------

interface HeadSpec {
    comment: string;
    variables: Array<[id: string, name: string]>;
    initialization: string;
    tradeType: string;
    prediction: 'variable' | 'none';
    predictionVarId?: string;
    predictionVarName?: string;
}

const buildHead = (spec: HeadSpec): string => {
    const variables = spec.variables.map(([id, name]) => `<variable id="${id}">${name}</variable>`).join('');
    const predictionValue =
        spec.prediction === 'variable'
            ? `<value name="PREDICTION"><block type="variables_get" id="b_pred_var"><field name="VAR" id="${spec.predictionVarId || 'v_barrier'}">${spec.predictionVarName || 'SignalBarrier'}</field></block></value>`
            : '';

    return `<xml xmlns="http://www.w3.org/1999/xhtml" is_dbot="true" collection="false"><!-- ${spec.comment} --><variables>${variables}</variables><block type="trade_definition" id="b_trade_def" deletable="false" x="0" y="0"><statement name="TRADE_OPTIONS"><block type="trade_definition_market" id="b_market" deletable="false" movable="false"><field name="MARKET_LIST">synthetic_index</field><field name="SUBMARKET_LIST">random_index</field><field name="SYMBOL_LIST">1HZ100V</field><next><block type="trade_definition_tradetype" id="b_tradetype" deletable="false" movable="false"><field name="TRADETYPECAT_LIST">digits</field><field name="TRADETYPE_LIST">${spec.tradeType}</field><next><block type="trade_definition_contracttype" id="b_contracttype" deletable="false" movable="false"><field name="TYPE_LIST">both</field><next><block type="trade_definition_candleinterval" id="b_candle" deletable="false" movable="false"><field name="CANDLEINTERVAL_LIST">60</field><next><block type="trade_definition_restartbuysell" id="b_restart_bs" deletable="false" movable="false"><field name="TIME_MACHINE_ENABLED">FALSE</field><next><block type="trade_definition_restartonerror" id="b_restart_err" deletable="false" movable="false"><field name="RESTARTONERROR">TRUE</field></block></next></block></next></block></next></block></next></block></next></block></statement><statement name="INITIALIZATION">${spec.initialization}</statement><statement name="SUBMARKET"><block type="trade_definition_tradeoptions" id="b_options"><mutation has_first_barrier="false" has_second_barrier="false" has_prediction="${
        spec.prediction === 'variable'
    }"></mutation><field name="DURATIONTYPE_LIST">t</field><field name="CURRENCY_LIST">USD</field><value name="DURATION"><shadow type="math_number_positive"><field name="NUM">1</field></shadow></value><value name="AMOUNT"><block type="variables_get" id="b_amount_var"><field name="VAR" id="v_stake">Stake</field></block></value>${predictionValue}</block></statement></block>`;
};

const beforeBlockXml = (stack: string): string =>
    `<block type="before_purchase" id="b_before" deletable="false" x="0" y="576"><statement name="BEFOREPURCHASE_STACK">${stack}</statement></block>`;

const afterBlockXml = (stack: string): string =>
    `<block type="after_purchase" id="b_after" deletable="false" x="720" y="248"><statement name="AFTERPURCHASE_STACK">${stack}</statement></block>`;

const lostConditionXml = (id: string): string =>
    compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'ProfitBeforeTrade'), id);

// ---------------------------------------------------------------------------
// Run-once-at-start: the client sets TWO numbers — StartingStake (the run-1
// stake, before any multiplying) and MartingaleMultiplier. Everything else
// stake-related is calculated: Stake starts at StartingStake, each loss
// multiplies Stake by the client's multiplier (continuing past x4 until a
// win or the stop-loss), TakeProfit = StartingStake x3, and StopLoss =
// StartingStake x31 (session risk budget).
// ---------------------------------------------------------------------------

const stopLossCalcXml = (): string => mulBaseXml('b_init_sl_mul', 31);

const commonInitialization = (extra: string[]): string =>
    chainXml([
        setConstXml('b_init_base', 'v_base', 'StartingStake', 1),
        setConstXml('b_init_mult', 'v_mult', 'MartingaleMultiplier', 2),
        setVarXml('b_init_stake', 'v_stake', 'Stake', varGetXml('v_base', 'StartingStake')),
        setVarXml('b_init_tp', 'v_tp', 'TakeProfit', mulBaseXml('b_init_tp_mul', 3)),
        setVarXml('b_init_sl', 'v_sl', 'StopLoss', stopLossCalcXml()),
        setConstXml('b_init_prevtotal', 'v_prevtotal', 'ProfitBeforeTrade', 0),
        setConstXml('b_init_attempt', 'v_attempt', 'RecoveryStep', 0),
        ...extra,
    ]);

// ---------------------------------------------------------------------------
// The analysis (once per sequence, at settlement): snapshot the digit list
// ONCE into Digits and tally a trailing window with one loop. The preset is
// written at settlement because trade options evaluate at cycle start, so
// Run 1 of the next sequence is already armed; before-purchase never reads
// a list and never waits. Because the analysis is recomputed from the live
// tick list every sequence, a reconnect/disconnect cannot leave stale
// signal state behind.
// ---------------------------------------------------------------------------

const listLengthXml = (id: string): string =>
    `<block type="lists_length" id="${id}"><value name="VALUE">${varGetXml('v_digits', 'Digits')}</value></block>`;

const listItemXml = (id: string): string =>
    `<block type="lists_getIndex" id="${id}"><mutation statement="false" at="true"></mutation><field name="MODE">GET</field><field name="WHERE">FROM_START</field><value name="VALUE">${varGetXml(
        'v_digits',
        'Digits'
    )}</value><value name="AT">${varGetXml('v_index', 'Index')}</value></block>`;

/** Loop over Digits, running `countBranch` only for the last `windowSize` entries (Index >= length-windowSize). */
const analysisLoopXml = (prefix: string, countBranch: string, windowSize: number): string => {
    const windowGuard = compareXml(
        'GTE',
        varGetXml('v_index', 'Index'),
        arithXml(`${prefix}_window_start`, 'MINUS', listLengthXml(`${prefix}_window_len`), numXml(windowSize)),
        `${prefix}_window_cmp`
    );
    const loopBody = chainXml([
        setVarXml(`${prefix}_item`, 'v_digit', 'Digit', listItemXml(`${prefix}_item_get`)),
        ifXml(`${prefix}_window_if`, windowGuard, countBranch),
    ]);

    return `<block type="controls_for" id="${prefix}_for"><field name="VAR" id="v_index">Index</field><value name="FROM">${numXml(
        0
    )}</value><value name="TO">${arithXml(
        `${prefix}_to`,
        'MINUS',
        listLengthXml(`${prefix}_to_len`),
        numXml(1)
    )}</value><value name="BY">${numXml(1)}</value><statement name="DO">${loopBody}</statement></block>`;
};

/** Over/Under tally: Digit >= 5 -> HighCount++, else LowCount++. */
const overUnderCountXml = (prefix: string): string =>
    ifXml(
        `${prefix}_count_if`,
        compareXml('GTE', varGetXml('v_digit', 'Digit'), numXml(5), `${prefix}_count_cmp`),
        incrementXml(`${prefix}_high`, 'v_high', 'HighCount'),
        incrementXml(`${prefix}_low`, 'v_low', 'LowCount')
    );

/** Preset the next Over/Under signal side + barrier (fresh block ids per branch via `suffix`). */
const presetSideXml = (prefix: string, suffix: string, nextIsOver: number, barrier: number): string =>
    chainXml([
        setConstXml(`${prefix}_${suffix}_next`, 'v_nextover', 'SignalIsOver', nextIsOver),
        setConstXml(`${prefix}_${suffix}_barrier`, 'v_barrier', 'SignalBarrier', barrier),
    ]);

/**
 * Per-loss re-analysis for Over/Under bots: tally the same window again and preset the
 * next side's RECOVERY barrier (Over 5 / Under 4). Fade plays against the majority,
 * Ride plays with it. Runs only inside the loss branch, once per lost trade.
 */
const recoverySideAnalysisXml = (prefix: string, windowSize: number, against: boolean): string => {
    const highNextIsOver = against ? 0 : 1;
    const highBarrier = against ? 4 : 5;

    return chainXml([
        setConstXml(`${prefix}_high0`, 'v_high', 'HighCount', 0),
        setConstXml(`${prefix}_low0`, 'v_low', 'LowCount', 0),
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, overUnderCountXml(`${prefix}_loop`), windowSize),
        ifXml(
            `${prefix}_if`,
            compareXml('GT', varGetXml('v_high', 'HighCount'), varGetXml('v_low', 'LowCount'), `${prefix}_cmp`),
            presetSideXml(prefix, 'high', highNextIsOver, highBarrier),
            presetSideXml(prefix, 'low', 1 - highNextIsOver, 9 - highBarrier)
        ),
    ]);
};

/**
 * After a loss: RecoveryStep++, Stake *= MartingaleMultiplier (the client's multiplier,
 * continuing past x4 with no step cap — the session stop-loss is the backstop), then
 * re-analyse and preset the next run's side on the high-payout recovery tier.
 */
const overUnderLossChain = (windowSize: number, against: boolean): string =>
    chainXml([
        incrementXml('b_loss_step', 'v_attempt', 'RecoveryStep'),
        setVarXml('b_loss_stake', 'v_stake', 'Stake', mulStakeXml('b_loss_mul')),
        recoverySideAnalysisXml('b_loss_analysis', windowSize, against),
    ]);

/** Before-purchase: buy the preset side immediately. No digit read, no gate, no wait — every tick is a run. */
const buildOverUnderBefore = (prefix: string): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            ifXml(
                `${prefix}_if_side`,
                eqVarXml('v_nextover', 'SignalIsOver', 1, `${prefix}_cmp_side`),
                purchaseXml('DIGITOVER', `${prefix}_buy_over`),
                purchaseXml('DIGITUNDER', `${prefix}_buy_under`)
            ),
        ])
    );

/** After-purchase: win -> reset step/stake and analyse the next signal; loss -> multiply stake and re-analyse. */
const buildOverUnderAfter = (winEnd: string, lossChain: string): string => {
    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), lossChain, winEnd);

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// FrequencyFade-60 (window 30, fade majority, adaptive barrier tiers)
// ---------------------------------------------------------------------------

const overUnderVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'StartingStake'],
    ['v_mult', 'MartingaleMultiplier'],
    ['v_prevtotal', 'ProfitBeforeTrade'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_barrier', 'SignalBarrier'],
    ['v_nextover', 'SignalIsOver'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'RecoveryStep'],
    ['v_digits', 'Digits'],
    ['v_index', 'Index'],
    ['v_high', 'HighCount'],
    ['v_low', 'LowCount'],
];

const overUnderInitialization = (barrier: number): string =>
    commonInitialization([
        setConstXml('b_init_barrier', 'v_barrier', 'SignalBarrier', barrier),
        setConstXml('b_init_nextover', 'v_nextover', 'SignalIsOver', 1),
    ]);

/** FrequencyFade preset: fade the last-30 majority; barrier tier follows imbalance strength (21+ → 70%, 18+ → 60%). */
const fadePresetXml = (prefix: string): string => {
    const tieBreak = ifXml(
        `${prefix}_if_tie`,
        compareXml('GT', varGetXml('v_high', 'HighCount'), varGetXml('v_low', 'LowCount'), `${prefix}_cmp_tie`),
        presetSideXml(prefix, 'tiehigh', 0, 6),
        presetSideXml(prefix, 'tielow', 1, 3)
    );
    const low18 = ifXml(
        `${prefix}_if_low18`,
        compareXml('GTE', varGetXml('v_low', 'LowCount'), numXml(18), `${prefix}_cmp_low18`),
        presetSideXml(prefix, 'low18', 1, 3),
        tieBreak
    );
    const high18 = ifXml(
        `${prefix}_if_high18`,
        compareXml('GTE', varGetXml('v_high', 'HighCount'), numXml(18), `${prefix}_cmp_high18`),
        presetSideXml(prefix, 'high18', 0, 6),
        low18
    );
    const low21 = ifXml(
        `${prefix}_if_low21`,
        compareXml('GTE', varGetXml('v_low', 'LowCount'), numXml(21), `${prefix}_cmp_low21`),
        presetSideXml(prefix, 'low21', 1, 2),
        high18
    );

    return ifXml(
        `${prefix}_if_high21`,
        compareXml('GTE', varGetXml('v_high', 'HighCount'), numXml(21), `${prefix}_cmp_high21`),
        presetSideXml(prefix, 'high21', 0, 7),
        low21
    );
};

const fadeAnalysisXml = (prefix: string): string =>
    chainXml([
        setConstXml(`${prefix}_high0`, 'v_high', 'HighCount', 0),
        setConstXml(`${prefix}_low0`, 'v_low', 'LowCount', 0),
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, overUnderCountXml(`${prefix}_loop`), 30),
        fadePresetXml(prefix),
    ]);

/** End a sequence (any win, or third loss): Run 1 at StartingStake, next signal analysed + preset — Run 1 fires next tick. */
const fadeEndSequenceXml = (prefix: string): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'RecoveryStep', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'StartingStake')),
        fadeAnalysisXml(`${prefix}_analysis`),
    ]);

const FADE_COMMENT =
    'FrequencyFade-60: Volatility 100 (1s) 1-tick Digit Over/Under, a trade on essentially every tick (before-purchase reads nothing and waits for nothing). ANALYSIS at EVERY settlement (win or loss): Digits = live digit-list snapshot once; one loop tallies the last 30 digits into HighCount (5-9) / LowCount (0-4); fade the majority with an adaptive SignalBarrier (21+ -> Digit Under 7 / Over 2, 70% tier; 18+ -> Under 6 / Over 3, 60% tier; balanced -> fade the majority). After a LOSS the bot re-tallies the same window and presets the next side on the high-payout recovery tier Over 5 / Under 4. CLIENT SETTINGS (the only two numbers, Run-once-at-start): StartingStake (default $1 = the run-1 stake before any multiplying) and MartingaleMultiplier (default 2). After each loss Stake = Stake x MartingaleMultiplier with NO step cap (x2, x4, x8...) until a win resets RecoveryStep=0 / Stake=StartingStake, or the session stop-loss ends the bot: TakeProfit = StartingStake x3, StopLoss = StartingStake x31 (session risk budget, calculated automatically). SignalBarrier feeds PREDICTION and is preset at settlement because trade options evaluate at cycle start, so the next run is armed immediately. INTERNAL MEMORY (never set by the client): ProfitBeforeTrade (profit before the last trade, used to spot wins/losses), SignalIsOver (side chosen by the analysis), RecoveryStep (multiplications this sequence), HighCount/LowCount/Digits/Index/Digit (analysis counters). HONESTY: digits are independent random draws — past-digit analysis cannot change the next digit odds or create an edge; martingale reshapes outcomes (frequent small wins, occasional stop-loss) and expected value remains negative by the payout margin.';

const buildFadeHead = (): string =>
    buildHead({
        comment: FADE_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initialization: overUnderInitialization(3),
    });

const buildFadeBefore = (): string => buildOverUnderBefore('b_fade_buy');

const buildFadeAfter = (): string => buildOverUnderAfter(fadeEndSequenceXml('b_win_end'), overUnderLossChain(30, true));

// ---------------------------------------------------------------------------
// TrendRide-70 (window 10, ride majority, adaptive barrier tiers)
// ---------------------------------------------------------------------------

/** TrendRide preset: ride the last-10 majority; 7+ → 70% tier, majority → 60% tier, balanced → follow the final digit's half. */
const ridePresetXml = (prefix: string): string => {
    const balanced = ifXml(
        `${prefix}_if_balanced`,
        compareXml('GTE', varGetXml('v_digit', 'Digit'), numXml(5), `${prefix}_cmp_balanced`),
        presetSideXml(prefix, 'digithigh', 1, 3),
        presetSideXml(prefix, 'digitlow', 0, 6)
    );
    const majority = ifXml(
        `${prefix}_if_majority`,
        compareXml('GT', varGetXml('v_high', 'HighCount'), varGetXml('v_low', 'LowCount'), `${prefix}_cmp_majority`),
        presetSideXml(prefix, 'majorityhigh', 1, 3),
        balanced
    );
    const low7 = ifXml(
        `${prefix}_if_low7`,
        compareXml('GTE', varGetXml('v_low', 'LowCount'), numXml(7), `${prefix}_cmp_low7`),
        presetSideXml(prefix, 'low7', 0, 7),
        majority
    );

    return ifXml(
        `${prefix}_if_high7`,
        compareXml('GTE', varGetXml('v_high', 'HighCount'), numXml(7), `${prefix}_cmp_high7`),
        presetSideXml(prefix, 'high7', 1, 2),
        low7
    );
};

const rideAnalysisXml = (prefix: string): string =>
    chainXml([
        setConstXml(`${prefix}_high0`, 'v_high', 'HighCount', 0),
        setConstXml(`${prefix}_low0`, 'v_low', 'LowCount', 0),
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, overUnderCountXml(`${prefix}_loop`), 10),
        ridePresetXml(prefix),
    ]);

/** End a sequence (any win, or third loss): Run 1 at StartingStake, next signal analysed + preset — Run 1 fires next tick. */
const rideEndSequenceXml = (prefix: string): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'RecoveryStep', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'StartingStake')),
        rideAnalysisXml(`${prefix}_analysis`),
    ]);

const RIDE_COMMENT =
    'TrendRide-70: Volatility 100 (1s) 1-tick Digit Over/Under, a trade on essentially every tick (before-purchase reads nothing and waits for nothing). ANALYSIS at EVERY settlement (win or loss): Digits = live digit-list snapshot once; one loop tallies only the last 10 digits into HighCount (5-9) / LowCount (0-4); ride the majority with an adaptive SignalBarrier (7+ -> Digit Over 2 / Under 7, 70% tier; weaker majority -> Over 3 / Under 6, 60% tier; balanced -> follow the final digit half, Digit>=5 -> Over 3, else Under 6). After a LOSS the bot re-tallies the same window and presets the next side on the high-payout recovery tier Over 5 / Under 4. CLIENT SETTINGS (the only two numbers, Run-once-at-start): StartingStake (default $1 = the run-1 stake before any multiplying) and MartingaleMultiplier (default 2). After each loss Stake = Stake x MartingaleMultiplier with NO step cap (x2, x4, x8...) until a win resets RecoveryStep=0 / Stake=StartingStake, or the session stop-loss ends the bot: TakeProfit = StartingStake x3, StopLoss = StartingStake x31 (session risk budget, calculated automatically). SignalBarrier feeds PREDICTION and is preset at settlement because trade options evaluate at cycle start. INTERNAL MEMORY (never set by the client): ProfitBeforeTrade (profit before the last trade, used to spot wins/losses), SignalIsOver (side chosen by the analysis), RecoveryStep (multiplications this sequence), HighCount/LowCount/Digits/Index/Digit (analysis counters). HONESTY: digits are independent random draws — past-digit analysis cannot change the next digit odds or create an edge; martingale reshapes outcomes only.';

const buildRideHead = (): string =>
    buildHead({
        comment: RIDE_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initialization: overUnderInitialization(2),
    });

const buildRideBefore = (): string => buildOverUnderBefore('b_ride_buy');

const buildRideAfter = (): string => buildOverUnderAfter(rideEndSequenceXml('b_win_end'), overUnderLossChain(10, false));

// ---------------------------------------------------------------------------
// AbsentDigit-50 (window 30, count 0-9, play the least frequent digit's parity)
// ---------------------------------------------------------------------------

const absentVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'StartingStake'],
    ['v_mult', 'MartingaleMultiplier'],
    ['v_prevtotal', 'ProfitBeforeTrade'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'RecoveryStep'],
    ['v_nexteven', 'SignalIsEven'],
    ['v_digits', 'Digits'],
    ['v_index', 'Index'],
    ['v_absent', 'AbsentDigit'],
    ['v_min', 'MinCount'],
    ['v_c0', 'Digit0Count'],
    ['v_c1', 'Digit1Count'],
    ['v_c2', 'Digit2Count'],
    ['v_c3', 'Digit3Count'],
    ['v_c4', 'Digit4Count'],
    ['v_c5', 'Digit5Count'],
    ['v_c6', 'Digit6Count'],
    ['v_c7', 'Digit7Count'],
    ['v_c8', 'Digit8Count'],
    ['v_c9', 'Digit9Count'],
];

const ABSENT_COMMENT =
    'AbsentDigit-50: Volatility 100 (1s) 1-tick Digit Even/Odd, a trade on essentially every tick (before-purchase reads nothing and waits for nothing). ANALYSIS at EVERY settlement (win or loss): Digits = live digit-list snapshot once; one loop over the last 30 digits counts each digit 0-9 into Digit0Count..Digit9Count; a find-min pass sets AbsentDigit to the least frequent digit (ties keep the smaller digit); the next signal plays THAT digit parity (AbsentDigit even -> SignalIsEven=1 Digit Even; odd -> SignalIsEven=0 Digit Odd), re-scanned after every trade so the parity varies constantly and is never stuck on one side. CLIENT SETTINGS (the only two numbers, Run-once-at-start): StartingStake (default $1 = the run-1 stake before any multiplying) and MartingaleMultiplier (default 2). After each loss Stake = Stake x MartingaleMultiplier with NO step cap (x2, x4, x8...) on the freshly scanned parity, until a win resets RecoveryStep=0 / Stake=StartingStake, or the session stop-loss ends the bot: TakeProfit = StartingStake x3, StopLoss = StartingStake x31 (session risk budget, calculated automatically). INTERNAL MEMORY (never set by the client): ProfitBeforeTrade (profit before the last trade, used to spot wins/losses), SignalIsEven (parity chosen by the scan), RecoveryStep (multiplications this sequence), AbsentDigit/MinCount/Digit0Count..Digit9Count/Digits/Index/Digit (analysis counters). HONESTY: digits are independent random draws — an absent digit is not due, analysis cannot create an edge; martingale reshapes outcomes only.';

const buildAbsentHead = (): string =>
    buildHead({
        comment: ABSENT_COMMENT,
        tradeType: 'evenodd',
        prediction: 'none',
        variables: absentVariables,
        initialization: commonInitialization([setConstXml('b_init_nexteven', 'v_nexteven', 'SignalIsEven', 1)]),
    });

/** Before-purchase: buy the preset parity immediately. No digit read, no gate, no wait. */
const buildAbsentBefore = (): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            ifXml(
                'b_absent_if_side',
                eqVarXml('v_nexteven', 'SignalIsEven', 1, 'b_absent_cmp_side'),
                purchaseXml('DIGITEVEN', 'b_absent_buy_even'),
                purchaseXml('DIGITODD', 'b_absent_buy_odd')
            ),
        ])
    );

/** Absent-digit tally: Digit == k -> DigitkCount++ (nested if chain, digit 9 is the final else). */
const absentCountXml = (prefix: string): string => {
    const branch = (digit: number): string => {
        if (digit === 9) return incrementXml(`${prefix}_c9`, 'v_c9', 'Digit9Count');
        return ifXml(
            `${prefix}_cnt_if${digit}`,
            compareXml('EQ', varGetXml('v_digit', 'Digit'), numXml(digit), `${prefix}_cnt_cmp${digit}`),
            incrementXml(`${prefix}_c${digit}`, `v_c${digit}`, `Digit${digit}Count`),
            branch(digit + 1)
        );
    };
    return branch(0);
};

/** Find-min steps (single-root blocks, spread into the analysis chain): AbsentDigit/MinCount start at digit 0, then strict improvement wins. */
const absentFindSteps = (prefix: string): string[] => {
    const steps: string[] = [
        setConstXml(`${prefix}_absent0`, 'v_absent', 'AbsentDigit', 0),
        setVarXml(`${prefix}_min0`, 'v_min', 'MinCount', varGetXml('v_c0', 'Digit0Count')),
    ];
    for (let k = 1; k <= 9; k++) {
        steps.push(
            ifXml(
                `${prefix}_min_if${k}`,
                compareXml('LT', varGetXml(`v_c${k}`, `Digit${k}Count`), varGetXml('v_min', 'MinCount'), `${prefix}_min_cmp${k}`),
                chainXml([
                    setVarXml(`${prefix}_min_set${k}`, 'v_min', 'MinCount', varGetXml(`v_c${k}`, `Digit${k}Count`)),
                    setConstXml(`${prefix}_absent${k}`, 'v_absent', 'AbsentDigit', k),
                ])
            )
        );
    }
    return steps;
};

/** The full absent-digit analysis: zero the 10 counters, snapshot once, tally last 30, find-min, preset that digit's parity. */
const absentAnalysisXml = (prefix: string): string => {
    const zeroCounters = Array.from({ length: 10 }, (_, k) =>
        setConstXml(`${prefix}_c${k}zero`, `v_c${k}`, `Digit${k}Count`, 0)
    );
    const preset = ifXml(
        `${prefix}_if_absentpar`,
        compareXml(
            'EQ',
            `<block type="math_modulo" id="${prefix}_absent_mod"><value name="DIVIDEND">${varGetXml(
                'v_absent',
                'AbsentDigit'
            )}</value><value name="DIVISOR">${numXml(2)}</value></block>`,
            numXml(0),
            `${prefix}_absent_cmp`
        ),
        setConstXml(`${prefix}_absent_even`, 'v_nexteven', 'SignalIsEven', 1),
        setConstXml(`${prefix}_absent_odd`, 'v_nexteven', 'SignalIsEven', 0)
    );

    return chainXml([
        ...zeroCounters,
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, absentCountXml(`${prefix}_loop`), 30),
        ...absentFindSteps(prefix),
        preset,
    ]);
};

const buildAbsentAfter = (): string => {
    // Win: reset the recovery step/stake and scan for the next absent digit's parity.
    const winEnd = chainXml([
        setConstXml('b_win_end_attempt', 'v_attempt', 'RecoveryStep', 0),
        setVarXml('b_win_end_stake', 'v_stake', 'Stake', varGetXml('v_base', 'StartingStake')),
        absentAnalysisXml('b_win_end_analysis'),
    ]);
    // Loss: multiply the stake by the client's multiplier (no step cap) and re-scan —
    // the next parity is chosen fresh from the latest 30 digits, never stuck on one side.
    const lossChain = chainXml([
        incrementXml('b_loss_step', 'v_attempt', 'RecoveryStep'),
        setVarXml('b_loss_stake', 'v_stake', 'Stake', mulStakeXml('b_loss_mul')),
        absentAnalysisXml('b_loss_analysis'),
    ]);

    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), lossChain, winEnd);

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// MatchDiff-30 (window 30, count 0-9: hot digit -> MATCH, absent digit -> DIFF)
// ---------------------------------------------------------------------------

const matchDiffVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'StartingStake'],
    ['v_mult', 'MartingaleMultiplier'],
    ['v_prevtotal', 'ProfitBeforeTrade'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'RecoveryStep'],
    ['v_match', 'SignalIsMatch'],
    ['v_chosen', 'ChosenDigit'],
    ['v_digits', 'Digits'],
    ['v_index', 'Index'],
    ['v_absent', 'AbsentDigit'],
    ['v_min', 'MinCount'],
    ['v_hot', 'HotDigit'],
    ['v_hotcount', 'HotCount'],
    ['v_c0', 'Digit0Count'],
    ['v_c1', 'Digit1Count'],
    ['v_c2', 'Digit2Count'],
    ['v_c3', 'Digit3Count'],
    ['v_c4', 'Digit4Count'],
    ['v_c5', 'Digit5Count'],
    ['v_c6', 'Digit6Count'],
    ['v_c7', 'Digit7Count'],
    ['v_c8', 'Digit8Count'],
    ['v_c9', 'Digit9Count'],
];

const MATCHDIFF_COMMENT =
    'MatchDiff-30: Volatility 100 (1s) 1-tick Matches/Differs (DIGITMATCH/DIGITDIFF), a trade on essentially every tick (before-purchase reads nothing and waits for nothing). ANALYSIS at EVERY settlement (win or loss): Digits = live digit-list snapshot once; one loop over the last 30 digits counts each digit 0-9 into Digit0Count..Digit9Count; find-max sets HotDigit/HotCount and find-min sets AbsentDigit/MinCount (ties keep the smaller digit). If HotCount>=5 the next signal bets the hot digit MATCHES (SignalIsMatch=1, ChosenDigit=HotDigit -> DIGITMATCH, 10% hit chance, high payout); otherwise it bets the absent digit DIFFERS (SignalIsMatch=0, ChosenDigit=AbsentDigit -> DIGITDIFF, 90% hit chance, low payout). ChosenDigit feeds PREDICTION (this trade type carries a digit prediction) and is preset at settlement because trade options evaluate at cycle start. CLIENT SETTINGS (the only two numbers, Run-once-at-start): StartingStake (default $1 = the run-1 stake before any multiplying) and MartingaleMultiplier (default 2). After each loss Stake = Stake x MartingaleMultiplier with NO step cap (x2, x4, x8...) and the bot re-analyses, until a win resets RecoveryStep=0 / Stake=StartingStake, or the session stop-loss ends the bot: TakeProfit = StartingStake x3, StopLoss = StartingStake x31 (session risk budget, calculated automatically). INTERNAL MEMORY (never set by the client): ProfitBeforeTrade (profit before the last trade, used to spot wins/losses), SignalIsMatch (Match vs Diff chosen by the scan), ChosenDigit (digit matched/differed), RecoveryStep (multiplications this sequence), counters. HONESTY: digits are independent random draws — a hot digit is not more likely next tick and an absent digit is not due; there is no edge. Match wins are rare but large, Diff wins are frequent but small (a Diff recovery win may not cover the earlier loss); martingale reshapes outcomes only.';

const buildMatchDiffHead = (): string =>
    buildHead({
        comment: MATCHDIFF_COMMENT,
        tradeType: 'matchesdiffers',
        prediction: 'variable',
        predictionVarId: 'v_chosen',
        predictionVarName: 'ChosenDigit',
        variables: matchDiffVariables,
        initialization: commonInitialization([
            setConstXml('b_init_chosen', 'v_chosen', 'ChosenDigit', 3),
            setConstXml('b_init_match', 'v_match', 'SignalIsMatch', 0),
        ]),
    });

/** Before-purchase: buy the preset Match/Diff contract immediately. No digit read, no gate, no wait. */
const buildMatchDiffBefore = (): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            ifXml(
                'b_md_if_side',
                eqVarXml('v_match', 'SignalIsMatch', 1, 'b_md_cmp_side'),
                purchaseXml('DIGITMATCH', 'b_md_buy_match'),
                purchaseXml('DIGITDIFF', 'b_md_buy_diff')
            ),
        ])
    );

/** Find-max steps (single-root blocks): HotDigit/HotCount start at digit 0, then strict improvement wins. */
const hotFindSteps = (prefix: string): string[] => {
    const steps: string[] = [
        setConstXml(`${prefix}_hot0`, 'v_hot', 'HotDigit', 0),
        setVarXml(`${prefix}_hotcount0`, 'v_hotcount', 'HotCount', varGetXml('v_c0', 'Digit0Count')),
    ];
    for (let k = 1; k <= 9; k++) {
        steps.push(
            ifXml(
                `${prefix}_hot_if${k}`,
                compareXml('GT', varGetXml(`v_c${k}`, `Digit${k}Count`), varGetXml('v_hotcount', 'HotCount'), `${prefix}_hot_cmp${k}`),
                chainXml([
                    setVarXml(`${prefix}_hotcount_set${k}`, 'v_hotcount', 'HotCount', varGetXml(`v_c${k}`, `Digit${k}Count`)),
                    setConstXml(`${prefix}_hot${k}`, 'v_hot', 'HotDigit', k),
                ])
            )
        );
    }
    return steps;
};

/** The full Match/Diff analysis: zero counters, snapshot once, tally last 30, find hot + absent, preset Match(hot) or Diff(absent). */
const matchDiffAnalysisXml = (prefix: string): string => {
    const zeroCounters = Array.from({ length: 10 }, (_, k) =>
        setConstXml(`${prefix}_c${k}zero`, `v_c${k}`, `Digit${k}Count`, 0)
    );
    const preset = ifXml(
        `${prefix}_if_hot`,
        compareXml('GTE', varGetXml('v_hotcount', 'HotCount'), numXml(5), `${prefix}_cmp_hot`),
        chainXml([
            setVarXml(`${prefix}_hot_digit`, 'v_chosen', 'ChosenDigit', varGetXml('v_hot', 'HotDigit')),
            setConstXml(`${prefix}_hot_match`, 'v_match', 'SignalIsMatch', 1),
        ]),
        chainXml([
            setVarXml(`${prefix}_absent_digit`, 'v_chosen', 'ChosenDigit', varGetXml('v_absent', 'AbsentDigit')),
            setConstXml(`${prefix}_absent_diff`, 'v_match', 'SignalIsMatch', 0),
        ])
    );

    return chainXml([
        ...zeroCounters,
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, absentCountXml(`${prefix}_loop`), 30),
        ...hotFindSteps(prefix),
        ...absentFindSteps(prefix),
        preset,
    ]);
};

const buildMatchDiffAfter = (): string => {
    // Win: reset the recovery step/stake and re-analyse for the next Match/Diff signal.
    const winEnd = chainXml([
        setConstXml('b_win_end_attempt', 'v_attempt', 'RecoveryStep', 0),
        setVarXml('b_win_end_stake', 'v_stake', 'Stake', varGetXml('v_base', 'StartingStake')),
        matchDiffAnalysisXml('b_win_end_analysis'),
    ]);
    // Loss: multiply the stake by the client's multiplier (no step cap) and re-analyse —
    // the next digit/contract is chosen fresh from the latest 30 digits.
    const lossChain = chainXml([
        incrementXml('b_loss_step', 'v_attempt', 'RecoveryStep'),
        setVarXml('b_loss_stake', 'v_stake', 'Stake', mulStakeXml('b_loss_mul')),
        matchDiffAnalysisXml('b_loss_analysis'),
    ]);

    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), lossChain, winEnd);

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

export function buildFreeBotXml(kind: FreeBotKind): string {
    switch (kind) {
        case 'absent':
            return `${buildAbsentHead()}${buildAbsentBefore()}${DURING_PURCHASE_BLOCK}${buildAbsentAfter()}</xml>`;
        case 'ride':
            return `${buildRideHead()}${buildRideBefore()}${DURING_PURCHASE_BLOCK}${buildRideAfter()}</xml>`;
        case 'matchdiff':
            return `${buildMatchDiffHead()}${buildMatchDiffBefore()}${DURING_PURCHASE_BLOCK}${buildMatchDiffAfter()}</xml>`;
        case 'fade':
        default:
            return `${buildFadeHead()}${buildFadeBefore()}${DURING_PURCHASE_BLOCK}${buildFadeAfter()}</xml>`;
    }
}

/** FrequencyFade-60 XML (the library seed bot). */
export const SEED_BOT_XML = buildFreeBotXml('fade');

export function getFreeBotTemplateMeta(kind: FreeBotKind): FreeBotTemplateMeta {
    return FREE_BOT_TEMPLATES.find(template => template.kind === kind) || FREE_BOT_TEMPLATES[0];
}

export function getFreeBotTemplate(kind: FreeBotKind): GeneratedFreeBotTemplate {
    const meta = getFreeBotTemplateMeta(kind);

    return {
        kind,
        fileName: meta.fileName,
        xml: buildFreeBotXml(kind),
        symbol: meta.symbol,
        contract: meta.contract,
        barrier: meta.barrier,
        duration: meta.duration,
        requiresEntryPoint: meta.requiresEntryPoint,
        signalKind: meta.signalKind,
    };
}
