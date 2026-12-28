export type FreeBotKind = 'rebound' | 'momentum' | 'paritypulse';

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
        kind: 'rebound',
        glyph: '↩',
        name: 'Rebound-60',
        epithet: 'The 3-Run Reversion',
        description:
            'Fast 3-run reversion bot on Volatility 100 (1s) — a trade on essentially every tick, no waiting. Analysis once per sequence at settlement: scan the last 20 digits; if 12+ are high (5–9) preset Digit Under 6 next, if 12+ are low preset Digit Over 3 (60% tier; a balanced window follows the majority side). Run 1 buys the preset on the next tick, then up to 3 runs back-to-back with automatic martingale recovery and no re-analysis: after a loss the stake doubles (×2) on the high-payout recovery tier Over 5 / Under 4, after a second loss it doubles again (×4). One setting only — BaseStake (default $1) in Run-once-at-start; the recovery stakes and take-profit/stop-loss (×3 / ×7 of BaseStake) are calculated automatically. Any win or third loss ends the sequence and the next 20-digit analysis presets the next signal. Demo-test first: digits are independent, so analysis chooses direction only and cannot change base probabilities. Live payouts are shown at purchase and are not guaranteed.',
        fileName: 'rebound60_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'rebound',
    },
    {
        kind: 'momentum',
        glyph: '➜',
        name: 'Momentum-70',
        epithet: 'The 3-Run Trend',
        description:
            'Fast 3-run trend bot on Volatility 100 (1s) — a trade on essentially every tick, no waiting. Analysis once per sequence at settlement: scan the last 20 digits; if 12+ are high (5–9) preset Digit Over 2 next, if 12+ are low preset Digit Under 7 (70% tier; a balanced window follows the majority side). Run 1 buys the preset on the next tick, then up to 3 runs back-to-back with automatic martingale recovery and no re-analysis: after a loss the stake doubles (×2) on the high-payout recovery tier Over 5 / Under 4, after a second loss it doubles again (×4). One setting only — BaseStake (default $1) in Run-once-at-start; the recovery stakes and take-profit/stop-loss (×3 / ×7 of BaseStake) are calculated automatically. Any win or third loss ends the sequence and the next 20-digit analysis presets the next signal. Demo-test first: digits are independent, so analysis chooses direction only and cannot change base probabilities. Live payouts are shown at purchase and are not guaranteed.',
        fileName: 'momentum70_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'momentum',
    },
    {
        kind: 'paritypulse',
        glyph: '⇄',
        name: 'ParityPulse-50',
        epithet: 'The 3-Run Parity',
        description:
            'Fast 3-run parity bot on Volatility 100 (1s) — a trade on essentially every tick, no waiting. Analysis once per sequence at settlement: scan the last 20 digits; if 12+ are even preset Digit Odd next, if 12+ are odd preset Digit Even (50% tier, high payout; a balanced window plays against the majority). Run 1 buys the preset parity on the next tick, then up to 3 runs back-to-back with automatic martingale recovery and no re-analysis: after a loss the stake doubles (×2) on the same parity contract, after a second loss it doubles again (×4), so one recovery win covers the earlier losses. One setting only — BaseStake (default $1) in Run-once-at-start; the recovery stakes and take-profit/stop-loss (×3 / ×7 of BaseStake) are calculated automatically. Any win or third loss ends the sequence and the next 20-digit analysis presets the next parity. Demo-test first: digits are independent, so analysis chooses direction only and cannot change base probabilities. Live payouts are shown at purchase and are not guaranteed.',
        fileName: 'paritypulse50_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITEVEN / DIGITODD',
        tradeTypeCategory: 'digits',
        tradeType: 'evenodd',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'paritypulse',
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

/** BaseStake × factor — the automatic martingale ladder and the TP/SL guard derived from the single stake setting. */
const mulBaseXml = (id: string, factor: number): string =>
    arithXml(id, 'MULTIPLY', varGetXml('v_base', 'BaseStake'), numXml(factor));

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
// Over/Under 3-run sequence (Rebound-60 + Momentum-70)
// ---------------------------------------------------------------------------

const overUnderVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'BaseStake'],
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

/**
 * Run-once-at-start: ONE stake number to set (BaseStake). The martingale
 * ladder (×2, ×4) and the session guard (TP ×3, SL ×7 of BaseStake) are
 * calculated from it — nothing else stake-related is listed.
 */
