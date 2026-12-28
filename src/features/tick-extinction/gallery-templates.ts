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
            'Simple 3-run bot on Volatility 100 (1s). Analysis happens ONCE per sequence: consecutive low digits (0–2) or high digits (7–9) preset the next signal against the band — a low exit presets Digit Over 3, a high exit presets Digit Under 6 (60% tier, better payout than a 90% shell) — and the bot waits for 3 consecutive digits in that side’s losing band. Then it runs up to 3 consecutive attempts with NO re-analysis and NO cooldown: Run 1 at BaseStake ($1), and on a loss Run 2 at RecoveryStake1 ($2, ×2) and Run 3 at RecoveryStake2 ($4, ×2 again) switch to the high-payout recovery tier Digit Over 5 / Under 4 (40% tier). Any win ends the sequence and resets to BaseStake for a fresh signal. Fast execution: the last digit is read ONCE per tick into the Digit variable (every comparison reuses it), so analysis/purchase happen back-to-back each tick. All values (BaseStake, RecoveryStake1/2, barriers preset per leg, TakeProfit +$3 / StopLoss −$7 — the default max loss of one full 3-run sequence at default stakes) are editable in Run-once-at-start. Demo-test first: on independent digits the signal gate times entries, it does not change the base probabilities; live Deriv payouts are shown at purchase and are not guaranteed.',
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
            'Simple 3-run bot on Volatility 100 (1s). Analysis happens ONCE per sequence: consecutive high digits (7–9) or low digits (0–2) preset the next signal WITH the band — a high exit presets Digit Over 2, a low exit presets Digit Under 7 (70% tier) — and the bot waits for 3 consecutive digits in that trend band. Then it runs up to 3 consecutive attempts with NO re-analysis and NO cooldown: Run 1 at BaseStake ($1), and on a loss Run 2 at RecoveryStake1 ($2, ×2) and Run 3 at RecoveryStake2 ($4, ×2 again) switch to the high-payout recovery tier Digit Over 5 / Under 4 (40% tier). Any win ends the sequence and resets to BaseStake for a fresh signal. Fast execution: the last digit is read ONCE per tick into the Digit variable (every comparison reuses it), so analysis/purchase happen back-to-back each tick. All values (BaseStake, RecoveryStake1/2, barriers preset per leg, TakeProfit +$3 / StopLoss −$7 — the default max loss of one full 3-run sequence at default stakes) are editable in Run-once-at-start. Demo-test first: on independent digits the signal gate times entries, it does not change the base probabilities; live Deriv payouts are shown at purchase and are not guaranteed.',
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
            'Simple 3-run bot on Volatility 100 (1s). Analysis happens ONCE per sequence: the bot counts consecutive even and odd digits (read once per tick into the Digit variable). After 4 consecutive evens the signal is Digit Odd; after 4 consecutive odds the signal is Digit Even (50% tier, high payout tier). Then it runs up to 3 consecutive attempts with NO re-analysis and NO cooldown: Run 1 at BaseStake ($1), and on a loss Run 2 at RecoveryStake1 ($2, ×2) and Run 3 at RecoveryStake2 ($4, ×2 again) stay on the same high-payout parity contract, so one recovery win covers the earlier losses. Any win ends the sequence and resets to BaseStake for a fresh signal. Fast execution: one digit read per tick, purchases back-to-back every tick once a signal fires. All values (BaseStake, RecoveryStake1/2, TakeProfit +$3 / StopLoss −$7 — the default max loss of one full 3-run sequence at default stakes) are editable in Run-once-at-start. Demo-test first: on independent digits the streak gate times entries, it does not change the 50% base probability; live Deriv payouts are shown at purchase and are not guaranteed.',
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

