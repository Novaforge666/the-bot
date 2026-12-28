export type FreeBotKind = 'fade' | 'absent' | 'ride';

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
            'Volatility 100 (1s) Digit Over/Under bot with a trade on essentially every tick — before-purchase reads nothing and waits for nothing. Analysis once per sequence at settlement: tally the last 30 digits (high 5–9 / low 0–4). A strong majority (21+) is faded on the 70% tier (Digit Under 7 / Over 2); a clear majority (18+) is faded on the 60% tier (Under 6 / Over 3) — the barrier adapts to how strong the imbalance is, so you can see the analysis in every trade. You set TWO numbers in Run-once-at-start: BaseStake (default $1) and Martingale Multiplier (default 2). After a loss the stake multiplies by YOUR multiplier on the high-payout recovery tier (Over 5 / Under 4), max 3 runs per sequence; take-profit/stop-loss calculate from your settings automatically. Honest note: digits are independent random draws — analysing past digits cannot change the next digit’s odds or create an edge, and martingale only reshapes outcomes (more small wins, occasional full-sequence loss). Expected value stays negative by the payout margin. Demo-test first.',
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
            'Volatility 100 (1s) Digit Even/Odd bot with a trade on essentially every tick — before-purchase reads nothing and waits for nothing. Analysis once per sequence at settlement: count every digit 0–9 over the last 30 digits, find the least frequent (“absent”) digit, and play THAT digit’s parity next (absent digit even → Digit Even; absent digit odd → Digit Odd). Because the absent digit changes constantly, the bot’s parity is genuinely driven by the scan — never stuck on one side. You set TWO numbers in Run-once-at-start: BaseStake (default $1) and Martingale Multiplier (default 2). After a loss the stake multiplies by YOUR multiplier on the same parity contract, max 3 runs per sequence; take-profit/stop-loss calculate from your settings automatically. Honest note: digits are independent random draws — an absent digit is not “due”, analysis cannot create an edge, and martingale only reshapes outcomes. Expected value stays negative by the payout margin. Demo-test first.',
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
            'Volatility 100 (1s) Digit Over/Under bot with a trade on essentially every tick — before-purchase reads nothing and waits for nothing. Short-window momentum analysis once per sequence at settlement: tally only the last 10 digits (high 5–9 / low 0–4). A strong short majority (7+) is ridden on the 70% tier (Digit Over 2 / Under 7); a weaker majority is ridden on the 60% tier (Over 3 / Under 6); a perfectly balanced window follows the final digit’s half. The barrier adapts to the strength of the last 10 digits, so you can see the analysis in every trade. You set TWO numbers in Run-once-at-start: BaseStake (default $1) and Martingale Multiplier (default 2). After a loss the stake multiplies by YOUR multiplier on the high-payout recovery tier (Over 5 / Under 4), max 3 runs per sequence; take-profit/stop-loss calculate from your settings automatically. Honest note: digits are independent random draws — analysing past digits cannot change the next digit’s odds or create an edge, and martingale only reshapes outcomes. Expected value stays negative by the payout margin. Demo-test first.',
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

/** BaseStake × factor — used once at start for the ×3 take-profit derivation. */
const mulBaseXml = (id: string, factor: number): string =>
    arithXml(id, 'MULTIPLY', varGetXml('v_base', 'BaseStake'), numXml(factor));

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
// can tell a win from a loss (total_profit < PrevTotal). Local read, no API.
const snapshotXml = (): string =>
    setVarXml('b_snapshot_total', 'v_prevtotal', 'PrevTotal', '<block type="total_profit"></block>');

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
// choose either side of the category, PREDICTION comes from the Barrier var)
// ---------------------------------------------------------------------------

interface HeadSpec {
    comment: string;
    variables: Array<[id: string, name: string]>;
    initialization: string;
    tradeType: string;
    prediction: 'variable' | 'none';
}

const buildHead = (spec: HeadSpec): string => {
    const variables = spec.variables.map(([id, name]) => `<variable id="${id}">${name}</variable>`).join('');
    const predictionValue =
        spec.prediction === 'variable'
            ? `<value name="PREDICTION"><block type="variables_get" id="b_pred_var"><field name="VAR" id="v_barrier">Barrier</field></block></value>`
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
    compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'PrevTotal'), id);

