import fs from 'fs';
import path from 'path';
import { FREE_BOT_TEMPLATES, getFreeBotTemplate } from '../gallery-templates';

/**
 * Functional audit: every gallery bot must load into the engine cleanly —
 * well-formed XML, only engine-registered block types, consistent variable
 * wiring, complete trade definition, and purchase logic matching its card.
 * Sentinel-90 additionally gets state-machine checks (recovery ladder,
 * per-leg barrier presets, bust cooldown).
 */

const elementChildren = (el: Element): Element[] =>
    Array.from(el.childNodes).filter((node): node is Element => node.nodeType === 1);

const blocksByType = (doc: Document, type: string): Element[] =>
    Array.from(doc.getElementsByTagName('block')).filter(el => el.getAttribute('type') === type);

const firstBlock = (doc: Document, type: string): Element | undefined => blocksByType(doc, type)[0];

const byIdAttr = (doc: Document, id: string): Element | undefined =>
    Array.from(doc.getElementsByTagName('*')).find(el => el.getAttribute('id') === id);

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

/** Numeric literal set by a variables_set block id (`<value name="VALUE"><block type="math_number">`). */
const setNumberById = (doc: Document, id: string): number | null => {
    const block = byIdAttr(doc, id);
    const valueEl = block
        ? elementChildren(block).find(c => c.localName === 'value' && c.getAttribute('name') === 'VALUE')
        : undefined;
    const numBlock = valueEl?.getElementsByTagName('block')[0];
    const num = Number(directField(numBlock, 'NUM'));
    return Number.isFinite(num) ? num : null;
};