const overUnderInitialization = (barrier: number): string =>
    chainXml([
        setConstXml('b_init_base', 'v_base', 'BaseStake', 1),
        setVarXml('b_init_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        setVarXml('b_init_tp', 'v_tp', 'TakeProfit', mulBaseXml('b_init_tp_mul', 3)),
        setVarXml('b_init_sl', 'v_sl', 'StopLoss', mulBaseXml('b_init_sl_mul', 7)),
        setConstXml('b_init_prevtotal', 'v_prevtotal', 'PrevTotal', 0),
        setConstXml('b_init_barrier', 'v_barrier', 'Barrier', barrier),
        setConstXml('b_init_nextover', 'v_nextover', 'NextIsOver', 1),
        setConstXml('b_init_attempt', 'v_attempt', 'Attempt', 0),
    ]);

/** Recovery tier preset: same side as the signal, high-payout barrier Over 5 / Under 4. */
const recoveryPresetXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', 5),
        setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', 4)
    );

// ---------------------------------------------------------------------------
// The analysis (once per sequence, at settlement): count the last 20 digits.
//
// Digits = Bot.getLastDigitList() is read ONCE into a variable, then a single
// loop tallies the last 20 entries into two counters (High/Low for Over/Under,
// Even/Odd for parity). If one side has 12+ of the last 20, the preset plays
// it (Momentum) or against it (Rebound / ParityPulse); a balanced window
// follows the majority side. The preset is written at settlement because
// trade options evaluate at cycle start — Run 1 of the next sequence is
// already armed. Before-purchase never reads a list and never waits.
// ---------------------------------------------------------------------------

const listLengthXml = (id: string): string =>
    `<block type="lists_length" id="${id}"><value name="VALUE">${varGetXml('v_digits', 'Digits')}</value></block>`;

const listItemXml = (id: string): string =>
    `<block type="lists_getIndex" id="${id}"><mutation statement="false" at="true"></mutation><field name="MODE">GET</field><field name="WHERE">FROM_START</field><value name="VALUE">${varGetXml(
        'v_digits',
        'Digits'
    )}</value><value name="AT">${varGetXml('v_index', 'Index')}</value></block>`;

/** Loop over Digits, running `countBranch` only for the last 20 entries (Index >= length-20). */
const analysisLoopXml = (prefix: string, countBranch: string): string => {
    const windowGuard = compareXml(
        'GTE',
        varGetXml('v_index', 'Index'),
        arithXml(`${prefix}_window_start`, 'MINUS', listLengthXml(`${prefix}_window_len`), numXml(20)),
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

/** Parity tally: Digit % 2 == 0 -> EvenCount++, else OddCount++ (registered modulo block). */
const parityCountXml = (prefix: string): string =>
    ifXml(
        `${prefix}_count_if`,
        compareXml(
            'EQ',
            `<block type="math_modulo" id="${prefix}_count_mod"><value name="DIVIDEND">${varGetXml(
                'v_digit',
                'Digit'
            )}</value><value name="DIVISOR">${numXml(2)}</value></block>`,
            numXml(0),
            `${prefix}_count_cmp`
        ),
        incrementXml(`${prefix}_even`, 'v_even', 'EvenCount'),
        incrementXml(`${prefix}_odd`, 'v_odd', 'OddCount')
    );

/** Preset the next Over/Under signal side + primary barrier (fresh block ids per branch via `suffix`). */
const presetSideXml = (prefix: string, suffix: string, side: 'over' | 'under', overBarrier: number, underBarrier: number): string =>
    chainXml([
        setConstXml(`${prefix}_${suffix}_next`, 'v_nextover', 'NextIsOver', side === 'over' ? 1 : 0),
        setConstXml(
            `${prefix}_${suffix}_barrier`,
            'v_barrier',
            'Barrier',
            side === 'over' ? overBarrier : underBarrier
        ),
    ]);

/** The full last-20 analysis for Over/Under bots: reset counters, snapshot the list once, tally, preset. */
const overUnderAnalysisXml = (prefix: string, overBarrier: number, underBarrier: number, against: boolean): string => {
    const highSide: 'over' | 'under' = against ? 'under' : 'over';
    const lowSide: 'over' | 'under' = against ? 'over' : 'under';

    const tieBreak = ifXml(
        `${prefix}_if_tie`,
        compareXml(
            'GT',
            varGetXml('v_high', 'HighCount'),
            varGetXml('v_low', 'LowCount'),
            `${prefix}_cmp_tie`
        ),
        presetSideXml(prefix, 'tiehigh', highSide, overBarrier, underBarrier),
        presetSideXml(prefix, 'tielow', lowSide, overBarrier, underBarrier)
    );
    const lowBranch = ifXml(
        `${prefix}_if_low12`,
        compareXml('GTE', varGetXml('v_low', 'LowCount'), numXml(12), `${prefix}_cmp_low12`),
        presetSideXml(prefix, 'low12', lowSide, overBarrier, underBarrier),
        tieBreak
    );
    const preset = ifXml(
        `${prefix}_if_high12`,
        compareXml('GTE', varGetXml('v_high', 'HighCount'), numXml(12), `${prefix}_cmp_high12`),
        presetSideXml(prefix, 'high12', highSide, overBarrier, underBarrier),
        lowBranch
    );

    return chainXml([
        setConstXml(`${prefix}_high0`, 'v_high', 'HighCount', 0),
        setConstXml(`${prefix}_low0`, 'v_low', 'LowCount', 0),
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, overUnderCountXml(`${prefix}_loop`)),
        preset,
    ]);
};

/** End a sequence (any win, or third loss): Attempt 0 at BaseStake, next signal analysed + preset — Run 1 fires next tick. */
const endSequenceXml = (prefix: string, overBarrier: number, underBarrier: number, against: boolean): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        overUnderAnalysisXml(`${prefix}_analysis`, overBarrier, underBarrier, against),
    ]);