// ---------------------------------------------------------------------------
// Run-once-at-start: the client sets TWO numbers — BaseStake and
// MartingaleMultiplier. Everything else stake-related is calculated:
// Stake starts at BaseStake, each loss multiplies Stake by the client's
// multiplier, TakeProfit = BaseStake ×3, and StopLoss = one full sequence
// at the client's settings: BaseStake × (1 + M + M×M).
// ---------------------------------------------------------------------------

const stopLossCalcXml = (): string =>
    arithXml(
        'b_init_sl_mul',
        'MULTIPLY',
        varGetXml('v_base', 'BaseStake'),
        arithXml(
            'b_init_sl_seq',
            'ADD',
            numXml(1),
            arithXml(
                'b_init_sl_recsum',
                'ADD',
                varGetXml('v_mult', 'MartingaleMultiplier'),
                arithXml('b_init_sl_msq', 'MULTIPLY', varGetXml('v_mult', 'MartingaleMultiplier'), varGetXml('v_mult', 'MartingaleMultiplier'))
            )
        )
    );

const commonInitialization = (extra: string[]): string =>
    chainXml([
        setConstXml('b_init_base', 'v_base', 'BaseStake', 1),
        setConstXml('b_init_mult', 'v_mult', 'MartingaleMultiplier', 2),
        setVarXml('b_init_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        setVarXml('b_init_tp', 'v_tp', 'TakeProfit', mulBaseXml('b_init_tp_mul', 3)),
        setVarXml('b_init_sl', 'v_sl', 'StopLoss', stopLossCalcXml()),
        setConstXml('b_init_prevtotal', 'v_prevtotal', 'PrevTotal', 0),
        setConstXml('b_init_attempt', 'v_attempt', 'Attempt', 0),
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
        setConstXml(`${prefix}_${suffix}_next`, 'v_nextover', 'NextIsOver', nextIsOver),
        setConstXml(`${prefix}_${suffix}_barrier`, 'v_barrier', 'Barrier', barrier),
    ]);

/** Recovery tier preset: same side as the signal, high-payout barrier Over 5 / Under 4. */
const recoveryPresetXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', 5),
        setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', 4)
    );

/** After a loss: Stake *= MartingaleMultiplier (client-set), recovery tier; Attempt 2 ends the sequence. */
const advanceSequenceXml = (prefix: string, endSequence: string): string =>
    ifXml(
        `${prefix}_if_attempt0`,
        eqVarXml('v_attempt', 'Attempt', 0, `${prefix}_cmp_attempt0`),
        chainXml([
            setConstXml(`${prefix}_rec1_attempt`, 'v_attempt', 'Attempt', 1),
            setVarXml(`${prefix}_rec1_stake`, 'v_stake', 'Stake', mulStakeXml(`${prefix}_rec1_mul`)),
            recoveryPresetXml(`${prefix}_rec1_preset`),
        ]),
        ifXml(
            `${prefix}_if_attempt1`,
            eqVarXml('v_attempt', 'Attempt', 1, `${prefix}_cmp_attempt1`),
            chainXml([
                setConstXml(`${prefix}_rec2_attempt`, 'v_attempt', 'Attempt', 2),
                setVarXml(`${prefix}_rec2_stake`, 'v_stake', 'Stake', mulStakeXml(`${prefix}_rec2_mul`)),
                recoveryPresetXml(`${prefix}_rec2_preset`),
            ]),
            endSequence
        )
    );

