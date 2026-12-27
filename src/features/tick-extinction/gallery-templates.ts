export type FreeBotKind = 'sample' | 'overunder' | 'evenodd' | 'matches' | 'matchbot' | 'risefall' | 'direct' | 'blank';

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

const replaceAllText = (text: string, search: string, replacement: string) => text.split(search).join(replacement);

const RAW_PYTHIA_SAMPLE_XML = `
<xml xmlns="http://www.w3.org/1999/xhtml" is_dbot="true" collection="false">
  <!-- Pythia (standalone): Volatility 100 (1s) Digit Over 3, 1 tick. Analysis: counts consecutive LOW-side last digits 0-3 (<= barrier 3); at 3 in a row it buys Digit Over 3, which wins when the next last digit is 4-9. Martingale staking, set in Run-once-at-start: Stake $1 base, Multiplier 2 (edit to any value) - stake xMultiplier after a loss, reset to BaseStake after a win; overall +$5 TP / -$10 SL stops the bot. -->
  <variables>
    <variable id="v_stake">Stake</variable>
    <variable id="v_streak">LowStreak</variable>
    <variable id="v_tp">TakeProfit</variable>
    <variable id="v_sl">StopLoss</variable>
    <variable id="v_base">BaseStake</variable>
    <variable id="v_multiplier">Multiplier</variable>
    <variable id="v_prevtotal">PrevTotal</variable>
  </variables>
  <block type="trade_definition" id="b_trade_def" deletable="false" x="0" y="0">
    <statement name="TRADE_OPTIONS">
      <block type="trade_definition_market" id="b_market" deletable="false" movable="false">
        <field name="MARKET_LIST">synthetic_index</field>
        <field name="SUBMARKET_LIST">random_index</field>
        <field name="SYMBOL_LIST">1HZ100V</field>
        <next>
          <block type="trade_definition_tradetype" id="b_tradetype" deletable="false" movable="false">
            <field name="TRADETYPECAT_LIST">digits</field>
            <field name="TRADETYPE_LIST">overunder</field>
            <next>
              <block type="trade_definition_contracttype" id="b_contracttype" deletable="false" movable="false">
                <field name="TYPE_LIST">DIGITOVER</field>
                <next>
                  <block type="trade_definition_candleinterval" id="b_candle" deletable="false" movable="false">
                    <field name="CANDLEINTERVAL_LIST">60</field>
                    <next>
                      <block type="trade_definition_restartbuysell" id="b_restart_bs" deletable="false" movable="false">
                        <field name="TIME_MACHINE_ENABLED">FALSE</field>
                        <next>
                          <block type="trade_definition_restartonerror" id="b_restart_err" deletable="false" movable="false">
                            <field name="RESTARTONERROR">TRUE</field>
                          </block>
                        </next>
                      </block>
                    </next>
                  </block>
                </next>
              </block>
            </next>
          </block>
        </next>
      </block>
    </statement>
    <statement name="INITIALIZATION">
      <block type="variables_set" id="b_init_stake">
        <field name="VAR" id="v_stake">Stake</field>
        <value name="VALUE">
          <block type="math_number"><field name="NUM">1</field></block>
        </value>
        <next>
          <block type="variables_set" id="b_init_streak">
            <field name="VAR" id="v_streak">LowStreak</field>
            <value name="VALUE">
              <block type="math_number"><field name="NUM">0</field></block>
            </value>
            <next>
              <block type="variables_set" id="b_init_tp">
                <field name="VAR" id="v_tp">TakeProfit</field>
                <value name="VALUE">
                  <block type="math_number"><field name="NUM">5</field></block>
                </value>
                <next>
                  <block type="variables_set" id="b_init_sl">
                    <field name="VAR" id="v_sl">StopLoss</field>
                    <value name="VALUE">
                      <block type="math_number"><field name="NUM">10</field></block>
                    </value><next><block type="variables_set" id="b_init_base"><field name="VAR" id="v_base">BaseStake</field><value name="VALUE"><block type="math_number"><field name="NUM">1</field></block></value><next><block type="variables_set" id="b_init_multiplier"><field name="VAR" id="v_multiplier">Multiplier</field><value name="VALUE"><block type="math_number"><field name="NUM">2</field></block></value><next><block type="variables_set" id="b_init_prevtotal"><field name="VAR" id="v_prevtotal">PrevTotal</field><value name="VALUE"><block type="math_number"><field name="NUM">0</field></block></value></block></next></block></next></block></next>
                  </block>
                </next>
              </block>
            </next>
          </block>
        </next>
      </block>
    </statement>
    <statement name="SUBMARKET">
      <block type="trade_definition_tradeoptions" id="b_tradeoptions">
        <mutation xmlns="http://www.w3.org/1999/xhtml" has_first_barrier="false" has_second_barrier="false" has_prediction="true"></mutation>
        <field name="DURATIONTYPE_LIST">t</field>
        <value name="DURATION">
          <shadow type="math_number"><field name="NUM">1</field></shadow>
        </value>
        <value name="AMOUNT">
          <shadow type="math_number"><field name="NUM">1</field></shadow>
          <block type="variables_get" id="b_amount_var">
            <field name="VAR" id="v_stake">Stake</field>
          </block>
        </value>
        <value name="PREDICTION">
          <shadow type="math_number"><field name="NUM">3</field></shadow>
        </value>
      </block>
    </statement>
  </block>
  <block type="before_purchase" id="b_before" deletable="false" x="0" y="700">
    <statement name="BEFORE_PURCHASE_STACK">
      <block type="variables_set" id="b_snapshot_total"><field name="VAR" id="v_prevtotal">PrevTotal</field><value name="VALUE"><block type="total_profit"></block></value><next><block type="controls_if" id="b_if_low">
        <mutation else="1"></mutation>
        <value name="IF0">
          <block type="logic_compare" id="b_cmp_low">
            <field name="OP">LTE</field>
            <value name="A">
              <block type="last_digit" id="b_lastdigit"></block>
            </value>
            <value name="B">
              <block type="math_number"><field name="NUM">3</field></block>
            </value>
          </block>
        </value>
        <statement name="DO0">
          <block type="math_change" id="b_streak_inc">
            <field name="VAR" id="v_streak">LowStreak</field>
            <value name="DELTA">
              <block type="math_number"><field name="NUM">1</field></block>
            </value>
          </block>
        </statement>
        <statement name="ELSE">
          <block type="variables_set" id="b_streak_reset">
            <field name="VAR" id="v_streak">LowStreak</field>
            <value name="VALUE">
              <block type="math_number"><field name="NUM">0</field></block>
            </value>
          </block>
        </statement>
        <next>
          <block type="controls_if" id="b_if_enter">
            <value name="IF0">
              <block type="logic_compare" id="b_cmp_enter">
                <field name="OP">GTE</field>
                <value name="A">
                  <block type="variables_get">
                    <field name="VAR" id="v_streak">LowStreak</field>
                  </block>
                </value>
                <value name="B">
                  <block type="math_number"><field name="NUM">3</field></block>
                </value>
              </block>
            </value>
            <statement name="DO0">
              <block type="purchase" id="b_purchase">
                <field name="PURCHASE_LIST">DIGITOVER</field>
              </block>
            </statement>
          </block>
        </next>
      </block>
    </next></block></statement>
  </block>
  <block type="during_purchase" id="b_during" deletable="false" x="720" y="0">
    <statement name="DURING_PURCHASE_STACK">
      <block type="controls_if" id="b_check_sell">
        <value name="IF0">
          <block type="check_sell"></block>
        </value>
      </block>
    </statement>
  </block>
  <block type="after_purchase" id="b_after" deletable="false" x="0" y="1350">
    <statement name="AFTERPURCHASE_STACK">
      <block type="variables_set" id="b_after_reset"><field name="VAR" id="v_streak">LowStreak</field><value name="VALUE"><block type="math_number"><field name="NUM">0</field></block></value><next><block type="controls_if" id="b_martingale"><mutation else="1"></mutation><value name="IF0"><block type="logic_compare" id="b_mart_cmp"><field name="OP">LT</field><value name="A"><block type="total_profit"></block></value><value name="B"><block type="variables_get"><field name="VAR" id="v_prevtotal">PrevTotal</field></block></value></block></value><statement name="DO0"><block type="variables_set" id="b_mart_double"><field name="VAR" id="v_stake">Stake</field><value name="VALUE"><block type="math_arithmetic"><field name="OP">MULTIPLY</field><value name="A"><block type="variables_get"><field name="VAR" id="v_stake">Stake</field></block></value><value name="B"><block type="variables_get"><field name="VAR" id="v_multiplier">Multiplier</field></block></value></block></value></block></statement><statement name="ELSE"><block type="variables_set" id="b_mart_reset"><field name="VAR" id="v_stake">Stake</field><value name="VALUE"><block type="variables_get"><field name="VAR" id="v_base">BaseStake</field></block></value></block></statement><next><block type="controls_if" id="b_if_limits">
            <value name="IF0">
              <block type="logic_operation" id="b_and">
                <field name="OP">AND</field>
                <value name="A">
                  <block type="logic_compare">
                    <field name="OP">LT</field>
                    <value name="A">
                      <block type="total_profit"></block>
                    </value>
                    <value name="B">
                      <block type="variables_get">
                        <field name="VAR" id="v_tp">TakeProfit</field>
                      </block>
                    </value>
                  </block>
                </value>
                <value name="B">
                  <block type="logic_compare">
                    <field name="OP">GT</field>
                    <value name="A">
                      <block type="total_profit"></block>
                    </value>
                    <value name="B">
                      <block type="math_single">
                        <field name="OP">NEG</field>
                        <value name="NUM">
                          <block type="variables_get">
                            <field name="VAR" id="v_sl">StopLoss</field>
                          </block>
                        </value>
                      </block>
                    </value>
                  </block>
                </value>
              </block>
            </value>
            <statement name="DO0">
              <block type="trade_again" id="b_trade_again"></block>
            </statement>
          </block></next></block></next></block>
    </statement>
  </block>
</xml>`;