const variablesSetChain = (vars: Array<{ id: string; name: string; value: number; blockId: string }>): string => {
    const build = (index: number): string => {
        const v = vars[index];
        const next = index + 1 < vars.length ? `<next>${build(index + 1)}</next>` : '';
        return `<block type="variables_set" id="${v.blockId}"><field name="VAR" id="${v.id}">${escapeXml(
            v.name
        )}</field><value name="VALUE"><block type="math_number"><field name="NUM">${v.value}</field></block></value>${next}</block>`;
    };
    return vars.length ? build(0) : '';
};

const numXml = (value: number): string => `<block type="math_number"><field name="NUM">${value}</field></block>`;

const varGetXml = (id: string, name: string): string =>
    `<block type="variables_get"><field name="VAR" id="${id}">${name}</field></block>`;

const compareXml = (op: string, a: string, b: string, id: string): string =>
    `<block type="logic_compare" id="${id}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;

const setVarXml = (blockId: string, varId: string, varName: string, valueXml: string): string =>
    `<block type="variables_set" id="${blockId}"><field name="VAR" id="${varId}">${varName}</field><value name="VALUE">${valueXml}</value></block>`;

const setConstXml = (blockId: string, varId: string, varName: string, value: number): string =>
    setVarXml(blockId, varId, varName, numXml(value));

const changeXml = (blockId: string, varId: string, varName: string, delta: number): string =>
    `<block type="math_change" id="${blockId}"><field name="VAR" id="${varId}">${varName}</field><value name="DELTA">${numXml(delta)}</value></block>`;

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

const gteVarXml = (varId: string, varName: string, value: number, id: string): string =>
    compareXml('GTE', varGetXml(varId, varName), numXml(value), id);

/**
 * Speed fix: Bot.getLastDigit() performs a ticks API request per call, so
 * reading it once per tick into `Digit` and comparing the variable locally
 * removes the repeated network round-trips that slowed analysis/purchase.
 */
const digitSnapshotXml = (blockId: string): string =>
    setVarXml(blockId, 'v_digit', 'Digit', '<block type="last_digit"></block>');

const digitVarCompareXml = (op: string, digit: number, id: string): string =>
    compareXml(op, varGetXml('v_digit', 'Digit'), numXml(digit), id);

/** Parity of the snapshotted Digit via the registered modulo block: remainder 0 = even, 1 = odd. */
const parityVarConditionXml = (prefix: string, remainder: number): string =>
    compareXml(
        'EQ',
        `<block type="math_modulo" id="${prefix}_mod"><value name="DIVIDEND">${varGetXml(
            'v_digit',
            'Digit'
        )}</value><value name="DIVISOR">${numXml(2)}</value></block>`,
        numXml(remainder),
        `${prefix}_cmp`
    );

// Snapshot cumulative profit before this cycle's purchase so after_purchase
// can tell a win from a loss (total_profit < PrevTotal).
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
// Shared streak counters (all read the snapshotted Digit variable — one
// last_digit API read per tick, reused by every comparison)
// ---------------------------------------------------------------------------

/** Consecutive-tick streak counter: +1 while the condition holds on Digit, else reset to 0. */
const streakCounterXml = (prefix: string, varId: string, varName: string, conditionXml: string): string =>
    ifXml(
        `${prefix}_if`,
        conditionXml,
        changeXml(`${prefix}_inc`, varId, varName, 1),
        setConstXml(`${prefix}_reset`, varId, varName, 0)
    );

const lowBandCounterXml = (prefix: string): string =>
    streakCounterXml(`${prefix}_low`, 'v_lowstreak', 'LowStreak', digitVarCompareXml('LTE', 2, `${prefix}_low_cmp`));

const highBandCounterXml = (prefix: string): string =>
    streakCounterXml(`${prefix}_high`, 'v_highstreak', 'HighStreak', digitVarCompareXml('GTE', 7, `${prefix}_high_cmp`));

const evenStreakCounterXml = (prefix: string): string =>
    streakCounterXml(`${prefix}_even`, 'v_evenstreak', 'EvenStreak', parityVarConditionXml(`${prefix}_even`, 0));

const oddStreakCounterXml = (prefix: string): string =>
    streakCounterXml(`${prefix}_odd`, 'v_oddstreak', 'OddStreak', parityVarConditionXml(`${prefix}_odd`, 1));

// ---------------------------------------------------------------------------
// Shared after-purchase fragments
// ---------------------------------------------------------------------------

const lostConditionXml = (id: string): string =>
    compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'PrevTotal'), id);

/** Recovery tier preset: same side as the signal, high-payout barrier Over 5 / Under 4. */
const recoveryPresetXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', 5),
        setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', 4)
    );

/**
 * Preset the next primary signal from the streak state (exit digit already
 * counted in after-purchase): the bot's signal streak picks the side; with
 * no live streak the previous side is kept but its PRIMARY barrier restored.
 */
const primaryPresetXml = (
    prefix: string,
    overBarrier: number,
    underBarrier: number,
    overStreak: [string, string],
    underStreak: [string, string]
): string =>
    ifXml(
        `${prefix}_if_over_streak`,
        gteVarXml(overStreak[0], overStreak[1], 3, `${prefix}_cmp_over_streak`),
        chainXml([
            setConstXml(`${prefix}_next_over`, 'v_nextover', 'NextIsOver', 1),
            setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', overBarrier),
        ]),
        ifXml(
            `${prefix}_if_under_streak`,
            gteVarXml(underStreak[0], underStreak[1], 3, `${prefix}_cmp_under_streak`),
            chainXml([
                setConstXml(`${prefix}_next_under`, 'v_nextover', 'NextIsOver', 0),
                setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', underBarrier),
            ]),
            ifXml(
                `${prefix}_if_keep_side`,
                eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp_keep_side`),
                setConstXml(`${prefix}_restore_barrier_over`, 'v_barrier', 'Barrier', overBarrier),
                setConstXml(`${prefix}_restore_barrier_under`, 'v_barrier', 'Barrier', underBarrier)
            )
        )
    );

