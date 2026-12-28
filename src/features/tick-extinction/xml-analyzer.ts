export type StrategyIssueLevel = 'info' | 'warn' | 'err';

export interface StrategyIssue {
    level: StrategyIssueLevel;
    text: string;
}

export interface StrategyAnalysis {
    /** Structural acceptance mirroring DBots `add()`/`parse()`: well-formed Blockly XML with a top-level block and a trade definition and/or before-purchase root. */
    valid: boolean;
    hasErrors: boolean;
    symbol: string;
    market: string;
    submarket: string;
    tradeTypeCategory: string;
    tradeType: string;
    contract: string;
    purchaseContract: string;
    duration: number | null;
    durationUnit: string;
    barrier: number | null;
    finalBarrier: number | null;
    vars: Record<string, number | string>;
    issues: StrategyIssue[];
    blockCount: number;
    blockTypes: string[];
    outline: string[];
    hasTradeDefinition: boolean;
    hasBeforePurchase: boolean;
    hasDuringPurchase: boolean;
    hasAfterPurchase: boolean;
    hasPurchase: boolean;
    restartOnError: boolean;
    restartBuySell: boolean;
    candleInterval: string;
}

export const DIGIT_CONTRACTS = ['DIGITOVER', 'DIGITUNDER', 'DIGITEVEN', 'DIGITODD', 'DIGITMATCH', 'DIGITDIFF'] as const;

// Digit-over/under split the last digit at a barrier: digits ABOVE the
// barrier WIN on Digit Over, digits at or BELOW it LOSE. Naming only the
// barrier ("≤ 2") hides which side is being analysed, so state the side too.
export const digitAnalysisSide = (contract: string, barrier: number): string => {
    if (contract === 'DIGITOVER') return `low side 0–${barrier} analysed; buy wins on digits ${barrier + 1}–9`;
    if (contract === 'DIGITUNDER') return `digits 0–${barrier - 1} analysed; buy wins on digits below ${barrier}`;
    if (contract === 'DIGITEVEN') return 'even digits 0, 2, 4, 6, 8 analysed';
    if (contract === 'DIGITODD') return 'odd digits 1, 3, 5, 7, 9 analysed';
    if (contract === 'DIGITMATCH') return `only last digit ${barrier} analysed`;
    if (contract === 'DIGITDIFF') return `every digit except ${barrier} analysed`;
    return '';
};

export const CONTRACT_LABELS: Record<string, string> = {
    DIGITOVER: 'Digit Over',
    DIGITUNDER: 'Digit Under',
    DIGITEVEN: 'Digit Even',
    DIGITODD: 'Digit Odd',
    DIGITMATCH: 'Digits Match',
    DIGITDIFF: 'Digits Differ',
    CALL: 'Rise',
    PUT: 'Fall',
    RISE: 'Rise',
    FALL: 'Fall',
};

const elementChildren = (el: Element): Element[] =>
    Array.from(el.childNodes).filter((node): node is Element => node.nodeType === 1);

const directField = (block: Element, names: string[]): string => {
    const field = elementChildren(block).find(
        child => child.localName === 'field' && names.includes(child.getAttribute('name') || '')
    );
    return field?.textContent?.trim() || '';
};

const blocksByType = (doc: Document, type: string): Element[] =>
    Array.from(doc.getElementsByTagName('block')).filter(el => el.getAttribute('type') === type);

const firstBlock = (doc: Document, type: string): Element | undefined => blocksByType(doc, type)[0];

const numericFieldInValue = (root: Element, valueName: string): number | null => {
    const valueEl = elementChildren(root).find(
        child => child.localName === 'value' && child.getAttribute('name') === valueName
    );
    if (!valueEl) return null;

    const host = elementChildren(valueEl).find(child => child.localName === 'block' || child.localName === 'shadow');
    const numBlock =
        host?.getAttribute('type') === 'math_number' || host?.getAttribute('type') === 'math_number_positive'
            ? host
            : elementChildren(valueEl)
                  .flatMap(child => [child, ...Array.from(child.getElementsByTagName('block'))])
                  .find(el => ['math_number', 'math_number_positive'].includes(el.getAttribute('type') || ''));

    if (!numBlock) return null;
    const num = Number(directField(numBlock, ['NUM']));
    return Number.isFinite(num) ? num : null;
};