/** Before-purchase: buy the preset side immediately. No digit read, no gate, no wait — every tick is a run. */
const buildOverUnderBefore = (prefix: string): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            ifXml(
                `${prefix}_if_side`,
                eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp_side`),
                purchaseXml('DIGITOVER', `${prefix}_buy_over`),
                purchaseXml('DIGITUNDER', `${prefix}_buy_under`)
            ),
        ])
    );

/** After-purchase: advance the sequence (analysis runs when it ends), limits guard. */
const buildOverUnderAfter = (winEnd: string, bustEnd: string): string => {
    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        advanceSequenceXml('b_advance', bustEnd),
        winEnd
    );

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// FrequencyFade-60 (window 30, fade majority, adaptive barrier tiers)
// ---------------------------------------------------------------------------

const overUnderVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'BaseStake'],
    ['v_mult', 'MartingaleMultiplier'],
    ['v_prevtotal', 'PrevTotal'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_barrier', 'Barrier'],
    ['v_nextover', 'NextIsOver'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'Attempt'],
    ['v_digits', 'Digits'],
    ['v_index', 'Index'],
    ['v_high', 'HighCount'],
    ['v_low', 'LowCount'],
];

const overUnderInitialization = (barrier: number): string =>
    commonInitialization([
        setConstXml('b_init_barrier', 'v_barrier', 'Barrier', barrier),
        setConstXml('b_init_nextover', 'v_nextover', 'NextIsOver', 1),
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

/** End a sequence (any win, or third loss): Attempt 0 at BaseStake, next signal analysed + preset — Run 1 fires next tick. */
const fadeEndSequenceXml = (prefix: string): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        fadeAnalysisXml(`${prefix}_analysis`),
    ]);

const FADE_COMMENT =
    'FrequencyFade-60: Volatility 100 (1s) 1-tick Digit Over/Under, trade every tick (before-purchase reads nothing, waits for nothing). ANALYSIS once per sequence at settlement: Digits = last-digit list snapshot once; one loop tallies the last 30 digits into HighCount (5-9) / LowCount (0-4). Strong majority fades on the 70% tier (HighCount>=21 -> NextIsOver=0, Barrier=7 Digit Under 7; LowCount>=21 -> Over 2); clear majority fades on the 60% tier (18+ -> Under 6 / Over 3); balanced window fades the majority side. Barrier feeds PREDICTION, preset in after-purchase because trade options evaluate at cycle start. CLIENT SETTINGS (Run-once-at-start, the only two numbers): BaseStake (default $1) and MartingaleMultiplier (default 2). RUNS: Attempt 0 at BaseStake on the preset; a loss sets Stake = Stake x MartingaleMultiplier on the high-payout recovery tier Over 5 / Under 4 (same side); a second loss multiplies again; any win or third loss ends the sequence, resets to BaseStake, re-analyses and presets the next signal. TakeProfit = BaseStake x3 and StopLoss = BaseStake x (1 + M + MxM) (one full sequence at your settings) are calculated automatically. HONESTY: digits are independent random draws — past-digit analysis cannot change the next digit odds or create an edge; martingale reshapes outcomes (frequent small wins, occasional full-sequence loss) and expected value remains negative by the payout margin.';

const buildFadeHead = (): string =>
    buildHead({
        comment: FADE_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initialization: overUnderInitialization(3),
    });

const buildFadeBefore = (): string => buildOverUnderBefore('b_fade_buy');

const buildFadeAfter = (): string => buildOverUnderAfter(fadeEndSequenceXml('b_win_end'), fadeEndSequenceXml('b_bust_end'));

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

/** End a sequence (any win, or third loss): Attempt 0 at BaseStake, next signal analysed + preset — Run 1 fires next tick. */
const rideEndSequenceXml = (prefix: string): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        rideAnalysisXml(`${prefix}_analysis`),
    ]);

const RIDE_COMMENT =
    'TrendRide-70: Volatility 100 (1s) 1-tick Digit Over/Under, trade every tick (before-purchase reads nothing, waits for nothing). ANALYSIS once per sequence at settlement: Digits = last-digit list snapshot once; one loop tallies only the last 10 digits into HighCount (5-9) / LowCount (0-4). Strong short majority rides on the 70% tier (HighCount>=7 -> NextIsOver=1, Barrier=2 Digit Over 2; LowCount>=7 -> Under 7); a weaker majority rides on the 60% tier (Over 3 / Under 6); a balanced window follows the final digit half read by the loop (Digit>=5 -> Over 3, else Under 6). Barrier feeds PREDICTION, preset in after-purchase because trade options evaluate at cycle start. CLIENT SETTINGS (Run-once-at-start, the only two numbers): BaseStake (default $1) and MartingaleMultiplier (default 2). RUNS: Attempt 0 at BaseStake on the preset; a loss sets Stake = Stake x MartingaleMultiplier on the high-payout recovery tier Over 5 / Under 4 (same side); a second loss multiplies again; any win or third loss ends the sequence, resets to BaseStake, re-analyses and presets the next signal. TakeProfit = BaseStake x3 and StopLoss = BaseStake x (1 + M + MxM) (one full sequence at your settings) are calculated automatically. HONESTY: digits are independent random draws — past-digit analysis cannot change the next digit odds or create an edge; martingale reshapes outcomes (frequent small wins, occasional full-sequence loss) and expected value remains negative by the payout margin.';

const buildRideHead = (): string =>
    buildHead({
        comment: RIDE_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initialization: overUnderInitialization(2),
    });

const buildRideBefore = (): string => buildOverUnderBefore('b_ride_buy');

const buildRideAfter = (): string => buildOverUnderAfter(rideEndSequenceXml('b_win_end'), rideEndSequenceXml('b_bust_end'));

// ---------------------------------------------------------------------------
// AbsentDigit-50 (window 30, count 0-9, play the least frequent digit's parity)
// ---------------------------------------------------------------------------

const absentVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'BaseStake'],
    ['v_mult', 'MartingaleMultiplier'],
    ['v_prevtotal', 'PrevTotal'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'Attempt'],
    ['v_nexteven', 'NextIsEven'],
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
    'AbsentDigit-50: Volatility 100 (1s) 1-tick Digit Even/Odd, trade every tick (before-purchase reads nothing, waits for nothing). ANALYSIS once per sequence at settlement: Digits = last-digit list snapshot once; one loop over the last 30 digits counts each digit 0-9 into Digit0Count..Digit9Count; a find-min pass sets AbsentDigit to the least frequent digit (ties keep the smaller digit); the next signal plays THAT digit parity (AbsentDigit even -> NextIsEven=1 Digit Even; odd -> NextIsEven=0 Digit Odd), so the traded parity is driven by the scan and varies constantly. CLIENT SETTINGS (Run-once-at-start, the only two numbers): BaseStake (default $1) and MartingaleMultiplier (default 2). RUNS: Attempt 0 at BaseStake on the preset parity; a loss sets Stake = Stake x MartingaleMultiplier on the SAME parity contract; a second loss multiplies again; any win or third loss ends the sequence, resets to BaseStake, re-analyses and presets the next parity. TakeProfit = BaseStake x3 and StopLoss = BaseStake x (1 + M + MxM) (one full sequence at your settings) are calculated automatically. HONESTY: digits are independent random draws — an absent digit is not due, analysis cannot create an edge; martingale reshapes outcomes (frequent small wins, occasional full-sequence loss) and expected value remains negative by the payout margin.';

const buildAbsentHead = (): string =>
    buildHead({
        comment: ABSENT_COMMENT,
        tradeType: 'evenodd',
        prediction: 'none',
        variables: absentVariables,
        initialization: commonInitialization([setConstXml('b_init_nexteven', 'v_nexteven', 'NextIsEven', 1)]),
    });

/** Before-purchase: buy the preset parity immediately. No digit read, no gate, no wait. */
const buildAbsentBefore = (): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            ifXml(
                'b_absent_if_side',
                eqVarXml('v_nexteven', 'NextIsEven', 1, 'b_absent_cmp_side'),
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
        setConstXml(`${prefix}_absent_even`, 'v_nexteven', 'NextIsEven', 1),
        setConstXml(`${prefix}_absent_odd`, 'v_nexteven', 'NextIsEven', 0)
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
    // End a sequence: Attempt 0 at BaseStake, next parity from the absent-digit analysis.
    const endSequence = (prefix: string): string =>
        chainXml([
            setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
            setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
            absentAnalysisXml(`${prefix}_analysis`),
        ]);

    const advance = ifXml(
        'b_advance_if_attempt0',
        eqVarXml('v_attempt', 'Attempt', 0, 'b_advance_cmp_attempt0'),
        chainXml([
            setConstXml('b_rec1_attempt', 'v_attempt', 'Attempt', 1),
            setVarXml('b_rec1_stake', 'v_stake', 'Stake', mulStakeXml('b_rec1_mul')),
        ]),
        ifXml(
            'b_advance_if_attempt1',
            eqVarXml('v_attempt', 'Attempt', 1, 'b_advance_cmp_attempt1'),
            chainXml([
                setConstXml('b_rec2_attempt', 'v_attempt', 'Attempt', 2),
                setVarXml('b_rec2_stake', 'v_stake', 'Stake', mulStakeXml('b_rec2_mul')),
            ]),
            endSequence('b_bust_end')
        )
    );

    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), advance, endSequence('b_win_end'));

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