/** End a 3-run sequence (win, or third loss): back to Attempt 0 at BaseStake with the next primary signal preset. */
const endSequenceXml = (
    prefix: string,
    overBarrier: number,
    underBarrier: number,
    overStreak: [string, string],
    underStreak: [string, string]
): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        primaryPresetXml(`${prefix}_primary`, overBarrier, underBarrier, overStreak, underStreak),
    ]);

/** Advance a 3-run sequence after a loss: Attempt 0→1 (×2) or 1→2 (×2 again) on the recovery tier; Attempt 2 ends it. */
const advanceSequenceXml = (
    prefix: string,
    overBarrier: number,
    underBarrier: number,
    overStreak: [string, string],
    underStreak: [string, string]
): string =>
    ifXml(
        `${prefix}_if_attempt0`,
        eqVarXml('v_attempt', 'Attempt', 0, `${prefix}_cmp_attempt0`),
        chainXml([
            setConstXml(`${prefix}_rec1_attempt`, 'v_attempt', 'Attempt', 1),
            setVarXml(`${prefix}_rec1_stake`, 'v_stake', 'Stake', varGetXml('v_rec1', 'RecoveryStake1')),
            recoveryPresetXml(`${prefix}_rec1_preset`),
        ]),
        ifXml(
            `${prefix}_if_attempt1`,
            eqVarXml('v_attempt', 'Attempt', 1, `${prefix}_cmp_attempt1`),
            chainXml([
                setConstXml(`${prefix}_rec2_attempt`, 'v_attempt', 'Attempt', 2),
                setVarXml(`${prefix}_rec2_stake`, 'v_stake', 'Stake', varGetXml('v_rec2', 'RecoveryStake2')),
                recoveryPresetXml(`${prefix}_rec2_preset`),
            ]),
            endSequenceXml(`${prefix}_bust_end`, overBarrier, underBarrier, overStreak, underStreak)
        )
    );

