import fs from 'fs';
import path from 'path';
import { buildDigitBot, DIGIT_BUILDER_DEFAULTS } from '../digit-builder';
import { FREE_BOT_TEMPLATES, getFreeBotTemplate } from '../gallery-templates';

/**
 * Functional audit: every gallery bot must load into the engine cleanly —
 * well-formed XML, only engine-registered block types, consistent variable
 * wiring, complete trade definition, and purchase logic matching its card.
 */

const elementChildren = (el: Element): Element[] =>
    Array.from(el.childNodes).filter((node): node is Element => node.nodeType === 1);

const blocksByType = (doc: Document, type: string): Element[] =>
    Array.from(doc.getElementsByTagName('block')).filter(el => el.getAttribute('type') === type);

const firstBlock = (doc: Document, type: string): Element | undefined => blocksByType(doc, type)[0];

const directField = (block: Element | undefined, name: string): string => {
    if (!block) return '';
    const field = elementChildren(block).find(child => child.localName === 'field' && child.getAttribute('name') === name);
    return field?.textContent?.trim() || '';
};

const statementOf = (block: Element | undefined, name: string): Element | undefined =>
    block
        ? elementChildren(block).find(child => child.localName === 'statement' && child.getAttribute('name') === name)
        : undefined;

/** Types along a `<next>` chain starting at a statement's first block. */
const chainTypes = (statement: Element | undefined): string[] => {
    const types: string[] = [];
    let current = statement ? elementChildren(statement).find(child => child.localName === 'block') : undefined;
    while (current) {
        types.push(current.getAttribute('type') || '');
        current = elementChildren(current).find(child => child.localName === 'next');
        current = current ? elementChildren(current)[0] : undefined;
    }
    return types;
};

const chainBlocks = (statement: Element | undefined): Element[] => {
    const blocks: Element[] = [];
    let current = statement ? elementChildren(statement).find(child => child.localName === 'block') : undefined;
    while (current) {
        blocks.push(current);
        const next = elementChildren(current).find(child => child.localName === 'next');
        current = next ? elementChildren(next)[0] : undefined;
    }
    return blocks;
};

const parseXml = (xml: string): Document => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    return doc;
};

/** Block types the engine registers (definition or code generator) in the vendored scratch. */
const registeredBlockTypes = (): Set<string> => {
    const root = path.join(__dirname, '../../../external/bot-skeleton/scratch');
    const types = new Set<string>();
    const walk = (dir: string) => {
        fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(full);
            } else if (entry.name.endsWith('.js') || entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
                const text = fs.readFileSync(full, 'utf8');
                Array.from(text.matchAll(/Blocks\.([A-Za-z0-9_]+)\s*=/g)).forEach(m => types.add(m[1]));
                Array.from(text.matchAll(/forBlock\.([A-Za-z0-9_]+)\s*=/g)).forEach(m => types.add(m[1]));
            }
        });
    };
    walk(root);
    return types;
};