/** After a loss: Attempt 0->1 (BaseStake ×2) or 1->2 (BaseStake ×4), recovery tier; Attempt 2 ends the sequence. */
const advanceSequenceXml = (prefix: string, overBarrier: number, underBarrier: number, against: boolean): string =>
    ifXml(
        `${prefix}_if_attempt0`,
        eqVarXml('v_attempt', 'Attempt', 0, `${prefix}_cmp_attempt0`),
        chainXml([
            setConstXml(`${prefix}_rec1_attempt`, 'v_attempt', 'Attempt', 1),
            setVarXml(`${prefix}_rec1_stake`, 'v_stake', 'Stake', mulBaseXml(`${prefix}_rec1_mul`, 2)),
            recoveryPresetXml(`${prefix}_rec1_preset`),
        ]),
        ifXml(
            `${prefix}_if_attempt1`,
            eqVarXml('v_attempt', 'Attempt', 1, `${prefix}_cmp_attempt1`),
            chainXml([
                setConstXml(`${prefix}_rec2_attempt`, 'v_attempt', 'Attempt', 2),
                setVarXml(`${prefix}_rec2_stake`, 'v_stake', 'Stake', mulBaseXml(`${prefix}_rec2_mul`, 4)),
                recoveryPresetXml(`${prefix}_rec2_preset`),
            ]),
            endSequenceXml(`${prefix}_bust_end`, overBarrier, underBarrier, against)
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
const buildOverUnderAfter = (overBarrier: number, underBarrier: number, against: boolean): string => {
    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        advanceSequenceXml('b_advance', overBarrier, underBarrier, against),
        endSequenceXml('b_win_end', overBarrier, underBarrier, against)
    );

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Rebound-60 (analysis plays AGAINST the last-20 majority: Over 3 / Under 6; recovery Over 5 / Under 4)
// ---------------------------------------------------------------------------

const REBOUND_COMMENT =
    'Rebound-60: fast 3-run reversion bot, Volatility 100 (1s) 1-tick Digit Over/Under. NO WAITING: before-purchase reads nothing and buys the preset side on the current tick — a trade on essentially every tick. ANALYSIS (once per sequence, at settlement): Digits = last-digit list read once into a variable; one loop tallies the last 20 digits into HighCount (digits 5-9) / LowCount (0-4). If HighCount>=12 the next signal is preset AGAINST the majority (NextIsOver=0, Barrier=6 -> Digit Under 6); if LowCount>=12 preset Digit Over 3 (NextIsOver=1, Barrier=3); a balanced window follows the majority side. Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start, so Run 1 of the next sequence is already armed. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset at BaseStake. A loss advances 0->1 with Stake = BaseStake x2 on the high-payout recovery tier Over 5 / Under 4 (Barrier 5/4, same side); a second loss advances 1->2 with Stake = BaseStake x4, same tier. Any win — or a third straight loss — ends the sequence, resets to BaseStake, runs the next last-20 analysis and presets the next signal. ONE STAKE SETTING ONLY: BaseStake (default $1) in Run-once-at-start; the x2/x4 martingale stakes and the session guard (TakeProfit = BaseStake x3, StopLoss = BaseStake x7) are calculated automatically — no other stake numbers are listed. Max loss of one full sequence at defaults: 1+2+4=$7, matched by StopLoss -$7. Base probabilities on independent uniform digits: primary Over 3/Under 6 = 60%, recovery Over 5/Under 4 = 40% with a high payout; the analysis only chooses direction. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildReboundHead = (): string =>
    buildHead({
        comment: REBOUND_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initialization: overUnderInitialization(3),
    });

const buildReboundBefore = (): string => buildOverUnderBefore('b_rebound_buy');

const buildReboundAfter = (): string => buildOverUnderAfter(3, 6, true);

// ---------------------------------------------------------------------------
// Momentum-70 (analysis plays WITH the last-20 majority: Over 2 / Under 7; recovery Over 5 / Under 4)
// ---------------------------------------------------------------------------

const MOMENTUM_COMMENT =
    'Momentum-70: fast 3-run trend bot, Volatility 100 (1s) 1-tick Digit Over/Under. NO WAITING: before-purchase reads nothing and buys the preset side on the current tick — a trade on essentially every tick. ANALYSIS (once per sequence, at settlement): Digits = last-digit list read once into a variable; one loop tallies the last 20 digits into HighCount (digits 5-9) / LowCount (0-4). If HighCount>=12 the next signal is preset WITH the majority (NextIsOver=1, Barrier=2 -> Digit Over 2); if LowCount>=12 preset Digit Under 7 (NextIsOver=0, Barrier=7); a balanced window follows the majority side. Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start, so Run 1 of the next sequence is already armed. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset at BaseStake. A loss advances 0->1 with Stake = BaseStake x2 on the high-payout recovery tier Over 5 / Under 4 (Barrier 5/4, same side); a second loss advances 1->2 with Stake = BaseStake x4, same tier. Any win — or a third straight loss — ends the sequence, resets to BaseStake, runs the next last-20 analysis and presets the next signal. ONE STAKE SETTING ONLY: BaseStake (default $1) in Run-once-at-start; the x2/x4 martingale stakes and the session guard (TakeProfit = BaseStake x3, StopLoss = BaseStake x7) are calculated automatically — no other stake numbers are listed. Max loss of one full sequence at defaults: 1+2+4=$7, matched by StopLoss -$7. Base probabilities on independent uniform digits: primary Over 2/Under 7 = 70%, recovery Over 5/Under 4 = 40% with a high payout; the analysis only chooses direction. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildMomentumHead = (): string =>
    buildHead({
        comment: MOMENTUM_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initialization: overUnderInitialization(2),
    });

const buildMomentumBefore = (): string => buildOverUnderBefore('b_momentum_buy');

const buildMomentumAfter = (): string => buildOverUnderAfter(2, 7, false);

// ---------------------------------------------------------------------------
// ParityPulse-50 (analysis plays the minority parity of the last 20; recovery: same parity x2/x4)
// ---------------------------------------------------------------------------

const PARITYPULSE_COMMENT =
    'ParityPulse-50: fast 3-run counter-parity bot, Volatility 100 (1s) 1-tick Digit Even/Odd. NO WAITING: before-purchase reads nothing and buys the preset parity on the current tick — a trade on essentially every tick. ANALYSIS (once per sequence, at settlement): Digits = last-digit list read once into a variable; one loop tallies the last 20 digits into EvenCount / OddCount (Digit mod 2). If EvenCount>=12 the next signal presets the minority parity (NextIsEven=0 -> buy Digit Odd); if OddCount>=12 preset Digit Even (NextIsEven=1); a balanced window plays against the majority. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset parity at BaseStake. A loss advances 0->1 with Stake = BaseStake x2 on the SAME high-payout parity contract; a second loss advances 1->2 with Stake = BaseStake x4, same contract, so one recovery win covers the earlier losses. Any win — or a third straight loss — ends the sequence, resets to BaseStake, runs the next last-20 analysis and presets the next parity. ONE STAKE SETTING ONLY: BaseStake (default $1) in Run-once-at-start; the x2/x4 martingale stakes and the session guard (TakeProfit = BaseStake x3, StopLoss = BaseStake x7) are calculated automatically — no other stake numbers are listed. Max loss of one full sequence at defaults: 1+2+4=$7, matched by StopLoss -$7. Base probability of Digit Even/Odd on independent uniform digits is 50% with a high payout tier; the analysis only chooses direction. Live Deriv payout is shown at purchase and is not guaranteed.';

const parityVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'BaseStake'],
    ['v_prevtotal', 'PrevTotal'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'Attempt'],
    ['v_nexteven', 'NextIsEven'],
    ['v_digits', 'Digits'],
    ['v_index', 'Index'],
    ['v_even', 'EvenCount'],
    ['v_odd', 'OddCount'],
];