// ---------------------------------------------------------------------------
// Trade-definition head (shared shape; TYPE_LIST "both" lets purchase blocks
// choose either side of the category, PREDICTION comes from the Barrier var)
// ---------------------------------------------------------------------------

interface HeadSpec {
    comment: string;
    variables: Array<[id: string, name: string]>;
    initVars: Array<{ id: string; name: string; value: number; blockId: string }>;
    tradeType: string;
    prediction: 'variable' | 'none';
}

const buildHead = (spec: HeadSpec): string => {
    const variables = spec.variables.map(([id, name]) => `<variable id="${id}">${name}</variable>`).join('');
    const predictionValue =
        spec.prediction === 'variable'
            ? `<value name="PREDICTION"><block type="variables_get" id="b_pred_var"><field name="VAR" id="v_barrier">Barrier</field></block></value>`
            : '';

    return `<xml xmlns="http://www.w3.org/1999/xhtml" is_dbot="true" collection="false"><!-- ${spec.comment} --><variables>${variables}</variables><block type="trade_definition" id="b_trade_def" deletable="false" x="0" y="0"><statement name="TRADE_OPTIONS"><block type="trade_definition_market" id="b_market" deletable="false" movable="false"><field name="MARKET_LIST">synthetic_index</field><field name="SUBMARKET_LIST">random_index</field><field name="SYMBOL_LIST">1HZ100V</field><next><block type="trade_definition_tradetype" id="b_tradetype" deletable="false" movable="false"><field name="TRADETYPECAT_LIST">digits</field><field name="TRADETYPE_LIST">${spec.tradeType}</field><next><block type="trade_definition_contracttype" id="b_contracttype" deletable="false" movable="false"><field name="TYPE_LIST">both</field><next><block type="trade_definition_candleinterval" id="b_candle" deletable="false" movable="false"><field name="CANDLEINTERVAL_LIST">60</field><next><block type="trade_definition_restartbuysell" id="b_restart_bs" deletable="false" movable="false"><field name="TIME_MACHINE_ENABLED">FALSE</field><next><block type="trade_definition_restartonerror" id="b_restart_err" deletable="false" movable="false"><field name="RESTARTONERROR">TRUE</field></block></next></block></next></block></next></block></next></block></next></block></statement><statement name="INITIALIZATION">${variablesSetChain(
        spec.initVars
    )}</statement><statement name="SUBMARKET"><block type="trade_definition_tradeoptions" id="b_options"><mutation has_first_barrier="false" has_second_barrier="false" has_prediction="${
        spec.prediction === 'variable'
    }"></mutation><field name="DURATIONTYPE_LIST">t</field><field name="CURRENCY_LIST">USD</field><value name="DURATION"><shadow type="math_number_positive"><field name="NUM">1</field></shadow></value><value name="AMOUNT"><block type="variables_get" id="b_amount_var"><field name="VAR" id="v_stake">Stake</field></block></value>${predictionValue}</block></statement></block>`;
};

const beforeBlockXml = (stack: string): string =>
    `<block type="before_purchase" id="b_before" deletable="false" x="0" y="576"><statement name="BEFOREPURCHASE_STACK">${stack}</statement></block>`;

const afterBlockXml = (stack: string): string =>
    `<block type="after_purchase" id="b_after" deletable="false" x="720" y="248"><statement name="AFTERPURCHASE_STACK">${stack}</statement></block>`;

// ---------------------------------------------------------------------------
// Shared Over/Under 3-run sequence
// ---------------------------------------------------------------------------

const overUnderVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'BaseStake'],
    ['v_rec1', 'RecoveryStake1'],
    ['v_rec2', 'RecoveryStake2'],
    ['v_prevtotal', 'PrevTotal'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_barrier', 'Barrier'],
    ['v_nextover', 'NextIsOver'],
    ['v_lowstreak', 'LowStreak'],
    ['v_highstreak', 'HighStreak'],
    ['v_digit', 'Digit'],
    ['v_attempt', 'Attempt'],
];

