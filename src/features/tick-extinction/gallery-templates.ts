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

const RAW_PYTHIA_SAMPLE_XML = `<xml xmlns="http://www.w3.org/1999/xhtml" is_dbot="true" collection="false">
  <!-- Pythia (standalone): Volatility 100 (1s) Digit Over 3, 1 tick. Analyses the LOW digit side: counts consecutive last digits 0-3 (<= barrier 3); at 3 in a row it buys Digit Over 3, which wins when the next last digit is 4-9. Flat $1 stake, +$5 TP / -$10 SL. -->
  <variables>
    <variable id="v_stake">Stake</variable>
    <variable id="v_streak">LowStreak</variable>
    <variable id="v_tp">TakeProfit</variable>
    <variable id="v_sl">StopLoss</variable>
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
                    </value>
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
    <statement name="BEFOREPURCHASE_STACK">
      <block type="controls_if" id="b_if_low">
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
    </statement>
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
      <block type="variables_set" id="b_after_reset">
        <field name="VAR" id="v_streak">LowStreak</field>
        <value name="VALUE">
          <block type="math_number"><field name="NUM">0</field></block>
        </value>
        <next>
          <block type="controls_if" id="b_if_limits">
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
          </block>
        </next>
      </block>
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
            'Analyses the low digit side (last digit 0–3) on Volatility 100 (1s): after three in a row, buys Digit Over 3 — wins when the next digit lands in 4–9.',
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
        description: 'Signal-driven Over / Under executor. Configure risk and market, then select an entry.',
        fileName: 'digit_over5_bot.xml',
        symbol: 'R_50',
        contract: 'DIGITOVER',
        tradeTypeCategory: 'digits',
        tradeType: 'overunder',
        barrier: 5,
        duration: 1,
        requiresEntryPoint: true,
        signalKind: 'overunder',
    },
    {
        kind: 'evenodd',
        glyph: '⇄',
        name: 'Hecate',
        epithet: 'Keeper of the Crossroads',
        description: 'Signal-driven Even / Odd executor. Configure risk and market, then select an entry.',
        fileName: 'digit_even_bot.xml',
        symbol: 'R_75',
        contract: 'DIGITEVEN',
        tradeTypeCategory: 'digits',
        tradeType: 'evenodd',
        barrier: null,
        duration: 1,
        requiresEntryPoint: true,
        signalKind: 'evenodd',
    },
    {
        kind: 'matches',
        glyph: '◎',
        name: 'Orpheus',
        epithet: 'The Backward Glance',
        description: 'Signal-driven Differs executor. The entry supplies the prediction digit.',
        fileName: 'digit_differs7_bot.xml',
        symbol: 'R_100',
        contract: 'DIGITDIFF',
        tradeTypeCategory: 'digits',
        tradeType: 'matchesdiffers',
        barrier: 7,
        duration: 1,
        requiresEntryPoint: true,
        signalKind: 'matches',
    },
    {
        kind: 'matchbot',
        glyph: '◉',
        name: 'Narcissus',
        epithet: 'The One Who Saw Himself',
        description: 'Signal-driven Matches executor. The entry supplies the prediction digit.',
        fileName: 'digit_matches5_bot.xml',
        symbol: 'R_100',
        contract: 'DIGITMATCH',
        tradeTypeCategory: 'digits',
        tradeType: 'matchesdiffers',
        barrier: 5,
        duration: 1,
        requiresEntryPoint: true,
        signalKind: 'matchbot',
    },
    {
        kind: 'risefall',
        glyph: '↗',
        name: 'Icarus',
        epithet: 'The Ascent',
        description:
            'Buys Rise on Volatility 100 (1s), for 5 ticks, on each available tick until stopped or a risk limit is reached.',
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
            'No analysis at all: buys Digit Over 5 on the next available ticks until stopped. Every execution parameter is an editable variable.',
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
        description: 'Trade parameters only, no purchase logic. Add purchase blocks before running this blank bot.',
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

const buildTemplateHead = (meta: FreeBotTemplateMeta): string => {
    const isDirect = meta.kind === 'direct';
    const variables = [
        '<variable id="v_stake">Stake</variable>',
        '<variable id="v_tp">TakeProfit</variable>',
        '<variable id="v_sl">StopLoss</variable>',
        ...(isDirect
            ? ['<variable id="v_dur">Duration</variable>', '<variable id="v_pred">Prediction</variable>']
            : []),
    ].join('');

    const initVars = [
        { id: 'v_stake', name: 'Stake', value: 1, blockId: 'b_init_stake' },
        { id: 'v_tp', name: 'TakeProfit', value: 5, blockId: 'b_init_tp' },
        { id: 'v_sl', name: 'StopLoss', value: 10, blockId: 'b_init_sl' },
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

const buildDirectLifecycle = (meta: FreeBotTemplateMeta): string =>
    `<block type="before_purchase" id="b_before" deletable="false" x="0" y="576"><statement name="BEFOREPURCHASE_STACK"><block type="purchase" id="b_purchase"><field name="PURCHASE_LIST">${escapeXml(
        meta.contract
    )}</field></block></statement></block>${DURING_PURCHASE_BLOCK}<block type="after_purchase" id="b_after" deletable="false" x="720" y="248"><statement name="AFTERPURCHASE_STACK"><block type="trade_again" id="b_trade_again"></block></statement></block>`;

/** Blank bots keep this app's mandatory placeholder lifecycle (empty purchase, like the default workspace). */
const buildBlankLifecycle = (): string =>
    `<block type="before_purchase" id="b_before" deletable="false" x="0" y="576"><statement name="BEFOREPURCHASE_STACK"><block type="purchase" id="b_purchase"><field name="PURCHASE_LIST"></field></block></statement></block>${DURING_PURCHASE_BLOCK}<block type="after_purchase" id="b_after" deletable="false" x="720" y="248"><statement name="AFTERPURCHASE_STACK"><block type="trade_again" id="b_trade_again"></block></statement></block>`;

export function getFreeBotTemplateMeta(kind: FreeBotKind): FreeBotTemplateMeta {
    return FREE_BOT_TEMPLATES.find(template => template.kind === kind) || FREE_BOT_TEMPLATES[0];
}

export function getFreeBotTemplate(kind: FreeBotKind): GeneratedFreeBotTemplate {
    const meta = getFreeBotTemplateMeta(kind);
    const xml =
        kind === 'sample'
            ? PYTHIA_SAMPLE_XML
            : `${buildTemplateHead(meta)}${kind === 'blank' ? buildBlankLifecycle() : buildDirectLifecycle(meta)}</xml>`;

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
