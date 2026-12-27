import { PYTHIA_SAMPLE_XML } from './gallery-templates';

export interface DigitBotBuildParams {
    name: string;
    symbol: string;
    market: string;
    submarket: string;
    tradeTypeCategory: string;
    tradeType: string;
    contract: string;
    candleInterval: string;
    restartOnError: boolean;
    stake: number;
    multiplier: number;
    takeProfit: number;
    stopLoss: number;
    operation: string;
    digit: number;
    streak: number;
    duration: number;
    prediction: number | null;
}

export const DIGIT_BUILDER_DEFAULTS: DigitBotBuildParams = {
    name: 'Digit Bot Auto 1',
    symbol: '1HZ100V',
    market: 'synthetic_index',
    submarket: 'random_index',
    tradeTypeCategory: 'digits',
    tradeType: 'overunder',
    contract: 'DIGITOVER',
    candleInterval: '60',
    restartOnError: true,
    stake: 1,
    multiplier: 2,
    takeProfit: 5,
    stopLoss: 10,
    operation: 'LTE',
    digit: 3,
    streak: 3,
    duration: 1,
    prediction: 3,
};

const clampNumber = (value: number, min: number, max: number, fallback: number) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
};

const cleanName = (name: string) =>
    name
        .split(/[\\/]/)
        .pop()
        ?.replace(/\.xml$/i, '')
        .replace(/[^\w .-]/g, '')
        .trim()
        .slice(0, 40) || 'Digit Bot Auto 1';

const childElements = (el: Element | undefined): Element[] =>
    el ? Array.from(el.childNodes).filter((node): node is Element => node.nodeType === 1) : [];

/** `Document.getElementById` is unreliable for XML docs without a DTD, so scan by the `id` attribute. */
const byId = (doc: Document, id: string): Element | undefined =>
    Array.from(doc.getElementsByTagName('*')).find(el => el.getAttribute('id') === id);

const directFieldEl = (block: Element | undefined, name: string): Element | undefined =>
    childElements(block).find(child => child.localName === 'field' && child.getAttribute('name') === name);

const directFieldValue = (block: Element | undefined, name: string): string =>
    directFieldEl(block, name)?.textContent?.trim() || '';

const valueEl = (block: Element | undefined, valueName: string): Element | undefined =>
    childElements(block).find(child => child.localName === 'value' && child.getAttribute('name') === valueName);

const valueHost = (block: Element | undefined, valueName: string): Element | undefined =>
    childElements(valueEl(block, valueName)).find(
        child => child.localName === 'block' || child.localName === 'shadow'
    );

/** Numeric literal held in `<value name=...><block|shadow type=math_number*><field name=NUM>`. */
const valueNumber = (block: Element | undefined, valueName: string): number | null => {
    const host = valueHost(block, valueName);
    const numField = childElements(host).find(
        child => child.localName === 'field' && child.getAttribute('name') === 'NUM'
    );
    const num = Number(numField?.textContent);
    return Number.isFinite(num) ? num : null;
};

const setDirectField = (block: Element | undefined, name: string, value: string) => {
    const field = directFieldEl(block, name);
    if (field) field.textContent = value;
};

/** Write the NUM literal inside a value's block/shadow host (init vars, comparison B operands, trade options). */
const setValueNumber = (block: Element | undefined, valueName: string, value: string) => {
    const host = valueHost(block, valueName);
    const numField = childElements(host).find(
        child => child.localName === 'field' && child.getAttribute('name') === 'NUM'
    );
    if (numField) numField.textContent = value;
};