const overUnderInitVars = (barrier: number) => [
    { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
    { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
    { id: 'v_rec1', name: 'RecoveryStake1', value: 2, blockId: 'b_init_rec1' },
    { id: 'v_rec2', name: 'RecoveryStake2', value: 4, blockId: 'b_init_rec2' },
    { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
    { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
    { id: 'v_sl', name: 'StopLoss', value: 7, blockId: 'b_init_sl' },
    { id: 'v_barrier', name: 'Barrier', value: barrier, blockId: 'b_init_barrier' },
    { id: 'v_nextover', name: 'NextIsOver', value: 1, blockId: 'b_init_nextover' },
    { id: 'v_lowstreak', name: 'LowStreak', value: 0, blockId: 'b_init_lowstreak' },
    { id: 'v_highstreak', name: 'HighStreak', value: 0, blockId: 'b_init_highstreak' },
    { id: 'v_digit', name: 'Digit', value: 0, blockId: 'b_init_digit' },
    { id: 'v_attempt', name: 'Attempt', value: 0, blockId: 'b_init_attempt' },
];

/**
 * Before-purchase decision: Attempt 0 waits for the analysed signal streak;
 * Attempts 1–2 (recovery runs) buy the same side immediately — no
 * re-analysis, no cooldown — so the 3 runs fire back-to-back.
 */
const sequenceDecisionXml = (
    prefix: string,
    overStreak: [string, string],
    underStreak: [string, string]
): string => {
    const signalBranch = ifXml(
        `${prefix}_if_signal_side`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp_signal_side`),
        ifXml(
            `${prefix}_if_over_streak`,
            gteVarXml(overStreak[0], overStreak[1], 3, `${prefix}_cmp_over_streak`),
            purchaseXml('DIGITOVER', `${prefix}_buy_over`)
        ),
        ifXml(
            `${prefix}_if_under_streak`,
            gteVarXml(underStreak[0], underStreak[1], 3, `${prefix}_cmp_under_streak`),
            purchaseXml('DIGITUNDER', `${prefix}_buy_under`)
        )
    );

    const recoveryBranch = ifXml(
        `${prefix}_if_recovery_side`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp_recovery_side`),
        purchaseXml('DIGITOVER', `${prefix}_buy_recovery_over`),
        purchaseXml('DIGITUNDER', `${prefix}_buy_recovery_under`)
    );

    return ifXml(
        `${prefix}_if_attempt0`,
        eqVarXml('v_attempt', 'Attempt', 0, `${prefix}_cmp_attempt0`),
        signalBranch,
        recoveryBranch
    );
};

const buildOverUnderBefore = (prefix: string, overStreak: [string, string], underStreak: [string, string]): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            digitSnapshotXml('b_snapshot_digit'),
            lowBandCounterXml('b_cnt'),
            highBandCounterXml('b_cnt'),
            sequenceDecisionXml(prefix, overStreak, underStreak),
        ])
    );

/** After-purchase: count the exit digit once, then advance/end the sequence (win or third loss resets to a fresh signal). */
const buildOverUnderAfter = (
    overBarrier: number,
    underBarrier: number,
    overStreak: [string, string],
    underStreak: [string, string]
): string => {
    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        advanceSequenceXml('b_advance', overBarrier, underBarrier, overStreak, underStreak),
        endSequenceXml('b_win_end', overBarrier, underBarrier, overStreak, underStreak)
    );

    return afterBlockXml(
        chainXml([
            digitSnapshotXml('b_after_digit'),
            lowBandCounterXml('b_after_cnt'),
            highBandCounterXml('b_after_cnt'),
            transition,
            limitsGuardXml(),
        ])
    );
};