const parityInitialization = (): string =>
    chainXml([
        setConstXml('b_init_base', 'v_base', 'BaseStake', 1),
        setVarXml('b_init_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        setVarXml('b_init_tp', 'v_tp', 'TakeProfit', mulBaseXml('b_init_tp_mul', 3)),
        setVarXml('b_init_sl', 'v_sl', 'StopLoss', mulBaseXml('b_init_sl_mul', 7)),
        setConstXml('b_init_prevtotal', 'v_prevtotal', 'PrevTotal', 0),
        setConstXml('b_init_attempt', 'v_attempt', 'Attempt', 0),
        setConstXml('b_init_nexteven', 'v_nexteven', 'NextIsEven', 1),
    ]);

const buildParityPulseHead = (): string =>
    buildHead({
        comment: PARITYPULSE_COMMENT,
        tradeType: 'evenodd',
        prediction: 'none',
        variables: parityVariables,
        initialization: parityInitialization(),
    });

/** Before-purchase: buy the preset parity immediately. No digit read, no gate, no wait. */
const buildParityPulseBefore = (): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            ifXml(
                'b_parity_if_side',
                eqVarXml('v_nexteven', 'NextIsEven', 1, 'b_parity_cmp_side'),
                purchaseXml('DIGITEVEN', 'b_parity_buy_even'),
                purchaseXml('DIGITODD', 'b_parity_buy_odd')
            ),
        ])
    );