const literalValue = (valueEl: Element): number | string | undefined => {
    const host = elementChildren(valueEl).find(child => child.localName === 'block' || child.localName === 'shadow');
    if (!host) return undefined;

    const type = host.getAttribute('type');
    if (type === 'math_number' || type === 'math_number_positive') {
        const num = Number(directField(host, ['NUM']));
        return Number.isFinite(num) ? num : undefined;
    }
    if (type === 'text') return directField(host, ['TEXT']);
    return undefined;
};

const normalizeContract = (contract: string): string => {
    if (contract === 'RISE') return 'CALL';
    if (contract === 'FALL') return 'PUT';
    return contract;
};

const buildOutline = (doc: Document, root: Element): string[] => {
    const lines: string[] = [];

    const push = (text: string) => {
        if (lines.length < 180) lines.push(text);
    };

    const emit = (block: Element, depth: number) => {
        if (lines.length >= 180) return;
        const type = block.getAttribute('type') || block.localName;
        const indent = '  '.repeat(Math.min(depth, 10));
        push(`${indent}${type}`);

        elementChildren(block).forEach(child => {
            if (child.localName === 'value' || child.localName === 'statement') {
                const label = child.getAttribute('name') || child.localName;
                push(`${'  '.repeat(Math.min(depth + 1, 10))}${child.localName === 'statement' ? '▸' : '↳'} ${label}`);
                elementChildren(child)
                    .filter(node => node.localName === 'block' || node.localName === 'shadow')
                    .forEach(node => emit(node, depth + 2));
            }
            if (child.localName === 'next') {
                elementChildren(child)
                    .filter(node => node.localName === 'block')
                    .forEach(node => emit(node, depth));
            }
        });
    };

    elementChildren(root)
        .filter(child => child.localName === 'block')
        .forEach(block => emit(block, 0));

    return lines;
};

const emptyAnalysis = (issue: string): StrategyAnalysis => ({
    valid: false,
    hasErrors: true,
    symbol: '',
    market: '',
    submarket: '',
    tradeTypeCategory: '',
    tradeType: '',
    contract: '',
    purchaseContract: '',
    duration: null,
    durationUnit: '',
    barrier: null,
    finalBarrier: null,
    vars: {},
    issues: [{ level: 'err', text: issue }],
    blockCount: 0,
    blockTypes: [],
    outline: [],
    hasTradeDefinition: false,
    hasBeforePurchase: false,
    hasDuringPurchase: false,
    hasAfterPurchase: false,
    hasPurchase: false,
    restartOnError: false,
    restartBuySell: false,
    candleInterval: '',
});

