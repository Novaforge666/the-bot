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
        epithet: 'The Flat Reversion',
        description:
            'Analysis: calculated reversion on Volatility 100 (1s). It tracks consecutive low digits (0–2) and high digits (7–9). After each settlement it presets the next contract against the exit band — a low exit presets Digit Over 3, a high exit presets Digit Under 6 — and it only buys after 3 consecutive digits in the losing band for that preset side. Over 3 / Under 6 is a 60% base-probability tier with a better payout than a 90% shell; the live Deriv payout is shown at purchase and is not guaranteed. Stake is always flat BaseStake ($1 default, editable in Run-once-at-start): there is NO recovery ladder and NO stake escalation. A loss resets to base stake and waits 10 ticks for a fresh signal; a win waits 3 ticks. Session guard in Run-once-at-start: take profit +$3 / stop loss −$5. Demo-test first: on independent digits the streak filter gates timing, it does not change the 60% base probability.',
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
        epithet: 'The Flat Trend',
        description:
            'Analysis: calculated trend-following on Volatility 100 (1s). It tracks consecutive high digits (7–9) and low digits (0–2). After each settlement it presets WITH the exit band — a high exit presets Digit Over 2, a low exit presets Digit Under 7 — and it only buys after 3 consecutive digits in the trend band for that preset side. Over 2 / Under 7 is a 70% base-probability tier with a better payout than a 90% shell; the live Deriv payout is shown at purchase and is not guaranteed. Stake is always flat BaseStake ($1 default, editable in Run-once-at-start): there is NO recovery ladder and NO stake escalation. A loss resets to base stake and waits 10 ticks for a fresh signal; a win waits 3 ticks. Session guard in Run-once-at-start: take profit +$3 / stop loss −$5. Demo-test first: on independent digits the streak filter gates timing, it does not change the 70% base probability.',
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
        epithet: 'The Counter-Parity',
        description:
            'Analysis: calculated counter-parity on Volatility 100 (1s). It tracks consecutive even and odd digits and chooses the contract at purchase time — after 4 consecutive even digits it buys Digit Odd; after 4 consecutive odd digits it buys Digit Even. Digit Even/Odd is a 50% base-probability tier with a high payout tier (live Deriv payout is shown at purchase and is not guaranteed), so a single win is worth materially more than a 90%-shell win. Stake is always flat BaseStake ($1 default, editable in Run-once-at-start): there is NO recovery ladder and NO stake escalation. A loss resets to base stake and waits 10 ticks for a fresh 4-digit parity streak; a win waits 3 ticks. Session guard in Run-once-at-start: take profit +$3 / stop loss −$5. Demo-test first: on independent digits the streak filter gates timing, it does not change the 50% base probability.',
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

const digitCompareXml = (op: string, digit: number, id: string): string =>
    compareXml(op, '<block type="last_digit"></block>', numXml(digit), id);

/** Digits with the given parity as an OR chain (no modulo block is used, keeping the XML dependency-free). */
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

// ---------------------------------------------------------------------------
// Shared after-purchase fragments
// ---------------------------------------------------------------------------

const lostConditionXml = (id: string): string =>
    compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'PrevTotal'), id);

