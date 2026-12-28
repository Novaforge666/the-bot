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
            'Simple and fast 3-run bot on Volatility 100 (1s) — no waiting gates, a trade on essentially every tick. Analysis happens ONCE per sequence at settlement: the exit digit is read once into Digit; a high exit digit (5–9) presets the next signal AGAINST it (Digit Under 6), a low exit digit (0–4) presets Digit Over 3 — the 60% tier with a better payout than a 90% shell. Run 1 fires on the very next tick at BaseStake ($1). Then up to 3 consecutive attempts with NO re-analysis: a loss moves to Run 2 at RecoveryStake1 ($2, ×2) and Run 3 at RecoveryStake2 ($4, ×2 again) on the high-payout recovery tier Digit Over 5 / Under 4 (40% tier, same side). Any win — or a third straight loss — ends the sequence, resets to BaseStake, presets the next signal from that settlement digit, and Run 1 of the next sequence fires on the next tick. Before-purchase does no digit API read at all (the preset side is bought immediately), so timing is never lost waiting. All values (BaseStake, RecoveryStake1/2, TakeProfit +$3 / StopLoss −$7 = one full $1+$2+$4 sequence at defaults) are editable in Run-once-at-start. Demo-test first: digits are independent, so the preset only chooses direction — it cannot change the 60% / 40% base probabilities; live Deriv payouts are shown at purchase and are not guaranteed.',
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
            'Simple and fast 3-run bot on Volatility 100 (1s) — no waiting gates, a trade on essentially every tick. Analysis happens ONCE per sequence at settlement: the exit digit is read once into Digit; a high exit digit (5–9) presets the next signal WITH it (Digit Over 2), a low exit digit (0–4) presets Digit Under 7 — the 70% tier. Run 1 fires on the very next tick at BaseStake ($1). Then up to 3 consecutive attempts with NO re-analysis: a loss moves to Run 2 at RecoveryStake1 ($2, ×2) and Run 3 at RecoveryStake2 ($4, ×2 again) on the high-payout recovery tier Digit Over 5 / Under 4 (40% tier, same side). Any win — or a third straight loss — ends the sequence, resets to BaseStake, presets the next signal from that settlement digit, and Run 1 of the next sequence fires on the next tick. Before-purchase does no digit API read at all (the preset side is bought immediately), so timing is never lost waiting. All values (BaseStake, RecoveryStake1/2, TakeProfit +$3 / StopLoss −$7 = one full $1+$2+$4 sequence at defaults) are editable in Run-once-at-start. Demo-test first: digits are independent, so the preset only chooses direction — it cannot change the 70% / 40% base probabilities; live Deriv payouts are shown at purchase and are not guaranteed.',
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
            'Simple and fast 3-run bot on Volatility 100 (1s) — no waiting gates, a trade on essentially every tick. Analysis happens ONCE per sequence at settlement: the exit digit is read once into Digit and the next signal is preset to the OPPOSITE parity (even exit digit → next buy Digit Odd; odd exit digit → next buy Digit Even) — the 50% tier with a high payout. Run 1 fires on the very next tick at BaseStake ($1) on that preset parity. Then up to 3 consecutive attempts with NO re-analysis: a loss moves to Run 2 at RecoveryStake1 ($2, ×2) and Run 3 at RecoveryStake2 ($4, ×2 again) on the SAME high-payout parity contract, so one recovery win covers the earlier losses. Any win — or a third straight loss — ends the sequence, resets to BaseStake, presets the next parity from that settlement digit, and Run 1 of the next sequence fires on the next tick. Before-purchase does no digit API read at all (the preset parity is bought immediately), so timing is never lost waiting. All values (BaseStake, RecoveryStake1/2, TakeProfit +$3 / StopLoss −$7 = one full $1+$2+$4 sequence at defaults) are editable in Run-once-at-start. Demo-test first: digits are independent, so the preset only chooses direction — it cannot change the 50% base probability; live Deriv payouts are shown at purchase and are not guaranteed.',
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

