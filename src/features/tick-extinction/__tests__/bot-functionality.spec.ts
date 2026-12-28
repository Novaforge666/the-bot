import fs from 'fs';
import path from 'path';
import { FREE_BOT_TEMPLATES, type FreeBotKind,getFreeBotTemplate } from '../gallery-templates';

/**
 * Functional audit: every gallery bot must load into the engine cleanly —
 * well-formed XML, only engine-registered block types, consistent variable
 * wiring, complete trade definition, and purchase logic matching its card.
 * Per-bot state-machine checks verify the recovery presets and init values.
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

/** Numeric literal inside a value of the block with this id. */
const valueNumberById = (doc: Document, id: string, valueName: string): number | null => {
    const block = byIdAttr(doc, id);
    const valueEl = block
        ? elementChildren(block).find(c => c.localName === 'value' && c.getAttribute('name') === valueName)
        : undefined;
    const numBlock = Array.from(valueEl?.getElementsByTagName('block') || []).find(b =>
        ['math_number', 'math_number_positive'].includes(b.getAttribute('type') || '')
    );
    const num = Number(directField(numBlock, 'NUM'));
    return Number.isFinite(num) ? num : null;
};

const setNumberById = (doc: Document, id: string): number | null => valueNumberById(doc, id, 'VALUE');

interface BotExpectation {
    tradeType: string;
    prediction: 'variable' | 'none';
    purchaseContracts: string[];
    initVars: Record<string, number>;
}

const EXPECTED: Record<FreeBotKind, BotExpectation> = {
    rebound: {
        tradeType: 'overunder',
        prediction: 'variable',
        purchaseContracts: ['DIGITOVER', 'DIGITUNDER'],
        initVars: {
            Stake: 1,
            BaseStake: 1,
            RecoveryStake1: 2,
            RecoveryStake2: 4,
            PrevTotal: 0,
            TakeProfit: 3,
            StopLoss: 7,
            Barrier: 3,
            NextIsOver: 1,
            Digit: 0,
            Attempt: 0,
        },
    },
    momentum: {
        tradeType: 'overunder',
        prediction: 'variable',
        purchaseContracts: ['DIGITOVER', 'DIGITUNDER'],
        initVars: {
            Stake: 1,
            BaseStake: 1,
            RecoveryStake1: 2,
            RecoveryStake2: 4,
            PrevTotal: 0,
            TakeProfit: 3,
            StopLoss: 7,
            Barrier: 2,
            NextIsOver: 1,
            Digit: 0,
            Attempt: 0,
        },
    },
    paritypulse: {
        tradeType: 'evenodd',
        prediction: 'none',
        purchaseContracts: ['DIGITEVEN', 'DIGITODD'],
        initVars: {
            Stake: 1,
            BaseStake: 1,
            RecoveryStake1: 2,
            RecoveryStake2: 4,
            PrevTotal: 0,
            TakeProfit: 3,
            StopLoss: 7,
            Digit: 0,
            Attempt: 0,
            NextIsEven: 1,
        },
    },
};

