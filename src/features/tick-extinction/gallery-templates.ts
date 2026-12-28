export type FreeBotKind = 'sentinel';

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

/** Nest statement blocks into a `<next>` chain, first block outermost. */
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

const SENTINEL_COMMENT = `<!-- Sentinel-90: Volatility 100 (1s) 1-tick digit shell + contract-switch recovery. Analysis: the primary leg buys Digit Over 0 / Digit Under 9 (90% base probability, alternating sides preset in after-purchase) only when the last digit is 3-7, no 0/9 printed in the last 2 ticks (TicksSinceExtreme >= 2), and Cooldown is 0. Recovery: a primary loss presets Barrier 3 (Over) / 6 (Under) with RecoveryStake1; a second loss presets Barrier 2 (Over) / 7 (Under) with RecoveryStake2; any win completes the cycle and resets level, stake and the alternating primary side. Three straight losses bust the cycle: reset to base, Cooldown 25 ticks. The Barrier variable feeds PREDICTION and is preset in after-purchase for the next cycle, because trade options are evaluated at cycle start. All stakes and limits (+$3 TP / -$12 SL) are editable in Run-once-at-start. Base probabilities on independent uniform digits: primary 90%, recovery legs 60% then 70%; filters gate timing only. -->`;

/** Trade definition + Run-once-at-start settings. TYPE_LIST "both" lets purchase blocks choose DIGITOVER or DIGITUNDER; the single PREDICTION value comes from the Barrier variable. */
const buildSentinelHead = (): string => {
    const variables = [
        '<variable id="v_stake">Stake</variable>',
        '<variable id="v_base">BaseStake</variable>',
        '<variable id="v_rec1">RecoveryStake1</variable>',
        '<variable id="v_rec2">RecoveryStake2</variable>',
        '<variable id="v_prevtotal">PrevTotal</variable>',
        '<variable id="v_tp">TakeProfit</variable>',
        '<variable id="v_sl">StopLoss</variable>',
        '<variable id="v_level">RecoveryLevel</variable>',
        '<variable id="v_barrier">Barrier</variable>',
        '<variable id="v_nextover">NextIsOver</variable>',
        '<variable id="v_sinceext">TicksSinceExtreme</variable>',
        '<variable id="v_cooldown">Cooldown</variable>',
    ].join('');

    const initVars = [
        { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
        { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
        // Contract-switch recovery stakes (Run-once-at-start): sized for example payouts Over 3 +55% / Over 2 +35% so a recovery win repays the cycle loss + ~$0.10.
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
    ];

    return `<xml xmlns="http://www.w3.org/1999/xhtml" is_dbot="true" collection="false">${SENTINEL_COMMENT}<variables>${variables}</variables><block type="trade_definition" id="b_trade_def" deletable="false" x="0" y="0"><statement name="TRADE_OPTIONS"><block type="trade_definition_market" id="b_market" deletable="false" movable="false"><field name="MARKET_LIST">synthetic_index</field><field name="SUBMARKET_LIST">random_index</field><field name="SYMBOL_LIST">1HZ100V</field><next><block type="trade_definition_tradetype" id="b_tradetype" deletable="false" movable="false"><field name="TRADETYPECAT_LIST">digits</field><field name="TRADETYPE_LIST">overunder</field><next><block type="trade_definition_contracttype" id="b_contracttype" deletable="false" movable="false"><field name="TYPE_LIST">both</field><next><block type="trade_definition_candleinterval" id="b_candle" deletable="false" movable="false"><field name="CANDLEINTERVAL_LIST">60</field><next><block type="trade_definition_restartbuysell" id="b_restart_bs" deletable="false" movable="false"><field name="TIME_MACHINE_ENABLED">FALSE</field><next><block type="trade_definition_restartonerror" id="b_restart_err" deletable="false" movable="false"><field name="RESTARTONERROR">TRUE</field></block></next></block></next></block></next></block></next></block></next></block></statement><statement name="INITIALIZATION">${variablesSetChain(
        initVars
    )}</statement><statement name="SUBMARKET"><block type="trade_definition_tradeoptions" id="b_options"><mutation has_first_barrier="false" has_second_barrier="false" has_prediction="true"></mutation><field name="DURATIONTYPE_LIST">t</field><field name="CURRENCY_LIST">USD</field><value name="DURATION"><shadow type="math_number_positive"><field name="NUM">1</field></shadow></value><value name="AMOUNT"><block type="variables_get" id="b_amount_var"><field name="VAR" id="v_stake">Stake</field></block></value><value name="PREDICTION"><block type="variables_get" id="b_pred_var"><field name="VAR" id="v_barrier">Barrier</field></block></value></block></statement></block>`;
};

const overUnderPurchaseXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        purchaseXml('DIGITOVER', `${prefix}_over`),
        purchaseXml('DIGITUNDER', `${prefix}_under`)
    );

const buildSentinelBefore = (): string => {
    // Extreme spacing: ticks since the last 0 or 9 printed.
    const extremeCounter = ifXml(
        'b_if_extreme',
        logicXml('OR', digitCompareXml('EQ', 0, 'b_cmp_d0'), digitCompareXml('EQ', 9, 'b_cmp_d9'), 'b_extreme_or'),
        setConstXml('b_since_reset', 'v_sinceext', 'TicksSinceExtreme', 0),
        changeXml('b_since_inc', 'v_sinceext', 'TicksSinceExtreme', 1)
    );

    const cooldownTick = ifXml(
        'b_if_cooldown',
        compareXml('GT', varGetXml('v_cooldown', 'Cooldown'), numXml(0), 'b_cmp_cooldown_gt'),
        changeXml('b_cooldown_dec', 'v_cooldown', 'Cooldown', -1)
    );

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

    return `<block type="before_purchase" id="b_before" deletable="false" x="0" y="576"><statement name="BEFOREPURCHASE_STACK">${chainXml(
        [snapshotXml(), extremeCounter, cooldownTick, decision]
    )}</statement></block>`;
};

/** Preset the next primary side (alternating Over 0 / Under 9), reset level and stake to base. */
const resetCycleXml = (prefix: string, trailingXml?: string): string =>
    chainXml([
        setConstXml(`${prefix}_level`, 'v_level', 'RecoveryLevel', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        ifXml(
            `${prefix}_toggle_if`,
            eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_toggle_cmp`),
            chainXml([
                setConstXml(`${prefix}_toggle_off`, 'v_nextover', 'NextIsOver', 0),
                setConstXml(`${prefix}_barrier9`, 'v_barrier', 'Barrier', 9),
            ]),
            chainXml([
                setConstXml(`${prefix}_toggle_on`, 'v_nextover', 'NextIsOver', 1),
                setConstXml(`${prefix}_barrier0`, 'v_barrier', 'Barrier', 0),
            ])
        ),
        // NOTE: appended as a flat chain element — never chainXml() an already-chained
        // string, or the trailing block lands as a second <next> on the chain's first block.
        ...(trailingXml ? [trailingXml] : []),
    ]);

/** Preset the recovery barrier for the side that just lost: Over keeps Over, Under keeps Under. */
const presetRecoveryBarrierXml = (prefix: string, overBarrier: number, underBarrier: number): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        setConstXml(`${prefix}_over`, 'v_barrier', 'Barrier', overBarrier),
        setConstXml(`${prefix}_under`, 'v_barrier', 'Barrier', underBarrier)
    );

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
        compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'PrevTotal'), 'b_after_cmp_loss'),
        lossHandling,
        resetCycleXml('b_win_reset')
    );

    return `<block type="after_purchase" id="b_after" deletable="false" x="720" y="248"><statement name="AFTERPURCHASE_STACK">${chainXml(
        [transition, limitsGuardXml()]
    )}</statement></block>`;
};

/** The one and only bundled bot: Sentinel-90 (see FREE_BOT_TEMPLATES). */
export const SENTINEL_BOT_XML = `${buildSentinelHead()}${buildSentinelBefore()}${DURING_PURCHASE_BLOCK}${buildSentinelAfter()}</xml>`;

export function getFreeBotTemplateMeta(kind: FreeBotKind): FreeBotTemplateMeta {
    return FREE_BOT_TEMPLATES.find(template => template.kind === kind) || FREE_BOT_TEMPLATES[0];
}

export function getFreeBotTemplate(kind: FreeBotKind): GeneratedFreeBotTemplate {
    const meta = getFreeBotTemplateMeta(kind);

    return {
        kind,
        fileName: meta.fileName,
        xml: SENTINEL_BOT_XML,
        symbol: meta.symbol,
        contract: meta.contract,
        barrier: meta.barrier,
        duration: meta.duration,
        requiresEntryPoint: meta.requiresEntryPoint,
        signalKind: meta.signalKind,
    };
}

export function buildFreeBotXml(kind: FreeBotKind): string {
    return getFreeBotTemplate(kind).xml;
}