/**
 * Speed: Bot.getLastDigit() makes a ticks API request per call. The bots read
 * it exactly ONCE per sequence (at settlement, to preset the next signal) and
 * before-purchase never reads it at all — it just buys the preset side, so no
 * tick is ever spent re-reading the digit or waiting for a gate.
 */
const digitSnapshotXml = (): string =>
    setVarXml('b_after_digit', 'v_digit', 'Digit', '<block type="last_digit"></block>');

const digitVarCompareXml = (op: string, digit: number, id: string): string =>
    compareXml(op, varGetXml('v_digit', 'Digit'), numXml(digit), id);

/** Parity of the snapshotted settlement Digit via the registered modulo block: remainder 0 = even. */
const digitEvenXml = (prefix: string): string =>
    compareXml(
        'EQ',
        `<block type="math_modulo" id="${prefix}_mod"><value name="DIVIDEND">${varGetXml(
            'v_digit',
            'Digit'
        )}</value><value name="DIVISOR">${numXml(2)}</value></block>`,
        numXml(0),
        `${prefix}_cmp`
    );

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

const lostConditionXml = (id: string): string =>
    compareXml('LT', '<block type="total_profit"></block>', varGetXml('v_prevtotal', 'PrevTotal'), id);

// ---------------------------------------------------------------------------
// Over/Under 3-run sequence (Rebound-60 + Momentum-70)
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
    { id: 'v_digit', name: 'Digit', value: 0, blockId: 'b_init_digit' },
    { id: 'v_attempt', name: 'Attempt', value: 0, blockId: 'b_init_attempt' },
];

/** Recovery tier preset: same side as the signal, high-payout barrier Over 5 / Under 4. */
const recoveryPresetXml = (prefix: string): string =>
    ifXml(
        `${prefix}_if`,
        eqVarXml('v_nextover', 'NextIsOver', 1, `${prefix}_cmp`),
        setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', 5),
        setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', 4)
    );

/**
 * The single analysis per sequence, from the settlement digit:
 *  - with the band (Momentum): Digit>=5 -> Over primary, Digit<=4 -> Under primary.
 *  - against the band (Rebound): Digit>=5 -> Under primary, Digit<=4 -> Over primary.
 */
const signalPresetXml = (prefix: string, overBarrier: number, underBarrier: number, against: boolean): string => {
    const overChain = chainXml([
        setConstXml(`${prefix}_next_over`, 'v_nextover', 'NextIsOver', 1),
        setConstXml(`${prefix}_barrier_over`, 'v_barrier', 'Barrier', overBarrier),
    ]);
    const underChain = chainXml([
        setConstXml(`${prefix}_next_under`, 'v_nextover', 'NextIsOver', 0),
        setConstXml(`${prefix}_barrier_under`, 'v_barrier', 'Barrier', underBarrier),
    ]);

    return ifXml(
        `${prefix}_if`,
        digitVarCompareXml('GTE', 5, `${prefix}_cmp_digit`),
        against ? underChain : overChain,
        against ? overChain : underChain
    );
};

/** End a sequence (any win, or third loss): Attempt 0 at BaseStake, next signal preset — Run 1 fires next tick. */
const endSequenceXml = (prefix: string, overBarrier: number, underBarrier: number, against: boolean): string =>
    chainXml([
        setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
        setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
        signalPresetXml(`${prefix}_signal`, overBarrier, underBarrier, against),
    ]);

/** After a loss: Attempt 0->1 (RecoveryStake1) or 1->2 (RecoveryStake2), recovery tier; Attempt 2 ends the sequence. */
const advanceSequenceXml = (prefix: string, overBarrier: number, underBarrier: number, against: boolean): string =>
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