// ---------------------------------------------------------------------------
// Rebound-60 (signal: Over 3 / Under 6 reversion; recovery: Over 5 / Under 4)
// ---------------------------------------------------------------------------

const REBOUND_COMMENT =
    'Rebound-60: simple 3-run reversion bot, Volatility 100 (1s) 1-tick Digit Over/Under. SPEED: before-purchase reads last_digit ONCE per tick into Digit and every streak comparison reuses that variable (no repeated getLastDigit API calls), so analysis and purchase run back-to-back on each tick with no cooldowns. ANALYSIS (once per sequence): LowStreak/HighStreak count consecutive digits 0-2 / 7-9. After a sequence ends, the next primary is preset from the streak state: LowStreak>=3 presets Digit Over 3 (NextIsOver=1, Barrier=3), HighStreak>=3 presets Digit Under 6 (Barrier=6); with no live streak the previous side is kept at its primary barrier. Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset side only when its signal streak reaches 3, at BaseStake. A loss advances Attempt 0->1 with RecoveryStake1 (default $2 = x2 BaseStake) and presets the high-payout recovery tier Over 5 / Under 4 (Barrier 5/4, same side); a second loss advances 1->2 with RecoveryStake2 (default $4 = x2 again), same recovery tier. Attempt>=1 buys immediately every tick — no streak check, no cooldown. Any win ends the sequence (Attempt=0, Stake=BaseStake, next primary preset); a third straight loss also ends it and resets. Max loss of one full sequence at defaults: 1+2+4=$7, matched by the default StopLoss -$7 (TakeProfit +$3). All stakes (BaseStake $1 / RecoveryStake1 $2 / RecoveryStake2 $4), TP/SL and the initial Barrier are editable in Run-once-at-start — set the recovery stakes to any x2 ladder you want. Base probabilities on independent uniform digits: primary Over 3/Under 6 = 60%, recovery Over 5/Under 4 = 40% with a high payout; the streak gate times the signal only. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildReboundHead = (): string =>
    buildHead({
        comment: REBOUND_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initVars: overUnderInitVars(3),
    });

const buildReboundBefore = (): string =>
    buildOverUnderBefore('b_rebound_buy', ['v_lowstreak', 'LowStreak'], ['v_highstreak', 'HighStreak']);

const buildReboundAfter = (): string =>
    buildOverUnderAfter(3, 6, ['v_lowstreak', 'LowStreak'], ['v_highstreak', 'HighStreak']);

// ---------------------------------------------------------------------------
// Momentum-70 (signal: Over 2 / Under 7 trend; recovery: Over 5 / Under 4)
// ---------------------------------------------------------------------------

const MOMENTUM_COMMENT =
    'Momentum-70: simple 3-run trend bot, Volatility 100 (1s) 1-tick Digit Over/Under. SPEED: before-purchase reads last_digit ONCE per tick into Digit and every streak comparison reuses that variable (no repeated getLastDigit API calls), so analysis and purchase run back-to-back on each tick with no cooldowns. ANALYSIS (once per sequence): HighStreak/LowStreak count consecutive digits 7-9 / 0-2. After a sequence ends, the next primary is preset from the streak state: HighStreak>=3 presets Digit Over 2 (NextIsOver=1, Barrier=2), LowStreak>=3 presets Digit Under 7 (Barrier=7); with no live streak the previous side is kept at its primary barrier. Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset side only when its trend streak reaches 3, at BaseStake. A loss advances Attempt 0->1 with RecoveryStake1 (default $2 = x2 BaseStake) and presets the high-payout recovery tier Over 5 / Under 4 (Barrier 5/4, same side); a second loss advances 1->2 with RecoveryStake2 (default $4 = x2 again), same recovery tier. Attempt>=1 buys immediately every tick — no streak check, no cooldown. Any win ends the sequence (Attempt=0, Stake=BaseStake, next primary preset); a third straight loss also ends it and resets. Max loss of one full sequence at defaults: 1+2+4=$7, matched by the default StopLoss -$7 (TakeProfit +$3). All stakes (BaseStake $1 / RecoveryStake1 $2 / RecoveryStake2 $4), TP/SL and the initial Barrier are editable in Run-once-at-start — set the recovery stakes to any x2 ladder you want. Base probabilities on independent uniform digits: primary Over 2/Under 7 = 70%, recovery Over 5/Under 4 = 40% with a high payout; the streak gate times the signal only. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildMomentumHead = (): string =>
    buildHead({
        comment: MOMENTUM_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initVars: overUnderInitVars(2),
    });