/** Bundled Over-3 sample adapted to this app's current Blockly field/statement names. */
export const PYTHIA_SAMPLE_XML = replaceAllText(
    RAW_PYTHIA_SAMPLE_XML,
    'BEFORE_PURCHASE_STACK',
    'BEFOREPURCHASE_STACK'
);

export const FREE_BOT_TEMPLATES: FreeBotTemplateMeta[] = [
    {
        kind: 'sample',
        glyph: '◎',
        name: 'Pythia',
        epithet: 'Oracle of the Low Digits',
        description:
            'Analysis: counts consecutive low-side last digits (0–3) on Volatility 100 (1s); at 3 in a row it buys Digit Over 3 — wins when the next digit lands in 4–9. Martingale staking: stake ×Multiplier after a loss (set Multiplier in Run-once-at-start to any value), resets to BaseStake after a win; stops at +$5 / −$10 overall.',
        fileName: 'over3_1tick_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: 3,
        duration: 1,
        requiresEntryPoint: false,
    },
    {
        kind: 'overunder',
        glyph: '◑',
        name: 'Janus',
        epithet: 'The Two-Faced Gate',
        description:
            'Analysis: counts consecutive low-side last digits (0–5) on Volatility 50; at 2 in a row it buys Digit Over 5 — wins when the next digit lands in 6–9. Martingale staking: stake ×Multiplier after a loss (set Multiplier in Run-once-at-start to any value), resets to BaseStake after a win; stops at +$5 / −$10 overall.',
        fileName: 'digit_over5_bot.xml',
        symbol: 'R_50',
        contract: 'DIGITOVER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: 5,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'overunder',
    },
    {
        kind: 'evenodd',
        glyph: '⇄',
        name: 'Hecate',
        epithet: 'Keeper of the Crossroads',
        description:
            'Analysis: counts consecutive even last digits (0, 2, 4, 6, 8) on Volatility 75; at 2 in a row it buys Digit Even. Martingale staking: stake ×Multiplier after a loss (set Multiplier in Run-once-at-start to any value), resets to BaseStake after a win; stops at +$5 / −$10 overall.',
        fileName: 'digit_even_bot.xml',
        symbol: 'R_75',
        contract: 'DIGITEVEN',
        tradeTypeCategory: 'digits',
        tradeType: 'evenodd',
        barrier: null,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'evenodd',
    },
    {
        kind: 'matches',
        glyph: '◎',
        name: 'Orpheus',
        epithet: 'The Backward Glance',
        description:
            'Analysis: watches digit 7 on Volatility 100; when a 7 just printed it buys Digit Differs 7 — wins on any digit except 7. Martingale staking: stake ×Multiplier after a loss (set Multiplier in Run-once-at-start to any value), resets to BaseStake after a win; stops at +$5 / −$10 overall.',
        fileName: 'digit_differs7_bot.xml',
        symbol: 'R_100',
        contract: 'DIGITDIFF',
        tradeTypeCategory: 'digits',
        tradeType: 'matchesdiffers',
        barrier: 7,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'matches',
    },
    {
        kind: 'matchbot',
        glyph: '◉',
        name: 'Narcissus',
        epithet: 'The One Who Saw Himself',
        description:
            'Analysis: counts consecutive 5s on Volatility 100; at 2 in a row it buys Digit Matches 5. Martingale staking: stake ×Multiplier after a loss (set Multiplier in Run-once-at-start to any value), resets to BaseStake after a win; stops at +$5 / −$10 overall.',
        fileName: 'digit_matches5_bot.xml',
        symbol: 'R_100',
        contract: 'DIGITMATCH',
        tradeTypeCategory: 'digits',
        tradeType: 'matchesdiffers',
        barrier: 5,
        duration: 1,
        requiresEntryPoint: false,
        signalKind: 'matchbot',
    },
    {
        kind: 'risefall',
        glyph: '↗',
        name: 'Icarus',
        epithet: 'The Ascent',
        description:
            'Analysis: none — buys Rise on Volatility 100 (1s) for 5 ticks on every cycle until stopped. Martingale staking: stake ×Multiplier after a loss (set Multiplier in Run-once-at-start to any value), resets to BaseStake after a win; stops at +$5 / −$10 overall.',
        fileName: 'rise_fall_bot.xml',
        symbol: '1HZ100V',
        contract: 'CALL',
        tradeTypeCategory: 'callput',
        tradeType: 'callput',
        barrier: null,
        duration: 5,
        requiresEntryPoint: false,
    },
    {
        kind: 'direct',
        glyph: '▶',
        name: 'Chronos',
        epithet: 'The Devourer of Ticks',
        description:
            'Analysis: none — buys Digit Over 5 on every available tick until stopped. Martingale staking (Multiplier editable in Run-once-at-start), stops at +$5 / −$10 overall; every execution parameter is an editable variable.',
        fileName: 'chronos_direct_bot.xml',
        symbol: '1HZ100V',
        contract: 'DIGITOVER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: 5,
        duration: 1,
        requiresEntryPoint: false,
    },
    {
        kind: 'blank',
        glyph: '＋',
        name: 'Tabula Rasa',
        epithet: 'The Empty Tablet',
        description:
            'Trade parameters only, no purchase logic — martingale staking (Multiplier editable in Run-once-at-start) and +$5 / −$10 limits are pre-wired. Add purchase blocks before running this blank bot.',
        fileName: 'new_strategy.xml',
        symbol: 'R_50',
        contract: 'DIGITOVER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: 3,
        duration: 1,
        requiresEntryPoint: false,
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

// Analysis (Phase 3) bots count a digit-condition streak before buying.
const STREAK_VAR_BY_KIND: Partial<Record<FreeBotKind, string>> = {
    overunder: 'LowStreak',
    evenodd: 'EvenStreak',
    matchbot: 'FiveStreak',
};

const buildTemplateHead = (meta: FreeBotTemplateMeta): string => {
    const isDirect = meta.kind === 'direct';
    const streakVarName = STREAK_VAR_BY_KIND[meta.kind];
    const variables = [
        '<variable id="v_stake">Stake</variable>',
        '<variable id="v_base">BaseStake</variable>',
        '<variable id="v_multiplier">Multiplier</variable>',
        '<variable id="v_prevtotal">PrevTotal</variable>',
        '<variable id="v_tp">TakeProfit</variable>',
        '<variable id="v_sl">StopLoss</variable>',
        ...(streakVarName ? [`<variable id="v_streak">${streakVarName}</variable>`] : []),
        ...(isDirect
            ? ['<variable id="v_dur">Duration</variable>', '<variable id="v_pred">Prediction</variable>']
            : []),
    ].join('');

    const initVars = [
        { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
        // Run-once-at-start martingale settings — edit Multiplier to any value.
        { id: 'v_base', name: 'BaseStake', value: 1, blockId: 'b_init_base' },
        { id: 'v_multiplier', name: 'Multiplier', value: 2, blockId: 'b_init_multiplier' },
        { id: 'v_prevtotal', name: 'PrevTotal', value: 0, blockId: 'b_init_prevtotal' },
        { id: 'v_tp', name: 'TakeProfit', value: 5, blockId: 'b_init_tp' },
        { id: 'v_sl', name: 'StopLoss', value: 10, blockId: 'b_init_sl' },
        ...(streakVarName ? [{ id: 'v_streak', name: streakVarName, value: 0, blockId: 'b_init_streak' }] : []),
        ...(isDirect
            ? [
                  { id: 'v_dur', name: 'Duration', value: meta.duration, blockId: 'b_init_dur' },
                  { id: 'v_pred', name: 'Prediction', value: meta.barrier ?? 5, blockId: 'b_init_pred' },
              ]
            : []),
    ];

    const predictionValue =
        meta.barrier != null
            ? `<value name="PREDICTION"><shadow type="math_number_positive"><field name="NUM">${meta.barrier}</field></shadow></value>`
            : '';

    return `<xml xmlns="http://www.w3.org/1999/xhtml" is_dbot="true" collection="false"><variables>${variables}</variables><block type="trade_definition" id="b_trade_def" deletable="false" x="0" y="0"><statement name="TRADE_OPTIONS"><block type="trade_definition_market" id="b_market" deletable="false" movable="false"><field name="MARKET_LIST">synthetic_index</field><field name="SUBMARKET_LIST">random_index</field><field name="SYMBOL_LIST">${escapeXml(
        meta.symbol
    )}</field><next><block type="trade_definition_tradetype" id="b_tradetype" deletable="false" movable="false"><field name="TRADETYPECAT_LIST">${escapeXml(
        meta.tradeTypeCategory
    )}</field><field name="TRADETYPE_LIST">${escapeXml(
        meta.tradeType
    )}</field><next><block type="trade_definition_contracttype" id="b_contracttype" deletable="false" movable="false"><field name="TYPE_LIST">${escapeXml(
        meta.contract
    )}</field><next><block type="trade_definition_candleinterval" id="b_candle" deletable="false" movable="false"><field name="CANDLEINTERVAL_LIST">60</field><next><block type="trade_definition_restartbuysell" id="b_restart_bs" deletable="false" movable="false"><field name="TIME_MACHINE_ENABLED">FALSE</field><next><block type="trade_definition_restartonerror" id="b_restart_err" deletable="false" movable="false"><field name="RESTARTONERROR">TRUE</field></block></next></block></next></block></next></block></next></block></next></block></statement><statement name="INITIALIZATION">${variablesSetChain(
        initVars
    )}</statement><statement name="SUBMARKET"><block type="trade_definition_tradeoptions" id="b_options"><mutation has_first_barrier="false" has_second_barrier="false" has_prediction="${
        meta.barrier != null
    }"></mutation><field name="DURATIONTYPE_LIST">t</field><field name="CURRENCY_LIST">USD</field><value name="DURATION"><shadow type="math_number_positive"><field name="NUM">${
        meta.duration
    }</field></shadow></value><value name="AMOUNT"><block type="variables_get" id="b_amount_var"><field name="VAR" id="v_stake">Stake</field></block></value>${predictionValue}</block></statement></block>`;
};

const DURING_PURCHASE_BLOCK = `<block type="during_purchase" id="b_during" deletable="false" x="720" y="0"><statement name="DURING_PURCHASE_STACK"><block type="controls_if" id="b_check_sell"><value name="IF0"><block type="check_sell"></block></value></block></statement></block>`;

const numXml = (value: number): string => `<block type="math_number"><field name="NUM">${value}</field></block>`;

const varGetXml = (id: string, name: string): string =>
    `<block type="variables_get"><field name="VAR" id="${id}">${name}</field></block>`;

const compareXml = (op: string, a: string, b: string, id: string): string =>
    `<block type="logic_compare" id="${id}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;

const setVarXml = (blockId: string, varId: string, varName: string, valueXml: string): string =>
    `<block type="variables_set" id="${blockId}"><field name="VAR" id="${varId}">${varName}</field><value name="VALUE">${valueXml}</value></block>`;

/** Nest statement blocks into a `<next>` chain, first block outermost. */
const chainXml = (blocks: string[]): string =>
    blocks.reduceRight((next, block) => (next ? block.replace(/<\/block>$/, `<next>${next}</next></block>`) : block), '');

const purchaseXml = (contract: string): string =>
    `<block type="purchase" id="b_purchase"><field name="PURCHASE_LIST">${escapeXml(contract)}</field></block>`;

// Snapshot cumulative profit before this cycle's purchase so after_purchase
// can tell a win from a loss (total_profit < PrevTotal) for the martingale.
const snapshotXml = (): string =>
    setVarXml('b_snapshot_total', 'v_prevtotal', 'PrevTotal', '<block type="total_profit"></block>');

// Martingale: a loss multiplies the stake by the Multiplier set in
// Run-once-at-start (any value the user wants); a win resets it to BaseStake.
const martingaleXml = (): string =>
    `<block type="controls_if" id="b_martingale"><mutation else="1"></mutation><value name="IF0">${compareXml(
        'LT',
        '<block type="total_profit"></block>',
        varGetXml('v_prevtotal', 'PrevTotal'),
        'b_mart_cmp'
    )}</value><statement name="DO0">${setVarXml(
        'b_mart_double',
        'v_stake',
        'Stake',
        `<block type="math_arithmetic"><field name="OP">MULTIPLY</field><value name="A">${varGetXml(
            'v_stake',
            'Stake'
        )}</value><value name="B">${varGetXml('v_multiplier', 'Multiplier')}</value></block>`
    )}</statement><statement name="ELSE">${setVarXml(
        'b_mart_reset',
        'v_stake',
        'Stake',
        varGetXml('v_base', 'BaseStake')
    )}</statement></block>`;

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

const lifecycleXml = (beforeStack: string): string =>
    `<block type="before_purchase" id="b_before" deletable="false" x="0" y="576"><statement name="BEFOREPURCHASE_STACK">${beforeStack}</statement></block>${DURING_PURCHASE_BLOCK}<block type="after_purchase" id="b_after" deletable="false" x="720" y="248"><statement name="AFTERPURCHASE_STACK">${chainXml([martingaleXml(), limitsGuardXml()])}</statement></block>`;

const buildDirectLifecycle = (meta: FreeBotTemplateMeta): string =>
    lifecycleXml(chainXml([snapshotXml(), purchaseXml(meta.contract)]));

/** Blank bots keep this app's mandatory placeholder lifecycle (empty purchase, like the default workspace). */
const buildBlankLifecycle = (): string => lifecycleXml(chainXml([snapshotXml(), purchaseXml('')]));

const lastDigitXml = (): string => '<block type="last_digit"></block>';

const digitCompareXml = (op: string, digit: number, id: string): string =>
    compareXml(op, lastDigitXml(), numXml(digit), id);

// Even last digits 0,2,4,6,8 as an OR chain (no modulo block is registered).
const evenDigitConditionXml = (): string =>
    [0, 2, 4, 6, 8].reduce<string>((acc, digit, index) => {
        const eq = digitCompareXml('EQ', digit, `b_even_eq_${digit}`);
        return acc
            ? `<block type="logic_operation" id="b_even_or_${index}"><field name="OP">OR</field><value name="A">${acc}</value><value name="B">${eq}</value></block>`
            : eq;
    }, '');

/** Count consecutive ticks satisfying `conditionXml`; buy once the streak reaches `threshold`. */
const streakEntryXml = (opts: {
    conditionXml: string;
    streakVarName: string;
    threshold: number;
    contract: string;
    prefix: string;
}): string => {
    const { conditionXml, streakVarName, threshold, contract, prefix } = opts;
    const counter = `<block type="controls_if" id="${prefix}_counter"><mutation else="1"></mutation><value name="IF0">${conditionXml}</value><statement name="DO0"><block type="math_change" id="${prefix}_inc"><field name="VAR" id="v_streak">${streakVarName}</field><value name="DELTA">${numXml(
        1
    )}</value></block></statement><statement name="ELSE">${setVarXml(
        `${prefix}_reset`,
        'v_streak',
        streakVarName,
        numXml(0)
    )}</statement></block>`;
    const entry = `<block type="controls_if" id="${prefix}_enter"><value name="IF0">${compareXml(
        'GTE',
        varGetXml('v_streak', streakVarName),
        numXml(threshold),
        `${prefix}_cmp`
    )}</value><statement name="DO0">${purchaseXml(contract)}</statement></block>`;
    return chainXml([counter, entry]);
};

/** Phase 3: standalone analysis entry per bot (replaces the old entry-point placeholder). */
const buildAnalysisLifecycle = (meta: FreeBotTemplateMeta): string => {
    let analysisXml: string;
    if (meta.kind === 'overunder') {
        // Janus: low side 0–barrier twice in a row, then Digit Over.
        analysisXml = streakEntryXml({
            conditionXml: digitCompareXml('LTE', meta.barrier ?? 5, 'b_cmp_low'),
            streakVarName: 'LowStreak',
            threshold: 2,
            contract: meta.contract,
            prefix: 'b_if',
        });
    } else if (meta.kind === 'evenodd') {
        // Hecate: even digit twice in a row, then Digit Even.
        analysisXml = streakEntryXml({
            conditionXml: evenDigitConditionXml(),
            streakVarName: 'EvenStreak',
            threshold: 2,
            contract: meta.contract,
            prefix: 'b_if',
        });
    } else if (meta.kind === 'matchbot') {
        // Narcissus: barrier digit twice in a row, then Digit Match.
        analysisXml = streakEntryXml({
            conditionXml: digitCompareXml('EQ', meta.barrier ?? 5, 'b_cmp_low'),
            streakVarName: 'FiveStreak',
            threshold: 2,
            contract: meta.contract,
            prefix: 'b_if',
        });
    } else {
        // Orpheus (matches): buy Differs right after the barrier digit prints.
        analysisXml = `<block type="controls_if" id="b_if_enter"><value name="IF0">${digitCompareXml(
            'EQ',
            meta.barrier ?? 7,
            'b_cmp_low'
        )}</value><statement name="DO0">${purchaseXml(meta.contract)}</statement></block>`;
    }
    return lifecycleXml(chainXml([snapshotXml(), analysisXml]));
};

const ANALYSIS_KINDS: FreeBotKind[] = ['overunder', 'evenodd', 'matches', 'matchbot'];

export function getFreeBotTemplateMeta(kind: FreeBotKind): FreeBotTemplateMeta {
    return FREE_BOT_TEMPLATES.find(template => template.kind === kind) || FREE_BOT_TEMPLATES[0];
}

export function getFreeBotTemplate(kind: FreeBotKind): GeneratedFreeBotTemplate {
    const meta = getFreeBotTemplateMeta(kind);
    const xml =
        kind === 'sample'
            ? PYTHIA_SAMPLE_XML
            : `${buildTemplateHead(meta)}${
                  kind === 'blank'
                      ? buildBlankLifecycle()
                      : ANALYSIS_KINDS.includes(kind)
                        ? buildAnalysisLifecycle(meta)
                        : buildDirectLifecycle(meta)
              }</xml>`;

    return {
        kind,
        fileName: meta.fileName,
        xml,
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