const auditSentinelXml = (xml: string): void => {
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

    // At most one <next> per block, or Blockly's XML loader throws
    // "Next statement is already connected" and the stack never loads.
    Array.from(doc.getElementsByTagName('block')).forEach(el => {
        const nextCount = elementChildren(el).filter(c => c.localName === 'next').length;
        expect(nextCount).toBeLessThanOrEqual(1);
    });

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
    [
        'Stake',
        'BaseStake',
        'RecoveryStake1',
        'RecoveryStake2',
        'PrevTotal',
        'TakeProfit',
        'StopLoss',
        'RecoveryLevel',
        'Barrier',
        'NextIsOver',
        'TicksSinceExtreme',
        'Cooldown',
    ].forEach(name => {
        const id = Array.from(declared.entries()).find(([, n]) => n === name)?.[0];
        expect(id).toBeDefined();
        expect(initializedIds.has(id || '')).toBe(true);
    });

    // Run-once-at-start values: $1 base, $2 / $8.86 recovery stakes, +$3 / −$12 limits.
    expect(setNumberById(doc, 'b_init_stake')).toBe(1);
    expect(setNumberById(doc, 'b_init_rec1')).toBe(2);
    expect(setNumberById(doc, 'b_init_rec2')).toBe(8.86);
    expect(setNumberById(doc, 'b_init_tp')).toBe(3);
    expect(setNumberById(doc, 'b_init_sl')).toBe(12);
    expect(setNumberById(doc, 'b_init_level')).toBe(0);
    expect(setNumberById(doc, 'b_init_barrier')).toBe(0);
    expect(setNumberById(doc, 'b_init_nextover')).toBe(1);

    // Trade definition chain: both Over/Under contracts enabled, V100 (1s) symbol.
    expect(chainTypes(statementOf(tradeDef, 'TRADE_OPTIONS'))).toEqual([
        'trade_definition_market',
        'trade_definition_tradetype',
        'trade_definition_contracttype',
        'trade_definition_candleinterval',
        'trade_definition_restartbuysell',
        'trade_definition_restartonerror',
    ]);
    expect(directField(firstBlock(doc, 'trade_definition_market'), 'SYMBOL_LIST')).toBe('1HZ100V');
    expect(directField(firstBlock(doc, 'trade_definition_contracttype'), 'TYPE_LIST')).toBe('both');

    // Trade options: stake from the Stake variable, duration 1 tick, prediction from the Barrier variable.
    const options = firstBlock(doc, 'trade_definition_tradeoptions');
    expect(options).toBeDefined();
    expect(directField(options, 'DURATIONTYPE_LIST')).toBe('t');
    const amountValue = elementChildren(options!).find(
        c => c.localName === 'value' && c.getAttribute('name') === 'AMOUNT'
    );
    expect(
        Array.from(amountValue?.getElementsByTagName('block') || []).some(
            b =>
                b.getAttribute('type') === 'variables_get' &&
                elementChildren(b).find(c => c.localName === 'field')?.textContent === 'Stake'
        )
    ).toBe(true);
    const predictionValue = elementChildren(options!).find(
        c => c.localName === 'value' && c.getAttribute('name') === 'PREDICTION'
    );
    expect(
        Array.from(predictionValue?.getElementsByTagName('block') || []).some(
            b =>
                b.getAttribute('type') === 'variables_get' &&
                elementChildren(b).find(c => c.localName === 'field')?.textContent === 'Barrier'
        )
    ).toBe(true);

    // Lifecycle: purchases in before, check_sell during, exactly one trade_again (limits-guarded) after.
    expect(firstBlock(doc, 'before_purchase')).toBeDefined();
    expect(firstBlock(doc, 'during_purchase')).toBeDefined();
    expect(firstBlock(doc, 'after_purchase')).toBeDefined();
    expect(blocksByType(doc, 'check_sell').length).toBeGreaterThan(0);
    expect(blocksByType(doc, 'trade_again')).toHaveLength(1);

    // Purchases: only Digit Over / Digit Under, and both sides are wired.
    const purchases = blocksByType(doc, 'purchase');
    expect(purchases.length).toBeGreaterThanOrEqual(2);
    const purchaseContracts = new Set(purchases.map(p => directField(p, 'PURCHASE_LIST')));
    expect(purchaseContracts).toEqual(new Set(['DIGITOVER', 'DIGITUNDER']));

    // PrevTotal snapshot before purchase (win/loss detection in after-purchase).
    const before = firstBlock(doc, 'before_purchase')!;
    const beforeSets = Array.from(before.getElementsByTagName('block')).filter(
        b => b.getAttribute('type') === 'variables_set'
    );
    expect(
        beforeSets.some(b => elementChildren(b).find(c => c.localName === 'field')?.textContent === 'PrevTotal')
    ).toBe(true);
    // Analysis inspects last_digit in before-purchase (extreme spacing + primary band gate).
    expect(Array.from(before.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(true);

    // Recovery ladder presets: R1 barrier 3/6 at RecoveryStake1, R2 barrier 2/7 at RecoveryStake2.
    expect(setNumberById(doc, 'b_rec1_barrier_over')).toBe(3);
    expect(setNumberById(doc, 'b_rec1_barrier_under')).toBe(6);
    expect(setNumberById(doc, 'b_rec2_barrier_over')).toBe(2);
    expect(setNumberById(doc, 'b_rec2_barrier_under')).toBe(7);
    expect(setNumberById(doc, 'b_rec1_level')).toBe(1);
    expect(setNumberById(doc, 'b_rec2_level')).toBe(2);

    // Primary alternation presets: Over 0 (barrier 0) ⇄ Under 9 (barrier 9).
    expect(setNumberById(doc, 'b_win_reset_barrier9')).toBe(9);
    expect(setNumberById(doc, 'b_win_reset_barrier0')).toBe(0);

    // Bust: three straight losses reset the cycle and cool down 25 ticks.
    expect(setNumberById(doc, 'b_bust_cooldown')).toBe(25);
    expect(byIdAttr(doc, 'b_bust_reset_level')).toBeDefined();

    // No blind martingale multiplication: recovery uses fixed payout-sized stakes.
    expect(blocksByType(doc, 'math_arithmetic')).toHaveLength(0);
};

describe('every gallery bot is functional', () => {
    it('the gallery contains Sentinel-90 only', () => {
        expect(FREE_BOT_TEMPLATES).toHaveLength(1);
        expect(FREE_BOT_TEMPLATES[0].kind).toBe('sentinel');
        expect(FREE_BOT_TEMPLATES[0].name).toBe('Sentinel-90');
    });

    FREE_BOT_TEMPLATES.forEach(template => {
        it(`${template.name} (${template.kind}) loads and wires correctly`, () => {
            const bot = getFreeBotTemplate(template.kind);
            auditSentinelXml(bot.xml);
        });
    });

    it('analysis inspects last_digit before buying', () => {
        const doc = parseXml(getFreeBotTemplate('sentinel').xml);
        const before = firstBlock(doc, 'before_purchase')!;
        expect(Array.from(before.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(
            true
        );
    });
});