/** Flat reset used by every replacement bot: stake never escalates after a loss. */
const flatStakeResetXml = (prefix: string, cooldown: number): string =>
    chainXml([
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        setConstXml(`${prefix}_cooldown`, 'v_cooldown', 'Cooldown', cooldown),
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
// Shared Over/Under head and streak counters
// ---------------------------------------------------------------------------

const overUnderVariables: Array<[id: string, name: string]> = [
    ['v_stake', 'Stake'],
    ['v_base', 'BaseStake'],
    ['v_prevtotal', 'PrevTotal'],
    ['v_tp', 'TakeProfit'],
    ['v_sl', 'StopLoss'],
    ['v_barrier', 'Barrier'],
    ['v_nextover', 'NextIsOver'],
    ['v_lowstreak', 'LowStreak'],
    ['v_highstreak', 'HighStreak'],
    ['v_cooldown', 'Cooldown'],
];

const overUnderInitVars = (barrier: number) => [
    { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
    { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
    { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
    { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
    { id: 'v_sl', name: 'StopLoss', value: 5, blockId: 'b_init_sl' },
    { id: 'v_barrier', name: 'Barrier', value: barrier, blockId: 'b_init_barrier' },
    { id: 'v_nextover', name: 'NextIsOver', value: 1, blockId: 'b_init_nextover' },
    { id: 'v_lowstreak', name: 'LowStreak', value: 0, blockId: 'b_init_lowstreak' },
    { id: 'v_highstreak', name: 'HighStreak', value: 0, blockId: 'b_init_highstreak' },
    { id: 'v_cooldown', name: 'Cooldown', value: 0, blockId: 'b_init_cooldown' },
];

const lowBandCounterXml = (): string =>
    streakCounterXml('b_cnt_low', 'v_lowstreak', 'LowStreak', digitCompareXml('LTE', 2, 'b_cmp_low_band'));

const highBandCounterXml = (): string =>
    streakCounterXml('b_cnt_high', 'v_highstreak', 'HighStreak', digitCompareXml('GTE', 7, 'b_cmp_high_band'));

/** Rebound preset: low exit -> Over, high exit -> Under (buy against the exit band). */
const reboundPresetXml = (prefix: string, overBarrier: number, underBarrier: number): string =>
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

/** Momentum preset: high exit -> Over, low exit -> Under (buy with the exit band). */
const momentumPresetXml = (prefix: string, overBarrier: number, underBarrier: number): string =>
    ifXml(
        `${prefix}_if`,
        digitCompareXml('GTE', 7, `${prefix}_cmp_high`),
        chainXml([
            setConstXml(`${prefix}_next_over`, 'v_nextover', 'NextIsOver', 1),
            setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', overBarrier),
        ]),
        ifXml(
            `${prefix}_low_if`,
            digitCompareXml('LTE', 2, `${prefix}_cmp_low`),
            chainXml([
                setConstXml(`${prefix}_next_under`, 'v_nextover', 'NextIsOver', 0),
                setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', underBarrier),
            ])
        )
    );

/** Buy the preset Over/Under side only when its streak condition is currently satisfied. */
const streakGatedPurchaseXml = (prefix: string, overStreakVar: [string, string]): string => {
    const [overVarId, overVarName] = overStreakVar;
    const underVarId = overVarName === 'LowStreak' ? 'v_highstreak' : 'v_lowstreak';
    const underVarName = overVarName === 'LowStreak' ? 'HighStreak' : 'LowStreak';

    return ifXml(
        `${prefix}_if_enter`,
        eqVarXml('v_cooldown', 'Cooldown', 0, `${prefix}_cmp_cooldown`),
        ifXml(
            `${prefix}_if_side`,
            eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp_side`),
            ifXml(
                `${prefix}_if_over_streak`,
                gteVarXml(overVarId, overVarName, 3, `${prefix}_cmp_over_streak`),
                purchaseXml('DIGITOVER', `${prefix}_buy_over`)
            ),
            ifXml(
                `${prefix}_if_under_streak`,
                gteVarXml(underVarId, underVarName, 3, `${prefix}_cmp_under_streak`),
                purchaseXml('DIGITUNDER', `${prefix}_buy_under`)
            )
        )
    );
};

/** Flat-stake after-purchase for Over/Under bots: reset stake, preset next side/barrier, cool down, then limits guard. */
const flatOverUnderAfterXml = (preset: (prefix: string) => string): string => {
    const winReset = chainXml([
        setVarXml('b_win_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        preset('b_win_preset'),
        setConstXml('b_win_cooldown', 'v_cooldown', 'Cooldown', 3),
    ]);

    const lossReset = chainXml([
        setVarXml('b_loss_stake', 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        preset('b_loss_preset'),
        setConstXml('b_loss_cooldown', 'v_cooldown', 'Cooldown', 10),
    ]);

    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), lossReset, winReset);
    return afterBlockXml(chainXml([transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Rebound-60 (flat reversion, Over 3 / Under 6)
// ---------------------------------------------------------------------------

const REBOUND_COMMENT =
    'Rebound-60: Volatility 100 (1s) 1-tick flat-stake reversion bot. Analysis: tracks LowStreak (consecutive digits 0-2) and HighStreak (7-9). After each settlement, last_digit presets the next contract against the exit band: exit 0-2 sets NextIsOver=1 and Barrier=3 (Digit Over 3); exit 7-9 sets NextIsOver=0 and Barrier=6 (Digit Under 6); exit 3-6 keeps the previous preset. Before-purchase buys the preset side only after 3 consecutive digits in that side\'s losing band (LowStreak>=3 for Over, HighStreak>=3 for Under) and Cooldown=0. Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start. Stake always resets to BaseStake: no recovery ladder, no martingale, no stake escalation. Loss cooldown 10 ticks (fresh signal required), win cooldown 3 ticks. Editable in Run-once-at-start: BaseStake $1, TakeProfit +$3, StopLoss -$5. Base probability of Over 3 / Under 6 on independent uniform digits is 60%; the streak gate times entries and does not change that probability. Live payout is shown by Deriv at purchase and is not guaranteed.';

const buildReboundHead = (): string =>
    buildHead({
        comment: REBOUND_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initVars: overUnderInitVars(3),
    });

const buildReboundBefore = (): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            lowBandCounterXml(),
            highBandCounterXml(),
            cooldownTickXml(),
            streakGatedPurchaseXml('b_rebound_buy', ['v_lowstreak', 'LowStreak']),
        ])
    );

const buildReboundAfter = (): string => flatOverUnderAfterXml(prefix => reboundPresetXml(prefix, 3, 6));

// ---------------------------------------------------------------------------
// Momentum-70 (flat trend, Over 2 / Under 7)
// ---------------------------------------------------------------------------

const MOMENTUM_COMMENT =
    'Momentum-70: Volatility 100 (1s) 1-tick flat-stake trend bot. Analysis: tracks HighStreak (consecutive digits 7-9) and LowStreak (0-2). After each settlement, last_digit presets the next contract WITH the exit band: exit 7-9 sets NextIsOver=1 and Barrier=2 (Digit Over 2); exit 0-2 sets NextIsOver=0 and Barrier=7 (Digit Under 7); exit 3-6 keeps the previous preset. Before-purchase buys the preset side only after 3 consecutive digits in that trend band (HighStreak>=3 for Over, LowStreak>=3 for Under) and Cooldown=0. Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start. Stake always resets to BaseStake: no recovery ladder, no martingale, no stake escalation. Loss cooldown 10 ticks (fresh signal required), win cooldown 3 ticks. Editable in Run-once-at-start: BaseStake $1, TakeProfit +$3, StopLoss -$5. Base probability of Over 2 / Under 7 on independent uniform digits is 70%; the streak gate times entries and does not change that probability. Live payout is shown by Deriv at purchase and is not guaranteed.';

const buildMomentumHead = (): string =>
    buildHead({
        comment: MOMENTUM_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initVars: overUnderInitVars(2),
    });

const buildMomentumBefore = (): string =>
    beforeBlockXml(
        chainXml([
            snapshotXml(),
            lowBandCounterXml(),
            highBandCounterXml(),
            cooldownTickXml(),
            streakGatedPurchaseXml('b_momentum_buy', ['v_highstreak', 'HighStreak']),
        ])
    );

const buildMomentumAfter = (): string => flatOverUnderAfterXml(prefix => momentumPresetXml(prefix, 2, 7));

// ---------------------------------------------------------------------------
// ParityPulse-50 (flat counter-parity, Digit Even / Digit Odd)
// ---------------------------------------------------------------------------

const PARITYPULSE_COMMENT =
    'ParityPulse-50: Volatility 100 (1s) 1-tick flat-stake counter-parity bot. Analysis: tracks EvenStreak and OddStreak from last_digit on every before-purchase call. The contract is chosen at purchase time (no barrier preset): if EvenStreak>=4 it buys Digit Odd; otherwise if OddStreak>=4 it buys Digit Even; Cooldown must be 0. Stake always resets to BaseStake: no recovery ladder, no martingale, no stake escalation. Loss cooldown 10 ticks (a fresh 4-digit parity streak is required), win cooldown 3 ticks. Editable in Run-once-at-start: BaseStake $1, TakeProfit +$3, StopLoss -$5. Base probability of Digit Even / Digit Odd on independent uniform digits is 50% with a high payout tier; the streak gate times entries and does not change that probability. Live payout is shown by Deriv at purchase and is not guaranteed.';

const buildParityPulseHead = (): string =>
    buildHead({
        comment: PARITYPULSE_COMMENT,
        tradeType: 'evenodd',
        prediction: 'none',
        variables: [
            ['v_stake', 'Stake'],
            ['v_base', 'BaseStake'],
            ['v_prevtotal', 'PrevTotal'],
            ['v_tp', 'TakeProfit'],
            ['v_sl', 'StopLoss'],
            ['v_evenstreak', 'EvenStreak'],
            ['v_oddstreak', 'OddStreak'],
            ['v_cooldown', 'Cooldown'],
        ],
        initVars: [
            { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
            { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
            { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
            { id: 'v_tp', name: 'TakeProfit', value: 3, blockId: 'b_init_tp' },
            { id: 'v_sl', name: 'StopLoss', value: 5, blockId: 'b_init_sl' },
            { id: 'v_evenstreak', name: 'EvenStreak', value: 0, blockId: 'b_init_evenstreak' },
            { id: 'v_oddstreak', name: 'OddStreak', value: 0, blockId: 'b_init_oddstreak' },
            { id: 'v_cooldown', name: 'Cooldown', value: 0, blockId: 'b_init_cooldown' },
        ],
    });

const buildParityPulseBefore = (): string => {
    const evenCounter = streakCounterXml(
        'b_cnt_even',
        'v_evenstreak',
        'EvenStreak',
        evenDigitConditionXml('b_even_cond')
    );
    const oddCounter = streakCounterXml('b_cnt_odd', 'v_oddstreak', 'OddStreak', oddDigitConditionXml('b_odd_cond'));

    const decision = ifXml(
        'b_parity_if_enter',
        eqVarXml('v_cooldown', 'Cooldown', 0, 'b_parity_cmp_cooldown'),
        ifXml(
            'b_parity_if_even_streak',
            gteVarXml('v_evenstreak', 'EvenStreak', 4, 'b_parity_cmp_even_streak'),
            purchaseXml('DIGITODD', 'b_parity_buy_odd'),
            ifXml(
                'b_parity_if_odd_streak',
                gteVarXml('v_oddstreak', 'OddStreak', 4, 'b_parity_cmp_odd_streak'),
                purchaseXml('DIGITEVEN', 'b_parity_buy_even')
            )
        )
    );

    return beforeBlockXml(chainXml([snapshotXml(), evenCounter, oddCounter, cooldownTickXml(), decision]));
};

const buildParityPulseAfter = (): string => {
    const winReset = flatStakeResetXml('b_win_reset', 3);
    const lossReset = flatStakeResetXml('b_loss_reset', 10);
    const transition = ifXml('b_after_loss_if', lostConditionXml('b_after_cmp_loss'), lossReset, winReset);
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
