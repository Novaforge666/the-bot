export type FreeBotKind = 'sentinel' | 'bastion' | 'pendulum' | 'weaver';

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
        kind: 'sentinel',
        glyph: '⬢',
        name: 'Sentinel-90',
        epithet: 'The 90% Shell',
        description:
            'Analysis: a 90%-probability shell plus contract-switch recovery on Volatility 100 (1s). Primary leg buys Digit Over 0 / Under 9 (alternating sides) only when the last digit is 3–7 and no 0/9 printed in the last 2 ticks. A primary loss switches contract class instead of doubling: Recovery 1 buys Digit Over 3 / Under 6 at RecoveryStake1 ($2), Recovery 2 buys Digit Over 2 / Under 7 at RecoveryStake2 ($8.86). Any win completes the cycle and resets to BaseStake; three straight losses bust the cycle, cool down 25 ticks, and reset. Simulated cycle completion 98.8% at example payouts (Over 0 +10%, Over 3 +55%, Over 2 +35%) — the barrier and next contract are preset per leg in after-purchase, and every stake lives in Run-once-at-start. Stops at +$3 / −$12 overall. Demo-test first: past ticks do not change the 90/60/70 base probabilities on independent digits.',
        fileName: 'sentinel90_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'sentinel',
    },
    {
        kind: 'bastion',
        glyph: '⬣',
        name: 'Bastion-90',
        epithet: 'The Flat Shell',
        description:
            'Analysis: the safest of the four — a flat 90%-probability shell with NO recovery ladder. Buys Digit Over 0 / Under 9 (alternating sides) on Volatility 100 (1s) only when the last digit is 4–6 and no 0/9 printed in the last 3 ticks. A loss simply resets to BaseStake, flips to the other shell side and cools down 10 ticks; max loss per trade is the stake itself, so there is no martingale tail. Wins and losses both just continue at $1. Stops at +$2 / −$5 overall. Raw win probability 90% per trade; demo-test first.',
        fileName: 'bastion90_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'bastion',
    },
    {
        kind: 'pendulum',
        glyph: '◐',
        name: 'Pendulum-70',
        epithet: 'The Band Balancer',
        description:
            'Analysis: band mean-reversion on Volatility 100 (1s). After each settlement it presets the side against the exit band — exit digit 0–2 presets Digit Over 2 next, exit 7–9 presets Digit Under 7 (70% base probability) — then buys only after 2 consecutive digits in the losing band (≤2 for Over, ≥7 for Under). Recovery switches contract class: Over 3 / Under 6 at RecoveryStake1 ($2), then Over 1 / Under 8 at RecoveryStake2 ($14.09). Any win resets and re-presets from the new exit digit; three straight losses bust the cycle, cool down 25 ticks, and reset. Simulated cycle completion 97.6% at example payouts (Over 2 +35%, Over 3 +55%, Over 1 +22% assumed) — demo-test first.',
        fileName: 'pendulum70_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER / DIGITUNDER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'pendulum',
    },
    {
        kind: 'weaver',
        glyph: '⇄',
        name: 'Weaver-50',
        epithet: 'The Parity Loom',
        description:
            'Analysis: parity streaks on Volatility 100 (1s). It presets the opposite parity to each settlement’s exit digit, then waits for 3 consecutive digits of the preset parity (EvenStreak / OddStreak counters) before buying Digit Even / Digit Odd (50% base probability, ~85% payout at example pricing). Recovery stays on parity with payout-sized stakes: RecoveryStake1 $2.18, then RecoveryStake2 $4.74, then RecoveryStake3 $10.32. Any win resets and re-presets from the new exit digit; four straight losses bust the cycle, cool down 25 ticks, and reset. Simulated cycle completion 93.8% at an 85% payout — demo-test first; this one trades least often and needs the largest buffer (stop-loss −$20).',
        fileName: 'weaver50_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITEVEN / DIGITODD',
        tradeTypeCategory: 'digits',
        tradeType: 'evenodd',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'weaver',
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

const logicXml = (op: 'AND' | 'OR', a: string, b: string, id: string): string =>
    `<block type="logic_operation" id="${id}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;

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

const digitCompareXml = (op: string, digit: number, id: string): string =>
    compareXml(op, '<block type="last_digit"></block>', numXml(digit), id);

/** Digits with the given parity as an OR chain (no modulo block is registered). */
const parityConditionXml = (prefix: string, digits: number[]): string =>
    digits.reduce<string>((acc, digit, index) => {
        const eq = digitCompareXml('EQ', digit, `${prefix}_eq_${digit}`);
        return acc
            ? `<block type="logic_operation" id="${prefix}_or_${index}"><field name="OP">OR</field><value name="A">${acc}</value><value name="B">${eq}</value></block>`
            : eq;
    }, '');

const evenDigitConditionXml = (prefix: string): string => parityConditionXml(prefix, [0, 2, 4, 6, 8]);

const oddDigitConditionXml = (prefix: string): string => parityConditionXml(prefix, [1, 3, 5, 7, 9]);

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
// Shared before-purchase fragments
// ---------------------------------------------------------------------------

/** Ticks since the last 0 or 9 printed (Sentinel/Bastion shell gate). */
const extremeCounterXml = (): string =>
    ifXml(
        'b_if_extreme',
        logicXml('OR', digitCompareXml('EQ', 0, 'b_cmp_d0'), digitCompareXml('EQ', 9, 'b_cmp_d9'), 'b_extreme_or'),
        setConstXml('b_since_reset', 'v_sinceext', 'TicksSinceExtreme', 0),
        changeXml('b_since_inc', 'v_sinceext', 'TicksSinceExtreme', 1)
    );

const cooldownTickXml = (): string =>
    ifXml(
        'b_if_cooldown',
        compareXml('GT', varGetXml('v_cooldown', 'Cooldown'), numXml(0), 'b_cmp_cooldown_gt'),
        changeXml('b_cooldown_dec', 'v_cooldown', 'Cooldown', -1)
    );

/** Consecutive-tick streak counter: +1 while the condition holds on last_digit, else reset to 0. */
const streakCounterXml = (prefix: string, varId: string, varName: string, conditionXml: string): string =>
    ifXml(
        `${prefix}_if`,
        conditionXml,
        changeXml(`${prefix}_inc`, varId, varName, 1),
        setConstXml(`${prefix}_reset`, varId, varName, 0)
    );

const overUnderPurchaseXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        purchaseXml('DIGITOVER', `${prefix}_over`),
        purchaseXml('DIGITUNDER', `${prefix}_under`)
    );

const parityPurchaseXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nexteven', 'NextIsEven', 1, `${prefix}_cmp`),
        purchaseXml('DIGITEVEN', `${prefix}_even`),
        purchaseXml('DIGITODD', `${prefix}_odd`)
    );

// ---------------------------------------------------------------------------
// Shared after-purchase fragments
// ---------------------------------------------------------------------------

const lostConditionXml = (id: string): string =>
    compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'PrevTotal'), id);

/** Toggle the shell side for the next primary: Over 0 (barrier 0) <-> Under 9 (barrier 9). */
const togglePrimaryXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        chainXml([
            setConstXml(`${prefix}_off`, 'v_nextover', 'NextIsOver', 0),
            setConstXml(`${prefix}_barrier9`, 'v_barrier', 'Barrier', 9),
        ]),
        chainXml([
            setConstXml(`${prefix}_on`, 'v_nextover', 'NextIsOver', 1),
            setConstXml(`${prefix}_barrier0`, 'v_barrier', 'Barrier', 0),
        ])
    );

/** Preset the recovery barrier for the side that just lost: Over keeps Over, Under keeps Under. */
const presetRecoveryBarrierXml = (prefix: string, overBarrier: number, underBarrier: number): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        setConstXml(`${prefix}_over`, 'v_barrier', 'Barrier', overBarrier),
        setConstXml(`${prefix}_under`, 'v_barrier', 'Barrier', underBarrier)
    );

/** Reset to a fresh primary cycle (level 0, base stake) with the next primary preset as a flat trailing chain element. */
const resetCycleXml = (prefix: string, presetXml: string, trailingXml?: string): string =>
    chainXml([
        setConstXml(`${prefix}_level`, 'v_level', 'RecoveryLevel', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        presetXml,
        ...(trailingXml ? [trailingXml] : []),
    ]);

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
// Sentinel-90 (90% shell + contract-switch recovery)
// ---------------------------------------------------------------------------

const SENTINEL_COMMENT =
    'Sentinel-90: Volatility 100 (1s) 1-tick digit shell + contract-switch recovery. Analysis: the primary leg buys Digit Over 0 / Digit Under 9 (90% base probability, alternating sides preset in after-purchase) only when the last digit is 3-7, no 0/9 printed in the last 2 ticks (TicksSinceExtreme >= 2), and Cooldown is 0. Recovery: a primary loss presets Barrier 3 (Over) / 6 (Under) with RecoveryStake1; a second loss presets Barrier 2 (Over) / 7 (Under) with RecoveryStake2; any win completes the cycle and resets level, stake and the alternating primary side. Three straight losses bust the cycle: reset to base, Cooldown 25 ticks. The Barrier variable feeds PREDICTION and is preset in after-purchase for the next cycle, because trade options are evaluated at cycle start. All stakes and limits (+$3 TP / -$12 SL) are editable in Run-once-at-start. Base probabilities on independent uniform digits: primary 90%, recovery legs 60% then 70%; filters gate timing only.';

const buildSentinelHead = (): string =>
    buildHead({
        comment: SENTINEL_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: [
            ['v_stake', 'Stake'],
            ['v_base', 'BaseStake'],
            ['v_rec1', 'RecoveryStake1'],
            ['v_rec2', 'RecoveryStake2'],
            ['v_prevtotal', 'PrevTotal'],
            ['v_tp', 'TakeProfit'],
            ['v_sl', 'StopLoss'],
            ['v_level', 'RecoveryLevel'],
            ['v_barrier', 'Barrier'],
            ['v_nextover', 'NextIsOver'],
            ['v_sinceext', 'TicksSinceExtreme'],
            ['v_cooldown', 'Cooldown'],
        ],
        initVars: [
            { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
            { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
            { id: 'v_rec1', name: 'RecoveryStake1', value: 2, blockId: 'b_init_rec1' },
            { id: 'v_rec2', name: 'RecoveryStake2', value: 8.86, blockId: 'b_init_rec2' },
            { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
            { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
            { id: 'v_sl', name: 'StopLoss', value: 12, blockId: 'b_init_sl' },
            { id: 'v_level', name: 'RecoveryLevel', value: 0, blockId: 'b_init_level' },
            { id: 'v_barrier', name: 'Barrier', value: 0, blockId: 'b_init_barrier' },
            { id: 'v_nextover', name: 'NextIsOver', value: 1, blockId: 'b_init_nextover' },
            { id: 'v_sinceext', name: 'TicksSinceExtreme', value: 0, blockId: 'b_init_sinceext' },
            { id: 'v_cooldown', name: 'Cooldown', value: 0, blockId: 'b_init_cooldown' },
        ],
    });

const buildSentinelBefore = (): string => {
    const primaryGate = logicXml(
        'AND',
        logicXml(
            'AND',
            eqVarXml('v_level', 'RecoveryLevel', 0, 'b_cmp_gate_level'),
            eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_gate_cooldown'),
            'b_gate_and_1'
        ),
        logicXml(
            'AND',
            gteVarXml('v_sinceext', 'TicksSinceExtreme', 2, 'b_cmp_gate_since'),
            logicXml(
                'AND',
                digitCompareXml('GTE', 3, 'b_cmp_gate_low'),
                digitCompareXml('LTE', 7, 'b_cmp_gate_high'),
                'b_gate_and_3'
            ),
            'b_gate_and_2'
        ),
        'b_gate_and_0'
    );

    const recoveryGate = logicXml(
        'AND',
        gteVarXml('v_level', 'RecoveryLevel', 1, 'b_cmp_rec_level'),
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_rec_cooldown'),
        'b_rec_and'
    );

    const decision = ifXml(
        'b_if_enter',
        primaryGate,
        overUnderPurchaseXml('b_primary'),
        ifXml('b_if_recovery', recoveryGate, overUnderPurchaseXml('b_recovery'))
    );

    return beforeBlockXml(chainXml([snapshotXml(), extremeCounterXml(), cooldownTickXml(), decision]));
};

const buildSentinelAfter = (): string => {
    const level0Loss = chainXml([
        setConstXml('b_rec1_level', 'v_level', 'RecoveryLevel', 1),
        setVarXml('b_rec1_stake', 'v_stake', 'Stake', varGetXml('v_rec1', 'RecoveryStake1')),
        presetRecoveryBarrierXml('b_rec1_barrier', 3, 6),
    ]);

    const level1Loss = chainXml([
        setConstXml('b_rec2_level', 'v_level', 'RecoveryLevel', 2),
        setVarXml('b_rec2_stake', 'v_stake', 'Stake', varGetXml('v_rec2', 'RecoveryStake2')),
        presetRecoveryBarrierXml('b_rec2_barrier', 2, 7),
    ]);

    const bustLoss = resetCycleXml(
        'b_bust_reset',
        togglePrimaryXml('b_bust_reset_toggle'),
        setConstXml('b_bust_cooldown', 'v_cooldown', 'Cooldown', 25)
    );

    const lossHandling = ifXml(
        'b_after_level0_if',
        eqVarXml('v_level', 'RecoveryLevel', 0, 'b_after_cmp_level0'),
        level0Loss,
        ifXml('b_after_level1_if', eqVarXml('v_level', 'RecoveryLevel', 1, 'b_after_cmp_level1'), level1Loss, bustLoss)
    );

    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        lossHandling,
        resetCycleXml('b_win_reset', togglePrimaryXml('b_win_reset_toggle'))
    );

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Bastion-90 (flat 90% shell, no recovery ladder)
// ---------------------------------------------------------------------------

const BASTION_COMMENT =
    'Bastion-90: Volatility 100 (1s) 1-tick flat shell, NO recovery ladder. Analysis: buys Digit Over 0 / Digit Under 9 (90% base probability, alternating sides preset in after-purchase) only when the last digit is 4-6, no 0/9 printed in the last 3 ticks (TicksSinceExtreme >= 3), and Cooldown is 0. A win or a loss both reset Stake to BaseStake and flip the shell side; a loss also sets Cooldown 10 ticks. Max loss per trade is the stake itself. Limits (+$2 TP / -$5 SL) in Run-once-at-start.';

const buildBastionHead = (): string =>
    buildHead({
        comment: BASTION_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: [
            ['v_stake', 'Stake'],
            ['v_base', 'BaseStake'],
            ['v_prevtotal', 'PrevTotal'],
            ['v_tp', 'TakeProfit'],
            ['v_sl', 'StopLoss'],
            ['v_barrier', 'Barrier'],
            ['v_nextover', 'NextIsOver'],
            ['v_sinceext', 'TicksSinceExtreme'],
            ['v_cooldown', 'Cooldown'],
        ],
        initVars: [
            { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
            { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
            { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
            { id: 'v_tp', name: 'TakeProfit', value: 2, blockId: 'b_init_tp' },
            { id: 'v_sl', name: 'StopLoss', value: 5, blockId: 'b_init_sl' },
            { id: 'v_barrier', name: 'Barrier', value: 0, blockId: 'b_init_barrier' },
            { id: 'v_nextover', name: 'NextIsOver', value: 1, blockId: 'b_init_nextover' },
            { id: 'v_sinceext', name: 'TicksSinceExtreme', value: 0, blockId: 'b_init_sinceext' },
            { id: 'v_cooldown', name: 'Cooldown', value: 0, blockId: 'b_init_cooldown' },
        ],
    });

const buildBastionBefore = (): string => {
    const gate = logicXml(
        'AND',
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_gate_cooldown'),
        logicXml(
            'AND',
            gteVarXml('v_sinceext', 'TicksSinceExtreme', 3, 'b_cmp_gate_since'),
            logicXml(
                'AND',
                digitCompareXml('GTE', 4, 'b_cmp_gate_low'),
                digitCompareXml('LTE', 6, 'b_cmp_gate_high'),
                'b_gate_and_2'
            ),
            'b_gate_and_1'
        ),
        'b_gate_and_0'
    );

    const decision = ifXml('b_if_enter', gate, overUnderPurchaseXml('b_primary'));

    return beforeBlockXml(chainXml([snapshotXml(), extremeCounterXml(), cooldownTickXml(), decision]));
};

const buildBastionAfter = (): string => {
    const winReset = chainXml([
        setVarXml('b_win_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        togglePrimaryXml('b_win_toggle'),
    ]);

    const lossReset = chainXml([
        setVarXml('b_loss_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        togglePrimaryXml('b_loss_toggle'),
        setConstXml('b_loss_cooldown', 'v_cooldown', 'Cooldown', 10),
    ]);

    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), lossReset, winReset);

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Pendulum-70 (band mean-reversion + contract-switch recovery)
// ---------------------------------------------------------------------------

const PENDULUM_COMMENT =
    'Pendulum-70: Volatility 100 (1s) 1-tick band mean-reversion. Analysis: after each settlement the next side is preset against the exit digit band (last_digit in after-purchase): exit 0-2 presets Digit Over 2 (NextIsOver=1, Barrier=2), exit 7-9 presets Digit Under 7 (Barrier=7), exit 3-6 keeps the previous preset. The primary buys only after 2 consecutive digits in the losing band (LowStreak>=2 for Over, HighStreak>=7 digit for Under). Recovery: a primary loss presets Barrier 3 (Over) / 6 (Under) with RecoveryStake1; a second loss presets Barrier 1 (Over) / 8 (Under) with RecoveryStake2; any win completes the cycle, resets level/stake and re-presets from the new exit digit. Three straight losses bust the cycle: reset, Cooldown 25 ticks. Barrier feeds PREDICTION and is preset in after-purchase for the next cycle. Limits (+$3 TP / -$18 SL) in Run-once-at-start. Base probabilities: primary 70%, recovery legs 60% then 80%; filters gate timing only.';

const buildPendulumHead = (): string =>
    buildHead({
        comment: PENDULUM_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: [
            ['v_stake', 'Stake'],
            ['v_base', 'BaseStake'],
            ['v_rec1', 'RecoveryStake1'],
            ['v_rec2', 'RecoveryStake2'],
            ['v_prevtotal', 'PrevTotal'],
            ['v_tp', 'TakeProfit'],
            ['v_sl', 'StopLoss'],
            ['v_level', 'RecoveryLevel'],
            ['v_barrier', 'Barrier'],
            ['v_nextover', 'NextIsOver'],
            ['v_lowstreak', 'LowStreak'],
            ['v_highstreak', 'HighStreak'],
            ['v_cooldown', 'Cooldown'],
        ],
        initVars: [
            { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
            { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
            { id: 'v_rec1', name: 'RecoveryStake1', value: 2, blockId: 'b_init_rec1' },
            { id: 'v_rec2', name: 'RecoveryStake2', value: 14.09, blockId: 'b_init_rec2' },
            { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
            { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
            { id: 'v_sl', name: 'StopLoss', value: 18, blockId: 'b_init_sl' },
            { id: 'v_level', name: 'RecoveryLevel', value: 0, blockId: 'b_init_level' },
            { id: 'v_barrier', name: 'Barrier', value: 2, blockId: 'b_init_barrier' },
            { id: 'v_nextover', name: 'NextIsOver', value: 1, blockId: 'b_init_nextover' },
            { id: 'v_lowstreak', name: 'LowStreak', value: 0, blockId: 'b_init_lowstreak' },
            { id: 'v_highstreak', name: 'HighStreak', value: 0, blockId: 'b_init_highstreak' },
            { id: 'v_cooldown', name: 'Cooldown', value: 0, blockId: 'b_init_cooldown' },
        ],
    });

const buildPendulumBefore = (): string => {
    const lowCounter = streakCounterXml(
        'b_cnt_low',
        'v_lowstreak',
        'LowStreak',
        digitCompareXml('LTE', 2, 'b_cmp_low_band')
    );
    const highCounter = streakCounterXml(
        'b_cnt_high',
        'v_highstreak',
        'HighStreak',
        digitCompareXml('GTE', 7, 'b_cmp_high_band')
    );

    const primaryBranch = ifXml(
        'b_pend_side_if',
        eqVarXml('v_nextover', 'NextIsOver', 1, 'b_pend_side_cmp'),
        ifXml(
            'b_pend_low_if',
            gteVarXml('v_lowstreak', 'LowStreak', 2, 'b_pend_low_cmp'),
            purchaseXml('DIGITOVER', 'b_pend_buy_over')
        ),
        ifXml(
            'b_pend_high_if',
            gteVarXml('v_highstreak', 'HighStreak', 2, 'b_pend_high_cmp'),
            purchaseXml('DIGITUNDER', 'b_pend_buy_under')
        )
    );

    const primaryGate = logicXml(
        'AND',
        eqVarXml('v_level', 'RecoveryLevel', 0, 'b_cmp_gate_level'),
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_gate_cooldown'),
        'b_gate_and'
    );

    const recoveryGate = logicXml(
        'AND',
        gteVarXml('v_level', 'RecoveryLevel', 1, 'b_cmp_rec_level'),
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_rec_cooldown'),
        'b_rec_and'
    );

    const decision = ifXml(
        'b_if_enter',
        primaryGate,
        primaryBranch,
        ifXml('b_if_recovery', recoveryGate, overUnderPurchaseXml('b_recovery'))
    );

    return beforeBlockXml(chainXml([snapshotXml(), lowCounter, highCounter, cooldownTickXml(), decision]));
};

/** Preset the next primary side against the settlement exit band (last_digit in after-purchase). */
const bandPresetXml = (prefix: string, overBarrier: number, underBarrier: number): string =>
    ifXml(
        `${prefix}_if`,
        digitCompareXml('LTE', 2, `${prefix}_cmp_low`),
        chainXml([
            setConstXml(`${prefix}_next_over`, 'v_nextover', 'NextIsOver', 1),
            setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', overBarrier),
        ]),
        ifXml(
            `${prefix}_high_if`,
            digitCompareXml('GTE', 7, `${prefix}_cmp_high`),
            chainXml([
                setConstXml(`${prefix}_next_under`, 'v_nextover', 'NextIsOver', 0),
                setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', underBarrier),
            ])
        )
    );

const buildPendulumAfter = (): string => {
    const level0Loss = chainXml([
        setConstXml('b_rec1_level', 'v_level', 'RecoveryLevel', 1),
        setVarXml('b_rec1_stake', 'v_stake', 'Stake', varGetXml('v_rec1', 'RecoveryStake1')),
        presetRecoveryBarrierXml('b_rec1_barrier', 3, 6),
    ]);

    const level1Loss = chainXml([
        setConstXml('b_rec2_level', 'v_level', 'RecoveryLevel', 2),
        setVarXml('b_rec2_stake', 'v_stake', 'Stake', varGetXml('v_rec2', 'RecoveryStake2')),
        presetRecoveryBarrierXml('b_rec2_barrier', 1, 8),
    ]);

    const bustLoss = resetCycleXml(
        'b_bust_reset',
        bandPresetXml('b_bust_band', 2, 7),
        setConstXml('b_bust_cooldown', 'v_cooldown', 'Cooldown', 25)
    );

    const lossHandling = ifXml(
        'b_after_level0_if',
        eqVarXml('v_level', 'RecoveryLevel', 0, 'b_after_cmp_level0'),
        level0Loss,
        ifXml('b_after_level1_if', eqVarXml('v_level', 'RecoveryLevel', 1, 'b_after_cmp_level1'), level1Loss, bustLoss)
    );

    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        lossHandling,
        resetCycleXml('b_win_reset', bandPresetXml('b_win_band', 2, 7))
    );

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Weaver-50 (parity streaks + payout-sized parity recovery)
// ---------------------------------------------------------------------------

const WEAVER_COMMENT =
    'Weaver-50: Volatility 100 (1s) 1-tick parity bot. Analysis: after each settlement the preset parity flips to the opposite of the exit digit parity (NextIsEven=0 after an even exit, 1 after an odd exit, read via last_digit in after-purchase). The primary buys Digit Even / Digit Odd only after 3 consecutive digits of the preset parity (EvenStreak/OddStreak >= 3) and Cooldown 0. Recovery stays on the preset parity with payout-sized stakes RecoveryStake1, RecoveryStake2, RecoveryStake3; any win completes the cycle, resets level/stake and re-presets parity from the new exit digit. Four straight losses bust the cycle: reset, Cooldown 25 ticks. Limits (+$3 TP / -$20 SL) in Run-once-at-start. Base probability 50% per trade; filters gate timing only.';

const buildWeaverHead = (): string =>
    buildHead({
        comment: WEAVER_COMMENT,
        tradeType: 'evenodd',
        prediction: 'none',
        variables: [
            ['v_stake', 'Stake'],
            ['v_base', 'BaseStake'],
            ['v_rec1', 'RecoveryStake1'],
            ['v_rec2', 'RecoveryStake2'],
            ['v_rec3', 'RecoveryStake3'],
            ['v_prevtotal', 'PrevTotal'],
            ['v_tp', 'TakeProfit'],
            ['v_sl', 'StopLoss'],
            ['v_level', 'RecoveryLevel'],
            ['v_nexteven', 'NextIsEven'],
            ['v_evenstreak', 'EvenStreak'],
            ['v_oddstreak', 'OddStreak'],
            ['v_cooldown', 'Cooldown'],
        ],
        initVars: [
            { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
            { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
            { id: 'v_rec1', name: 'RecoveryStake1', value: 2.18, blockId: 'b_init_rec1' },
            { id: 'v_rec2', name: 'RecoveryStake2', value: 4.74, blockId: 'b_init_rec2' },
            { id: 'v_rec3', name: 'RecoveryStake3', value: 10.32, blockId: 'b_init_rec3' },
            { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
            { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
            { id: 'v_sl', name: 'StopLoss', value: 20, blockId: 'b_init_sl' },
            { id: 'v_level', name: 'RecoveryLevel', value: 0, blockId: 'b_init_level' },
            { id: 'v_nexteven', name: 'NextIsEven', value: 1, blockId: 'b_init_nexteven' },
            { id: 'v_evenstreak', name: 'EvenStreak', value: 0, blockId: 'b_init_evenstreak' },
            { id: 'v_oddstreak', name: 'OddStreak', value: 0, blockId: 'b_init_oddstreak' },
            { id: 'v_cooldown', name: 'Cooldown', value: 0, blockId: 'b_init_cooldown' },
        ],
    });

const buildWeaverBefore = (): string => {
    const evenCounter = streakCounterXml(
        'b_cnt_even',
        'v_evenstreak',
        'EvenStreak',
        evenDigitConditionXml('b_even_cond')
    );
    const oddCounter = streakCounterXml('b_cnt_odd', 'v_oddstreak', 'OddStreak', oddDigitConditionXml('b_odd_cond'));

    const primaryBranch = ifXml(
        'b_weave_side_if',
        eqVarXml('v_nexteven', 'NextIsEven', 1, 'b_weave_side_cmp'),
        ifXml(
            'b_weave_even_if',
            gteVarXml('v_evenstreak', 'EvenStreak', 3, 'b_weave_even_cmp'),
            purchaseXml('DIGITEVEN', 'b_weave_buy_even')
        ),
        ifXml(
            'b_weave_odd_if',
            gteVarXml('v_oddstreak', 'OddStreak', 3, 'b_weave_odd_cmp'),
            purchaseXml('DIGITODD', 'b_weave_buy_odd')
        )
    );

    const primaryGate = logicXml(
        'AND',
        eqVarXml('v_level', 'RecoveryLevel', 0, 'b_cmp_gate_level'),
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_gate_cooldown'),
        'b_gate_and'
    );

    const recoveryGate = logicXml(
        'AND',
        gteVarXml('v_level', 'RecoveryLevel', 1, 'b_cmp_rec_level'),
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_cmp_rec_cooldown'),
        'b_rec_and'
    );

    const decision = ifXml(
        'b_if_enter',
        primaryGate,
        primaryBranch,
        ifXml('b_if_recovery', recoveryGate, parityPurchaseXml('b_recovery'))
    );

    return beforeBlockXml(chainXml([snapshotXml(), evenCounter, oddCounter, cooldownTickXml(), decision]));
};

/** Preset next parity = opposite of the settlement exit digit's parity. */
const parityPresetXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        evenDigitConditionXml(`${prefix}_even`),
        setConstXml(`${prefix}_odd`, 'v_nexteven', 'NextIsEven', 0),
        setConstXml(`${prefix}_even_set`, 'v_nexteven', 'NextIsEven', 1)
    );

const buildWeaverAfter = (): string => {
    const level0Loss = chainXml([
        setConstXml('b_rec1_level', 'v_level', 'RecoveryLevel', 1),
        setVarXml('b_rec1_stake', 'v_stake', 'Stake', varGetXml('v_rec1', 'RecoveryStake1')),
    ]);

    const level1Loss = chainXml([
        setConstXml('b_rec2_level', 'v_level', 'RecoveryLevel', 2),
        setVarXml('b_rec2_stake', 'v_stake', 'Stake', varGetXml('v_rec2', 'RecoveryStake2')),
    ]);

    const level2Loss = chainXml([
        setConstXml('b_rec3_level', 'v_level', 'RecoveryLevel', 3),
        setVarXml('b_rec3_stake', 'v_stake', 'Stake', varGetXml('v_rec3', 'RecoveryStake3')),
    ]);

    const bustLoss = resetCycleXml(
        'b_bust_reset',
        parityPresetXml('b_bust_parity'),
        setConstXml('b_bust_cooldown', 'v_cooldown', 'Cooldown', 25)
    );

    // Nested level ladder: 0 -> 1 -> 2 -> 3 -> bust.
    const level2Handling = ifXml(
        'b_after_level2_if',
        eqVarXml('v_level', 'RecoveryLevel', 2, 'b_after_cmp_level2'),
        level2Loss,
        bustLoss
    );
    const level1Handling = ifXml(
        'b_after_level1_if',
        eqVarXml('v_level', 'RecoveryLevel', 1, 'b_after_cmp_level1'),
        level1Loss,
        level2Handling
    );
    const lossHandling = ifXml(
        'b_after_level0_if',
        eqVarXml('v_level', 'RecoveryLevel', 0, 'b_after_cmp_level0'),
        level0Loss,
        level1Handling
    );

    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        lossHandling,
        resetCycleXml('b_win_reset', parityPresetXml('b_win_parity'))
    );

    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

export function buildFreeBotXml(kind: FreeBotKind): string {
    switch (kind) {
        case 'bastion':
            return `${buildBastionHead()}${buildBastionBefore()}${DURING_PURCHASE_BLOCK}${buildBastionAfter()}</xml>`;
        case 'pendulum':
            return `${buildPendulumHead()}${buildPendulumBefore()}${DURING_PURCHASE_BLOCK}${buildPendulumAfter()}</xml>`;
        case 'weaver':
            return `${buildWeaverHead()}${buildWeaverBefore()}${DURING_PURCHASE_BLOCK}${buildWeaverAfter()}</xml>`;
        case 'sentinel':
        default:
            return `${buildSentinelHead()}${buildSentinelBefore()}${DURING_PURCHASE_BLOCK}${buildSentinelAfter()}</xml>`;
    }
}

/** Sentinel-90 XML (the library seed bot). */
export const SENTINEL_BOT_XML = buildFreeBotXml('sentinel');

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