/** After-purchase: read the settlement digit once, advance/end the sequence, limits guard. */
const buildOverUnderAfter = (overBarrier: number, underBarrier: number, against: boolean): string => {
    const transition = ifXml(
        'b_after_loss_if',
        lostConditionXml('b_after_cmp_loss'),
        advanceSequenceXml('b_advance', overBarrier, underBarrier, against),
        endSequenceXml('b_win_end', overBarrier, underBarrier, against)
    );

    return afterBlockXml(chainXml([digitSnapshotXml(), transition, limitsGuardXml()]));
};

// ---------------------------------------------------------------------------
// Rebound-60 (signal against the settlement digit: Over 3 / Under 6; recovery Over 5 / Under 4)
// ---------------------------------------------------------------------------

const REBOUND_COMMENT =
    'Rebound-60: simple, fast 3-run reversion bot, Volatility 100 (1s) 1-tick Digit Over/Under. NO WAITING GATES: before-purchase never reads the digit and never waits for a streak — it buys the preset side on the current tick, so there is effectively a trade every tick. The only last_digit read in the bot is at settlement (after-purchase), where the exit digit is snapshotted once into Digit and used for the single analysis per sequence: Digit>=5 presets the next signal AGAINST the digit half (NextIsOver=0, Barrier=6 -> Digit Under 6), Digit<=4 presets Digit Over 3 (NextIsOver=1, Barrier=3). Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start, so Run 1 of the next sequence is already armed when the cycle starts. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset side at BaseStake (default $1). A loss advances Attempt 0->1 with RecoveryStake1 (default $2 = x2) and presets the high-payout recovery tier Over 5 / Under 4 (Barrier 5/4, same side); a second loss advances 1->2 with RecoveryStake2 (default $4 = x2 again), same recovery tier. Any win ends the sequence (Attempt=0, Stake=BaseStake, next signal preset from that settlement digit); a third straight loss also ends it and resets. Max loss of one full sequence at defaults: 1+2+4=$7, matched by the default StopLoss -$7 (TakeProfit +$3). BaseStake, RecoveryStake1/2, TP/SL and the initial Barrier are editable in Run-once-at-start. Base probabilities on independent uniform digits: primary Over 3/Under 6 = 60%, recovery Over 5/Under 4 = 40% with a high payout; the settlement-digit preset only chooses direction. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildReboundHead = (): string =>
    buildHead({
        comment: REBOUND_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initVars: overUnderInitVars(3),
    });

const buildReboundBefore = (): string => buildOverUnderBefore('b_rebound_buy');

const buildReboundAfter = (): string => buildOverUnderAfter(3, 6, true);

// ---------------------------------------------------------------------------
// Momentum-70 (signal with the settlement digit: Over 2 / Under 7; recovery Over 5 / Under 4)
// ---------------------------------------------------------------------------

const MOMENTUM_COMMENT =
    'Momentum-70: simple, fast 3-run trend bot, Volatility 100 (1s) 1-tick Digit Over/Under. NO WAITING GATES: before-purchase never reads the digit and never waits for a streak — it buys the preset side on the current tick, so there is effectively a trade every tick. The only last_digit read in the bot is at settlement (after-purchase), where the exit digit is snapshotted once into Digit and used for the single analysis per sequence: Digit>=5 presets the next signal WITH the digit half (NextIsOver=1, Barrier=2 -> Digit Over 2), Digit<=4 presets Digit Under 7 (NextIsOver=0, Barrier=7). Barrier feeds PREDICTION and is preset in after-purchase because trade options evaluate at cycle start, so Run 1 of the next sequence is already armed when the cycle starts. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset side at BaseStake (default $1). A loss advances Attempt 0->1 with RecoveryStake1 (default $2 = x2) and presets the high-payout recovery tier Over 5 / Under 4 (Barrier 5/4, same side); a second loss advances 1->2 with RecoveryStake2 (default $4 = x2 again), same recovery tier. Any win ends the sequence (Attempt=0, Stake=BaseStake, next signal preset from that settlement digit); a third straight loss also ends it and resets. Max loss of one full sequence at defaults: 1+2+4=$7, matched by the default StopLoss -$7 (TakeProfit +$3). BaseStake, RecoveryStake1/2, TP/SL and the initial Barrier are editable in Run-once-at-start. Base probabilities on independent uniform digits: primary Over 2/Under 7 = 70%, recovery Over 5/Under 4 = 40% with a high payout; the settlement-digit preset only chooses direction. Live Deriv payout is shown at purchase and is not guaranteed.';