/** The full last-20 analysis for ParityPulse: reset counters, snapshot the list once, tally, preset the minority parity. */
const parityAnalysisXml = (prefix: string): string => {
    const presetNext = (suffix: string, value: number): string =>
        setConstXml(`${prefix}_${suffix}_nexteven`, 'v_nexteven', 'NextIsEven', value);

    const tieBreak = ifXml(
        `${prefix}_if_tie`,
        compareXml(
            'GT',
            varGetXml('v_even', 'EvenCount'),
            varGetXml('v_odd', 'OddCount'),
            `${prefix}_cmp_tie`
        ),
        presetNext('tieeven', 0),
        presetNext('tieodd', 1)
    );
    const oddBranch = ifXml(
        `${prefix}_if_odd12`,
        compareXml('GTE', varGetXml('v_odd', 'OddCount'), numXml(12), `${prefix}_cmp_odd12`),
        presetNext('odd12', 1),
        tieBreak
    );
    const preset = ifXml(
        `${prefix}_if_even12`,
        compareXml('GTE', varGetXml('v_even', 'EvenCount'), numXml(12), `${prefix}_cmp_even12`),
        presetNext('even12', 0),
        oddBranch
    );

    return chainXml([
        setConstXml(`${prefix}_even0`, 'v_even', 'EvenCount', 0),
        setConstXml(`${prefix}_odd0`, 'v_odd', 'OddCount', 0),
        setVarXml(`${prefix}_digits`, 'v_digits', 'Digits', '<block type="lastDigitList"></block>'),
        analysisLoopXml(`${prefix}_loop`, parityCountXml(`${prefix}_loop`)),
        preset,
    ]);
};

const buildParityPulseAfter = (): string => {
    // End a sequence: Attempt 0 at BaseStake, next parity from the last-20 analysis.
    const endSequence = (prefix: string): string =>
        chainXml([
            setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
            setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
            parityAnalysisXml(`${prefix}_analysis`),
        ]);

    const advance = ifXml(
        'b_advance_if_attempt0',
        eqVarXml('v_attempt', 'Attempt', 0, 'b_advance_cmp_attempt0'),
        chainXml([
            setConstXml('b_rec1_attempt', 'v_attempt', 'Attempt', 1),
            setVarXml('b_rec1_stake', 'v_stake', 'Stake', mulBaseXml('b_rec1_mul', 2)),
        ]),
        ifXml(
            'b_advance_if_attempt1',
            eqVarXml('v_attempt', 'Attempt', 1, 'b_advance_cmp_attempt1'),
            chainXml([
                setConstXml('b_rec2_attempt', 'v_attempt', 'Attempt', 2),
                setVarXml('b_rec2_stake', 'v_stake', 'Stake', mulBaseXml('b_rec2_mul', 4)),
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
        case 'momentum':
            return `${buildMomentumHead()}${buildMomentumBefore()}${DURING_PURCHASE_BLOCK}${buildMomentumAfter()}</xml>`;
        case 'paritypulse':
            return `${buildParityPulseHead()}${buildParityPulseBefore()}${DURING_PURCHASE_BLOCK}${buildParityPulseAfter()}</xml>`;
        case 'rebound':
        default:
            return `${buildReboundHead()}${buildReboundBefore()}${DURING_PURCHASE_BLOCK}${buildReboundAfter()}</xml>`;
    }
}

/** Rebound-60 XML (the library seed bot). */
export const SEED_BOT_XML = buildFreeBotXml('rebound');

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