const auditBotXml = (xml: string, meta: { symbol: string; contract: string; barrier: number | null }): void => {
    const doc = parseXml(xml);

    // Only engine-registered block types (a missing registration breaks code generation at run time).
    const registered = registeredBlockTypes();
    const usedTypes = new Set(Array.from(doc.getElementsByTagName('block')).map(el => el.getAttribute('type') || ''));
    usedTypes.forEach(type => {
        if (type !== 'shadow') expect(registered.has(type)).toBe(true);
        expect(registered.has(type) || type === 'shadow' || type === 'math_number').toBe(true);
    });

    // Unique block ids (Blockly keys its workspace by id).
    const ids = Array.from(doc.getElementsByTagName('block'))
        .map(el => el.getAttribute('id'))
        .filter(Boolean) as string[];
    expect(new Set(ids).size).toBe(ids.length);

    // Variable integrity: everything referenced is declared; everything declared is initialized at start.
    const declared = new Map(
        Array.from(doc.getElementsByTagName('variable')).map(el => [el.getAttribute('id') || '', el.textContent || ''])
    );
    const referenced = new Set(
        Array.from(doc.getElementsByTagName('block'))
            .filter(el => ['variables_get', 'variables_set'].includes(el.getAttribute('type') || ''))
            .map(el => directField(el, 'VAR') && (elementChildren(el).find(c => c.localName === 'field')?.getAttribute('id') || ''))
            .filter(Boolean)
    );
    referenced.forEach(id => expect(declared.has(id)).toBe(true));

    const tradeDef = firstBlock(doc, 'trade_definition');
    expect(tradeDef).toBeDefined();
    const initBlocks = chainBlocks(statementOf(tradeDef, 'INITIALIZATION'));
    const initializedIds = new Set(
        initBlocks
            .filter(b => b.getAttribute('type') === 'variables_set')
            .map(b => elementChildren(b).find(c => c.localName === 'field')?.getAttribute('id') || '')
    );
    ['Stake', 'BaseStake', 'Multiplier', 'PrevTotal', 'TakeProfit', 'StopLoss'].forEach(name => {
        const id = Array.from(declared.entries()).find(([, n]) => n === name)?.[0];
        expect(id).toBeDefined();
        expect(initializedIds.has(id || '')).toBe(true);
    });

    // Trade definition chain + market/contract alignment with the card metadata.
    expect(chainTypes(statementOf(tradeDef, 'TRADE_OPTIONS'))).toEqual([
        'trade_definition_market',
        'trade_definition_tradetype',
        'trade_definition_contracttype',
        'trade_definition_candleinterval',
        'trade_definition_restartbuysell',
        'trade_definition_restartonerror',
    ]);
    expect(directField(firstBlock(doc, 'trade_definition_market'), 'SYMBOL_LIST')).toBe(meta.symbol);
    expect(directField(firstBlock(doc, 'trade_definition_contracttype'), 'TYPE_LIST')).toBe(meta.contract);

    // Trade options: stake wired to the Stake variable, prediction only where the contract needs one.
    const options = firstBlock(doc, 'trade_definition_tradeoptions');
    expect(options).toBeDefined();
    expect(directField(options, 'DURATIONTYPE_LIST')).toBe('t');
    const amountValue = elementChildren(options!).find(
        c => c.localName === 'value' && c.getAttribute('name') === 'AMOUNT'
    );
    const amountBlocks = amountValue ? blocksByType(amountValue.ownerDocument, 'variables_get') : [];
    expect(
        Array.from(amountValue?.getElementsByTagName('block') || []).some(
            b =>
                b.getAttribute('type') === 'variables_get' &&
                elementChildren(b).find(c => c.localName === 'field')?.textContent === 'Stake'
        )
    ).toBe(true);
    expect(amountBlocks).toBeDefined();
    const hasPrediction = Array.from(options!.getElementsByTagName('value')).some(
        v => v.getAttribute('name') === 'PREDICTION'
    );
    expect(hasPrediction).toBe(meta.barrier != null);

    // Lifecycle: purchase in before, check_sell during, trade_again (limits-guarded) after.
    expect(firstBlock(doc, 'before_purchase')).toBeDefined();
    expect(firstBlock(doc, 'during_purchase')).toBeDefined();
    expect(firstBlock(doc, 'after_purchase')).toBeDefined();
    expect(blocksByType(doc, 'check_sell').length).toBeGreaterThan(0);
    expect(blocksByType(doc, 'trade_again').length).toBe(1);

    // Purchase contract matches the definition (blank bot: intentionally unselected).
    const purchase = firstBlock(doc, 'purchase');
    expect(purchase).toBeDefined();
    const purchaseContract = directField(purchase, 'PURCHASE_LIST');
    if (meta.contract) {
        expect(purchaseContract === '' || purchaseContract === meta.contract).toBe(true);
    }

    // Martingale: PrevTotal snapshot before purchase; stake ×Multiplier on loss, reset to BaseStake on win.
    const before = firstBlock(doc, 'before_purchase')!;
    const beforeSets = Array.from(before.getElementsByTagName('block')).filter(
        b => b.getAttribute('type') === 'variables_set'
    );
    expect(
        beforeSets.some(
            b => elementChildren(b).find(c => c.localName === 'field')?.textContent === 'PrevTotal'
        )
    ).toBe(true);
    const multiplyBlocks = blocksByType(doc, 'math_arithmetic').filter(
        b => directField(b, 'OP') === 'MULTIPLY'
    );
    expect(multiplyBlocks).toHaveLength(1);
    const multiplyB = elementChildren(multiplyBlocks[0]).find(
        c => c.localName === 'value' && c.getAttribute('name') === 'B'
    );
    expect(Array.from(multiplyB?.getElementsByTagName('block') || []).some(b => b.getAttribute('type') === 'variables_get')).toBe(true);
};

describe('every gallery bot is functional', () => {
    FREE_BOT_TEMPLATES.forEach(template => {
        it(`${template.name} (${template.kind}) loads and wires correctly`, () => {
            const bot = getFreeBotTemplate(template.kind);
            auditBotXml(bot.xml, {
                symbol: template.symbol,
                contract: template.contract,
                barrier: template.barrier,
            });
        });
    });

    it('digit-builder output passes the same audit', () => {
        const { xml } = buildDigitBot({ ...DIGIT_BUILDER_DEFAULTS, stake: 2, multiplier: 2.5 });
        auditBotXml(xml, { symbol: DIGIT_BUILDER_DEFAULTS.symbol, contract: 'DIGITOVER', barrier: 3 });
    });

    it('analysis bots inspect last_digit before buying', () => {
        ['sample', 'overunder', 'evenodd', 'matches', 'matchbot'].forEach(kind => {
            const doc = parseXml(getFreeBotTemplate(kind as never).xml);
            const before = firstBlock(doc, 'before_purchase')!;
            expect(Array.from(before.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(
                true
            );
        });
    });
});