export function analyzeStrategyXml(xmlText: string): StrategyAnalysis {
    if (typeof xmlText !== 'string' || !xmlText.trim()) {
        return emptyAnalysis('That XML file has no content.');
    }

    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length > 0) {
        return emptyAnalysis('This is not a readable Deriv Bot XML file.');
    }

    const root = doc.documentElement;
    if (!root || root.localName !== 'xml') {
        return emptyAnalysis('This is not a Deriv Bot XML file.');
    }

    const topBlocks = elementChildren(root).filter(child => child.localName === 'block');
    if (topBlocks.length === 0) {
        return emptyAnalysis('No top-level blocks were found in this XML file.');
    }

    const hasTradeDefinition = topBlocks.some(block => block.getAttribute('type') === 'trade_definition');
    const hasBeforePurchase = topBlocks.some(block => block.getAttribute('type') === 'before_purchase');
    if (!hasTradeDefinition && !hasBeforePurchase) {
        return {
            ...emptyAnalysis('No trade definition or before-purchase block was found.'),
            blockCount: blocksByType(doc, 'purchase').length,
        };
    }

    const allBlocks = Array.from(doc.getElementsByTagName('block'));
    const blockTypes: string[] = [];
    allBlocks.forEach(block => {
        const type = block.getAttribute('type') || '';
        if (type && !blockTypes.includes(type)) blockTypes.push(type);
    });

    const marketBlock = firstBlock(doc, 'trade_definition_market');
    const symbol = marketBlock ? directField(marketBlock, ['SYMBOL_LIST']) : '';
    const market = marketBlock ? directField(marketBlock, ['MARKET_LIST']) : '';
    const submarket = marketBlock ? directField(marketBlock, ['SUBMARKET_LIST']) : '';

    const tradetypeBlock = firstBlock(doc, 'trade_definition_tradetype');
    const tradeTypeCategory = tradetypeBlock
        ? directField(tradetypeBlock, ['TRADETYPECAT_LIST', 'TRADETYPE_CATEGORY_LIST', 'TRADETYPECAT'])
        : '';
    const tradeType = tradetypeBlock ? directField(tradetypeBlock, ['TRADETYPE_LIST']) : '';

    const contractBlock = firstBlock(doc, 'trade_definition_contracttype');
    const contract = normalizeContract(contractBlock ? directField(contractBlock, ['TYPE_LIST']) : '');

    const purchaseBlocks = blocksByType(doc, 'purchase');
    const purchaseContract = normalizeContract(
        purchaseBlocks.map(block => directField(block, ['PURCHASE_LIST'])).find(Boolean) || contract
    );

    const tradeOptions =
        firstBlock(doc, 'trade_definition_tradeoptions') || firstBlock(doc, 'trade_definition_tradeoptions_payout');
    const duration = tradeOptions ? numericFieldInValue(tradeOptions, 'DURATION') : null;
    const durationUnit = tradeOptions ? directField(tradeOptions, ['DURATIONTYPE_LIST']) : '';
    const barrier = tradeOptions ? numericFieldInValue(tradeOptions, 'PREDICTION') : null;
    // A variable-driven prediction (e.g. Sentinel-90's Barrier) has no literal barrier to report.
    const predictionValueEl = tradeOptions
        ? elementChildren(tradeOptions).find(
              child => child.localName === 'value' && child.getAttribute('name') === 'PREDICTION'
          )
        : undefined;
    const predictionIsVariable = predictionValueEl
        ? Array.from(predictionValueEl.getElementsByTagName('block')).some(
              block => block.getAttribute('type') === 'variables_get'
          )
        : false;
    const isDigitContract = (DIGIT_CONTRACTS as readonly string[]).includes(contract || purchaseContract);
    const finalBarrier = barrier ?? (isDigitContract && !predictionIsVariable ? 3 : null);

    const vars: Record<string, number | string> = {};
    blocksByType(doc, 'variables_set').forEach(block => {
        const name = directField(block, ['VAR']);
        const valueEl = elementChildren(block).find(
            child => child.localName === 'value' && child.getAttribute('name') === 'VALUE'
        );
        if (!name || !valueEl || Object.prototype.hasOwnProperty.call(vars, name)) return;
        const literal = literalValue(valueEl);
        if (literal !== undefined) vars[name] = literal;
    });

    const beforeBlock = topBlocks.find(block => block.getAttribute('type') === 'before_purchase');
    const hasPurchase = beforeBlock
        ? Array.from(beforeBlock.getElementsByTagName('block')).some(block => block.getAttribute('type') === 'purchase')
        : purchaseBlocks.length > 0;

    const restartBlock = firstBlock(doc, 'trade_definition_restartonerror');
    const restartOnError = restartBlock ? directField(restartBlock, ['RESTARTONERROR']).toUpperCase() === 'TRUE' : false;
    const restartBuyBlock = firstBlock(doc, 'trade_definition_restartbuysell');
    const restartBuySell = restartBuyBlock
        ? directField(restartBuyBlock, ['TIME_MACHINE_ENABLED']).toUpperCase() === 'TRUE'
        : false;
    const candleBlock = firstBlock(doc, 'trade_definition_candleinterval');
    const candleInterval = candleBlock ? directField(candleBlock, ['CANDLEINTERVAL_LIST']) : '';

    const issues: StrategyIssue[] = [];
    if (!symbol) {
        issues.push({ level: 'err', text: 'No market is set in the trade definition.' });
    }
    if (!contract && !purchaseContract) {
        issues.push({ level: 'err', text: 'No contract type is set in the trade definition.' });
    }
    if (isDigitContract && barrier == null && !predictionIsVariable) {
        issues.push({
            level: 'warn',
            text: 'A digit contract needs a barrier, but the file carries no prediction value. Defaulting to 3.',
        });
    }
    if (!hasPurchase) {
        issues.push({
            level: 'warn',
            text: 'No purchase block in before_purchase. Add purchase logic before running this bot.',
        });
    } else if (!purchaseBlocks.some(block => directField(block, ['PURCHASE_LIST']))) {
        issues.push({
            level: 'warn',
            text: 'The purchase block has no contract selected yet. Choose one in Bot Builder before running.',
        });
    }
    if (durationUnit && !['s', 't', 'm', 'h', 'd'].includes(durationUnit)) {
        issues.push({
            level: 'warn',
            text: `Duration unit “${durationUnit}” is passed through as-is; Deriv may reject it.`,
        });
    }
    const hasMartingale =
        blocksByType(doc, 'math_arithmetic').some(block => directField(block, ['OP']) === 'MULTIPLY') &&
        blocksByType(doc, 'total_profit').length > 0;
    if (hasMartingale) {
        issues.push({
            level: 'info',
            text: 'Martingale staking detected — after a loss the stake is multiplied (set Multiplier in Run-once-at-start); after a win it resets to BaseStake.',
        });
    }
    if (restartOnError) {
        issues.push({
            level: 'info',
            text: '“Restart on error” is set in the file; the runner keeps running after a rejected order.',
        });
    }
    if ('RecoveryLevel' in vars && 'RecoveryStake1' in vars) {
        issues.push({
            level: 'info',
            text: 'Sentinel-90 recovery ladder detected — contract-switch recovery (Over 3/Under 6, then Over 2/Under 7) with stakes set in Run-once-at-start.',
        });
    }


    const hasErrors = issues.some(issue => issue.level === 'err');
    if (!hasErrors) {
        const contractLabel = CONTRACT_LABELS[contract || purchaseContract] || contract || purchaseContract;
        const durationText = duration != null ? ` · ${duration}${durationUnit ? ` ${durationUnit}` : ''}` : '';
        const side = isDigitContract && finalBarrier != null ? digitAnalysisSide(contract || purchaseContract, finalBarrier) : '';
        const barrierText =
            isDigitContract && finalBarrier != null ? ` · barrier ${finalBarrier}${side ? ` (${side})` : ''}` : '';
        issues.unshift({
            level: 'info',
            text: `Parsed ${allBlocks.length} blocks · ${symbol} · ${contractLabel}${barrierText}${durationText}`,
        });
    }

    return {
        valid: true,
        hasErrors,
        symbol,
        market,
        submarket,
        tradeTypeCategory,
        tradeType,
        contract,
        purchaseContract,
        duration,
        durationUnit,
        barrier,
        finalBarrier,
        vars,
        issues,
        blockCount: allBlocks.length,
        blockTypes,
        outline: buildOutline(doc, root),
        hasTradeDefinition,
        hasBeforePurchase,
        hasDuringPurchase: topBlocks.some(block => block.getAttribute('type') === 'during_purchase'),
        hasAfterPurchase: topBlocks.some(block => block.getAttribute('type') === 'after_purchase'),
        hasPurchase,
        restartOnError,
        restartBuySell,
        candleInterval,
    };
}

export function normalizeXmlForDedup(xml: string): string {
    return xml.replace(/\s+/g, '');
}