const buildMomentumHead = (): string =>
    buildHead({
        comment: MOMENTUM_COMMENT,
        tradeType: 'overunder',
        prediction: 'variable',
        variables: overUnderVariables,
        initVars: overUnderInitVars(2),
    });

const buildMomentumBefore = (): string => buildOverUnderBefore('b_momentum_buy');

const buildMomentumAfter = (): string => buildOverUnderAfter(2, 7, false);

// ---------------------------------------------------------------------------
// ParityPulse-50 (signal: opposite parity to the settlement digit; recovery: same parity x2)
// ---------------------------------------------------------------------------

const PARITYPULSE_COMMENT =
    'ParityPulse-50: simple, fast 3-run counter-parity bot, Volatility 100 (1s) 1-tick Digit Even/Odd. NO WAITING GATES: before-purchase never reads the digit and never waits for a streak — it buys the preset parity on the current tick, so there is effectively a trade every tick. The only last_digit read in the bot is at settlement (after-purchase), where the exit digit is snapshotted once into Digit and used for the single analysis per sequence: even Digit presets NextIsEven=0 (next buy Digit Odd), odd Digit presets NextIsEven=1 (next buy Digit Even) — the 50% tier with a high payout. THE 3 RUNS (no re-analysis): Attempt 0 buys the preset parity at BaseStake (default $1). A loss advances Attempt 0->1 with RecoveryStake1 (default $2 = x2) on the SAME high-payout parity contract; a second loss advances 1->2 with RecoveryStake2 (default $4 = x2 again), same contract. Any win ends the sequence (Attempt=0, Stake=BaseStake, next parity preset from that settlement digit); a third straight loss also ends it and resets. Max loss of one full sequence at defaults: 1+2+4=$7, matched by the default StopLoss -$7 (TakeProfit +$3). BaseStake, RecoveryStake1/2 and TP/SL are editable in Run-once-at-start. Base probability of Digit Even/Odd on independent uniform digits is 50% with a high payout tier, so one recovery win at x2/x4 covers the earlier losses in the sequence; the settlement-digit preset only chooses direction. Live Deriv payout is shown at purchase and is not guaranteed.';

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
            { id: 'v_digit', name: 'Digit', value: 0, blockId: 'b_init_digit' },
            { id: 'v_attempt', name: 'Attempt', value: 0, blockId: 'b_init_attempt' },
            { id: 'v_nexteven', name: 'NextIsEven', value: 1, blockId: 'b_init_nexteven' },
        ],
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

const buildParityPulseAfter = (): string => {
    // End a sequence: Attempt 0 at BaseStake, next parity = opposite of the settlement digit.
    const endSequence = (prefix: string): string =>
        chainXml([
            setConstXml(`${prefix}_attempt`, 'v_attempt', 'Attempt', 0),
            setVarXml(`${prefix}_stake`, 'v_stake', 'Stake', varGetXml('v_base', 'BaseStake')),
            ifXml(
                `${prefix}_signal_if`,
                digitEvenXml(`${prefix}_signal`),
                setConstXml(`${prefix}_signal_odd`, 'v_nexteven', 'NextIsEven', 0),
                setConstXml(`${prefix}_signal_even`, 'v_nexteven', 'NextIsEven', 1)
            ),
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

    return afterBlockXml(chainXml([digitSnapshotXml(), transition, limitsGuardXml()]));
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