const buildMomentumBefore = (): string =>
    buildOverUnderBefore('b_momentum_buy', ['v_highstreak', 'HighStreak'], ['v_lowstreak', 'LowStreak']);

const buildMomentumAfter = (): string =>
    buildOverUnderAfter(2, 7, ['v_highstreak', 'HighStreak'], ['v_lowstreak', 'LowStreak']);

// ---------------------------------------------------------------------------
// ParityPulse-50 (signal: counter-parity after a 4-streak; recovery: same parity x2)
// ---------------------------------------------------------------------------

const PARITYPULSE_COMMENT =
    'ParityPulse-50: simple 3-run counter-parity bot, Volatility 100 (1s) 1-tick Digit Even/Odd. SPEED: before-purchase reads last_digit ONCE per tick into Digit; EvenStreak/OddStreak reuse that variable (parity via Digit mod 2), so analysis and purchase run back-to-back on each tick with no cooldowns. ANALYSIS (once per sequence): after 4 consecutive evens the signal contract is Digit Odd; after 4 consecutive odds it is Digit Even. The chosen parity is stored in NextIsEven when the signal fires. THE 3 RUNS (no re-analysis): Attempt 0 buys the signal parity at BaseStake. A loss advances Attempt 0->1 with RecoveryStake1 (default $2 = x2 BaseStake) on the SAME high-payout parity contract; a second loss advances 1->2 with RecoveryStake2 (default $4 = x2 again), same contract. Attempt>=1 buys immediately every tick by NextIsEven — no streak check, no cooldown. Any win ends the sequence (Attempt=0, Stake=BaseStake, fresh signal required); a third straight loss also ends it and resets. Max loss of one full sequence at defaults: 1+2+4=$7, matched by the default StopLoss -$7 (TakeProfit +$3). All stakes (BaseStake $1 / RecoveryStake1 $2 / RecoveryStake2 $4) and TP/SL are editable in Run-once-at-start — set the recovery stakes to any x2 ladder you want. Base probability of Digit Even/Odd on independent uniform digits is 50% with a high payout tier, so one recovery win at x2/x4 covers the earlier losses in the sequence; the streak gate times the signal only. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildParityPulseHead = (): string =>
    buildHead({
        comment: PARITYPULSE_COMMENT,
        tradeType: 'evenodd',
        prediction: 'none',
        variables: [
            ['v_stake', 'Stake'],
            ['v_base', 'BaseStake'],
            ['v_rec1', 'RecoveryStake1'],
            ['v_rec2', 'RecoveryStake2'],
            ['v_prevtotal', 'PrevTotal'],
            ['v_tp', 'TakeProfit'],
            ['v_sl', 'StopLoss'],
            ['v_evenstreak', 'EvenStreak'],
            ['v_oddstreak', 'OddStreak'],
            ['v_digit', 'Digit'],
            ['v_attempt', 'Attempt'],
            ['v_nexteven', 'NextIsEven'],
        ],
        initVars: [
            { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
            { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
            { id: 'v_rec1', name: 'RecoveryStake1', value: 2, blockId: 'b_init_rec1' },
            { id: 'v_rec2', name: 'RecoveryStake2', value: 4, blockId: 'b_init_rec2' },
            { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
            { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
            { id: 'v_sl', name: 'StopLoss', value: 7, blockId: 'b_init_sl' },
            { id: 'v_evenstreak', name: 'EvenStreak', value: 0, blockId: 'b_init_evenstreak' },
            { id: 'v_oddstreak', name: 'OddStreak', value: 0, blockId: 'b_init_oddstreak' },
            { id: 'v_digit', name: 'Digit', value: 0, blockId: 'b_init_digit' },
            { id: 'v_attempt', name: 'Attempt', value: 0, blockId: 'b_init_attempt' },
            { id: 'v_nexteven', name: 'NextIsEven', value: 1, blockId: 'b_init_nexteven' },
        ],
    });

const buildParityPulseBefore = (): string => {
    // Signal (Attempt 0): choose the counter-parity from the live streaks and
    // remember it in NextIsEven so recovery runs need no re-analysis.
    const signalBranch = ifXml(
        'b_parity_if_even_streak',
        gteVarXml('v_evenstreak', 'EvenStreak', 4, 'b_parity_cmp_even_streak'),
        chainXml([
            setConstXml('b_parity_sig_odd_set', 'v_nexteven', 'NextIsEven', 0),
            purchaseXml('DIGITODD', 'b_parity_buy_odd'),
        ]),
        ifXml(
            'b_parity_if_odd_streak',
            gteVarXml('v_oddstreak', 'OddStreak', 4, 'b_parity_cmp_odd_streak'),
            chainXml([
                setConstXml('b_parity_sig_even_set', 'v_nexteven', 'NextIsEven', 1),
                purchaseXml('DIGITEVEN', 'b_parity_buy_even'),
            ])
        )
    );

    // Recovery runs (Attempt 1-2): same parity contract, immediately, no streak check.
    const recoveryBranch = ifXml(
        'b_parity_if_recovery_side',
        eqVarXml('v_nexteven', 'NextIsEven', 1, 'b_parity_cmp_recovery_side'),
        purchaseXml('DIGITEVEN', 'b_parity_buy_recovery_even'),
        purchaseXml('DIGITODD', 'b_parity_buy_recovery_odd')
    );

    const decision = ifXml(
        'b_parity_if_attempt0',
        eqVarXml('v_attempt', 'Attempt', 0, 'b_parity_cmp_attempt0'),
        signalBranch,
        recoveryBranch
    );

    return beforeBlockXml(
        chainXml([
            snapshotXml(),
            digitSnapshotXml('b_snapshot_digit'),
            evenStreakCounterXml('b_cnt'),
            oddStreakCounterXml('b_cnt'),
            decision,
        ])
    );
};

const buildParityPulseAfter = (): string => {
    const endSequence = (prefix: string): string =>
        chainXml([
            setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
            setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        ]);

    const advance = ifXml(
        'b_advance_if_attempt0',
        eqVarXml('v_attempt', 'Attempt', 0, 'b_advance_cmp_attempt0'),
        chainXml([
            setConstXml('b_rec1_attempt', 'v_attempt', 'Attempt', 1),
            setVarXml('b_rec1_stake', 'v_stake', 'Stake', varGetXml('v_rec1', 'RecoveryStake1')),
        ]),
        ifXml(
            'b_advance_if_attempt1',
            eqVarXml('v_attempt', 'Attempt', 1, 'b_advance_cmp_attempt1'),
            chainXml([
                setConstXml('b_rec2_attempt', 'v_attempt', 'Attempt', 2),
                setVarXml('b_rec2_stake', 'v_stake', 'Stake', varGetXml('v_rec2', 'RecoveryStake2')),
            ]),
            endSequence('b_bust_end')
        )
    );

    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), advance, endSequence('b_win_end'));

    return afterBlockXml(
        chainXml([
            digitSnapshotXml('b_after_digit'),
            evenStreakCounterXml('b_after_cnt'),
            oddStreakCounterXml('b_after_cnt'),
            transition,
            limitsGuardXml(),
        ])
    );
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