const auditBotXml = (xml: string, expected: BotExpectation): void => {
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

    // Variable integrity: everything referenced is declared; every declared var is initialized at start with the expected value.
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
    expect(new Set(declared.values())).toEqual(new Set(Object.keys(expected.initVars)));

    const tradeDef = firstBlock(doc, 'trade_definition');
    expect(tradeDef).toBeDefined();
    const initBlocks = chainBlocks(statementOf(tradeDef, 'INITIALIZATION'));
    const initValues = new Map<string, number>();
    initBlocks
        .filter(b => b.getAttribute('type') === 'variables_set')
        .forEach(b => {
            const name = directField(b, 'VAR');
            const valueEl = elementChildren(b).find(c => c.localName === 'value' && c.getAttribute('name') === 'VALUE');
            const numBlock = Array.from(valueEl?.getElementsByTagName('block') || []).find(x =>
                ['math_number', 'math_number_positive'].includes(x.getAttribute('type') || '')
            );
            initValues.set(name, Number(directField(numBlock, 'NUM')));
        });
    Object.entries(expected.initVars).forEach(([name, value]) => {
        expect(initValues.get(name)).toBe(value);
    });

    // Trade definition chain: both sides of the category enabled on V100 (1s).
    expect(chainTypes(statementOf(tradeDef, 'TRADE_OPTIONS'))).toEqual([
        'trade_definition_market',
        'trade_definition_tradetype',
        'trade_definition_contracttype',
        'trade_definition_candleinterval',
        'trade_definition_restartbuysell',
        'trade_definition_restartonerror',
    ]);
    expect(directField(firstBlock(doc, 'trade_definition_market'), 'SYMBOL_LIST')).toBe('1HZ100V');
    expect(directField(firstBlock(doc, 'trade_definition_tradetype'), 'TRADETYPE_LIST')).toBe(expected.tradeType);
    expect(directField(firstBlock(doc, 'trade_definition_contracttype'), 'TYPE_LIST')).toBe('both');

    // Trade options: stake from the Stake variable, 1 tick; prediction variable-driven or absent (parity).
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
    if (expected.prediction === 'variable') {
        expect(predictionValue).toBeDefined();
        expect(
            Array.from(predictionValue?.getElementsByTagName('block') || []).some(
                b =>
                    b.getAttribute('type') === 'variables_get' &&
                    elementChildren(b).find(c => c.localName === 'field')?.textContent === 'Barrier'
            )
        ).toBe(true);
    } else {
        expect(predictionValue).toBeUndefined();
    }

    // Lifecycle: purchases in before, check_sell during, exactly one trade_again (limits-guarded) after.
    expect(firstBlock(doc, 'before_purchase')).toBeDefined();
    expect(firstBlock(doc, 'during_purchase')).toBeDefined();
    expect(firstBlock(doc, 'after_purchase')).toBeDefined();
    expect(blocksByType(doc, 'check_sell').length).toBeGreaterThan(0);
    expect(blocksByType(doc, 'trade_again')).toHaveLength(1);

    // Purchases cover exactly the bot's two contract sides.
    const purchases = blocksByType(doc, 'purchase');
    expect(purchases.length).toBeGreaterThanOrEqual(2);
    expect(new Set(purchases.map(p => directField(p, 'PURCHASE_LIST')))).toEqual(new Set(expected.purchaseContracts));

    // PrevTotal snapshot in before-purchase; the single last_digit read lives in after-purchase
    // (speed: before-purchase buys the preset side immediately, no digit API read, no waiting gate).
    const before = firstBlock(doc, 'before_purchase')!;
    const beforeSets = Array.from(before.getElementsByTagName('block')).filter(
        b => b.getAttribute('type') === 'variables_set'
    );
    expect(
        beforeSets.some(b => elementChildren(b).find(c => c.localName === 'field')?.textContent === 'PrevTotal')
    ).toBe(true);
    expect(Array.from(before.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(false);
    const after = firstBlock(doc, 'after_purchase')!;
    expect(Array.from(after.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(true);

    // Stakes are capped editable variables (Base/RecoveryStake1/RecoveryStake2): the x2 ladder is
    // data set in Run-once-at-start, never a math_arithmetic multiplication in the run loop.
    expect(blocksByType(doc, 'math_arithmetic')).toHaveLength(0);
};

describe('every gallery bot is functional', () => {
    it('the gallery contains Rebound-60, Momentum-70 and ParityPulse-50', () => {
        expect(FREE_BOT_TEMPLATES.map(t => t.kind)).toEqual(['rebound', 'momentum', 'paritypulse']);
        expect(FREE_BOT_TEMPLATES.map(t => t.name)).toEqual(['Rebound-60', 'Momentum-70', 'ParityPulse-50']);
    });

    FREE_BOT_TEMPLATES.forEach(template => {
        it(`${template.name} (${template.kind}) loads and wires correctly`, () => {
            const bot = getFreeBotTemplate(template.kind);
            auditBotXml(bot.xml, EXPECTED[template.kind]);
        });
    });

    it('every bot is no-wait: exactly ONE last_digit read (at settlement), no streak/cooldown vars', () => {
        FREE_BOT_TEMPLATES.forEach(template => {
            const doc = parseXml(getFreeBotTemplate(template.kind).xml);
            expect(blocksByType(doc, 'last_digit')).toHaveLength(1);
            const varNames = Array.from(doc.getElementsByTagName('variable')).map(v => v.textContent);
            expect(varNames).toContain('Digit');
            expect(varNames).not.toContain('Cooldown');
            expect(varNames).not.toContain('LowStreak');
            expect(varNames).not.toContain('HighStreak');
            expect(varNames).not.toContain('EvenStreak');
            expect(varNames).not.toContain('OddStreak');
            expect(blocksByType(doc, 'math_arithmetic')).toHaveLength(0);
            // Before-purchase buys immediately: no last_digit read there.
            const before = firstBlock(doc, 'before_purchase')!;
            expect(Array.from(before.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(
                false
            );
        });
    });

    it('every bot runs a capped 3-attempt sequence: Attempt 0 -> 1 (x2) -> 2 (x2), then reset', () => {
        const advancePrefix: Record<FreeBotKind, string> = {
            rebound: 'b_advance_',
            momentum: 'b_advance_',
            paritypulse: 'b_',
        };
        FREE_BOT_TEMPLATES.forEach(template => {
            const doc = parseXml(getFreeBotTemplate(template.kind).xml);
            const prefix = advancePrefix[template.kind];
            expect(setNumberById(doc, `${prefix}rec1_attempt`)).toBe(1);
            expect(setNumberById(doc, `${prefix}rec2_attempt`)).toBe(2);
            expect(setNumberById(doc, `${prefix}bust_end_attempt`)).toBe(0);
            expect(setNumberById(doc, 'b_win_end_attempt')).toBe(0);
            expect(byIdAttr(doc, `${prefix}rec1_stake`)).toBeDefined();
            expect(byIdAttr(doc, `${prefix}rec2_stake`)).toBeDefined();
        });
    });

    it('Rebound-60 presets Over 3 / Under 6 against the settlement digit half, recovery Over 5 / Under 4', () => {
        const doc = parseXml(getFreeBotTemplate('rebound').xml);
        expect(setNumberById(doc, 'b_win_end_signal_barrier_over')).toBe(3);
        expect(setNumberById(doc, 'b_win_end_signal_barrier_under')).toBe(6);
        expect(setNumberById(doc, 'b_advance_rec1_preset_barrier_over')).toBe(5);
        expect(setNumberById(doc, 'b_advance_rec1_preset_barrier_under')).toBe(4);
        expect(setNumberById(doc, 'b_advance_rec2_preset_barrier_over')).toBe(5);
        expect(setNumberById(doc, 'b_advance_rec2_preset_barrier_under')).toBe(4);
    });

    it('Momentum-70 presets Over 2 / Under 7 with the settlement digit half, recovery Over 5 / Under 4', () => {
        const doc = parseXml(getFreeBotTemplate('momentum').xml);
        expect(setNumberById(doc, 'b_win_end_signal_barrier_over')).toBe(2);
        expect(setNumberById(doc, 'b_win_end_signal_barrier_under')).toBe(7);
        expect(setNumberById(doc, 'b_advance_rec1_preset_barrier_over')).toBe(5);
        expect(setNumberById(doc, 'b_advance_rec1_preset_barrier_under')).toBe(4);
    });

    it('ParityPulse-50 has no barrier and presets the opposite parity to the settlement digit', () => {
        const doc = parseXml(getFreeBotTemplate('paritypulse').xml);
        const varNames = Array.from(doc.getElementsByTagName('variable')).map(v => v.textContent);
        expect(varNames).not.toContain('Barrier');
        expect(varNames).toContain('NextIsEven');
        expect(setNumberById(doc, 'b_win_end_signal_odd')).toBe(0);
        expect(setNumberById(doc, 'b_win_end_signal_even')).toBe(1);
    });

    it('analysis reads last_digit at settlement to preset the next signal', () => {
        FREE_BOT_TEMPLATES.forEach(template => {
            const doc = parseXml(getFreeBotTemplate(template.kind).xml);
            const after = firstBlock(doc, 'after_purchase')!;
            expect(Array.from(after.getElementsByTagName('block')).some(b => b.getAttribute('type') === 'last_digit')).toBe(
                true
            );
        });
    });
});