export function parseDigitBotBuildParams(xml: string): DigitBotBuildParams {
    const defaults = { ...DIGIT_BUILDER_DEFAULTS };
    if (!xml) return defaults;
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length > 0) return defaults;

    const block = (id: string) => byId(doc, id);
    const tradeOptions = block('b_tradeoptions');

    return {
        ...defaults,
        symbol: directFieldValue(block('b_market'), 'SYMBOL_LIST') || defaults.symbol,
        market: directFieldValue(block('b_market'), 'MARKET_LIST') || defaults.market,
        submarket: directFieldValue(block('b_market'), 'SUBMARKET_LIST') || defaults.submarket,
        tradeTypeCategory: directFieldValue(block('b_tradetype'), 'TRADETYPECAT_LIST') || defaults.tradeTypeCategory,
        tradeType: directFieldValue(block('b_tradetype'), 'TRADETYPE_LIST') || defaults.tradeType,
        contract: directFieldValue(block('b_contracttype'), 'TYPE_LIST') || defaults.contract,
        candleInterval: directFieldValue(block('b_candle'), 'CANDLEINTERVAL_LIST') || defaults.candleInterval,
        restartOnError: (directFieldValue(block('b_restart_err'), 'RESTARTONERROR') || 'TRUE').toUpperCase() === 'TRUE',
        stake: valueNumber(block('b_init_stake'), 'VALUE') ?? defaults.stake,
        multiplier: clampNumber(
            valueNumber(block('b_init_multiplier'), 'VALUE') ?? defaults.multiplier,
            1.05,
            10,
            defaults.multiplier
        ),
        takeProfit: valueNumber(block('b_init_tp'), 'VALUE') ?? defaults.takeProfit,
        stopLoss: valueNumber(block('b_init_sl'), 'VALUE') ?? defaults.stopLoss,
        operation: directFieldValue(block('b_cmp_low'), 'OP') || defaults.operation,
        digit: clampNumber(valueNumber(block('b_cmp_low'), 'B') ?? defaults.digit, 0, 9, defaults.digit),
        streak: clampNumber(valueNumber(block('b_cmp_enter'), 'B') ?? defaults.streak, 1, 20, defaults.streak),
        duration: clampNumber(valueNumber(tradeOptions, 'DURATION') ?? defaults.duration, 1, 10, defaults.duration),
        prediction: clampNumber(valueNumber(tradeOptions, 'PREDICTION') ?? defaults.prediction ?? 3, 0, 9, 3),
    };
}

export function buildDigitBot(params: DigitBotBuildParams): { name: string; xml: string } {
    const doc = new DOMParser().parseFromString(PYTHIA_SAMPLE_XML, 'application/xml');
    const block = (id: string) => byId(doc, id);

    setDirectField(block('b_market'), 'SYMBOL_LIST', params.symbol);
    setDirectField(block('b_market'), 'MARKET_LIST', params.market);
    setDirectField(block('b_market'), 'SUBMARKET_LIST', params.submarket);
    setDirectField(block('b_tradetype'), 'TRADETYPECAT_LIST', params.tradeTypeCategory);
    setDirectField(block('b_tradetype'), 'TRADETYPE_LIST', params.tradeType);
    setDirectField(block('b_contracttype'), 'TYPE_LIST', params.contract);
    setDirectField(block('b_purchase'), 'PURCHASE_LIST', params.contract);
    setDirectField(block('b_candle'), 'CANDLEINTERVAL_LIST', params.candleInterval);
    setDirectField(block('b_restart_err'), 'RESTARTONERROR', params.restartOnError ? 'TRUE' : 'FALSE');

    const baseStake = String(clampNumber(Number(params.stake), 0.35, Number.MAX_SAFE_INTEGER, 1));
    setValueNumber(block('b_init_stake'), 'VALUE', baseStake);
    // Martingale resets to BaseStake after a win; keep it equal to the base stake.
    setValueNumber(block('b_init_base'), 'VALUE', baseStake);
    setValueNumber(
        block('b_init_multiplier'),
        'VALUE',
        String(clampNumber(Number(params.multiplier), 1.05, 10, 2))
    );
    setValueNumber(
        block('b_init_tp'),
        'VALUE',
        String(clampNumber(Number(params.takeProfit), 0, Number.MAX_SAFE_INTEGER, 5))
    );
    setValueNumber(
        block('b_init_sl'),
        'VALUE',
        String(clampNumber(Number(params.stopLoss), 0, Number.MAX_SAFE_INTEGER, 10))
    );

    setDirectField(block('b_cmp_low'), 'OP', params.operation || 'LTE');
    setValueNumber(block('b_cmp_low'), 'B', String(clampNumber(Number(params.digit), 0, 9, 3)));
    setValueNumber(block('b_cmp_enter'), 'B', String(clampNumber(Number(params.streak), 1, 20, 3)));

    setValueNumber(block('b_tradeoptions'), 'DURATION', String(clampNumber(Number(params.duration), 1, 10, 1)));
    if (params.prediction != null && Number.isFinite(Number(params.prediction))) {
        setValueNumber(block('b_tradeoptions'), 'PREDICTION', String(clampNumber(Number(params.prediction), 0, 9, 3)));
    }

    return {
        name: cleanName(params.name),
        xml: new XMLSerializer().serializeToString(doc.documentElement),
    };
}
