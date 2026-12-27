import fs from 'fs';
import path from 'path';
import { DBOT_TABS, TAB_IDS } from '@/constants/bot-contents';
import RootStore from '@/stores/root-store';
import { buildDigitBot, DIGIT_BUILDER_DEFAULTS,parseDigitBotBuildParams } from '../digit-builder';
import { FREE_BOT_TEMPLATES, getFreeBotTemplate,PYTHIA_SAMPLE_XML } from '../gallery-templates';
import { cleanLibraryBotName,TickExtinctionLibraryStore } from '../library-store';
import { analyzeStrategyXml, normalizeXmlForDedup } from '../xml-analyzer';

const makeRootStoreMock = () => {
    const rootStore = {
        dashboard: {
            strategy_save_type: 'local',
            setActiveTab: jest.fn(),
        },
        run_panel: {
            is_running: false,
            is_contract_buying_in_progress: false,
            onRunButtonClick: jest.fn().mockResolvedValue(undefined),
        },
        load_modal: {
            loadStrategyToBuilder: jest.fn().mockResolvedValue(undefined),
        },
        blockly_store: {},
    };
    return rootStore as unknown as RootStore & typeof rootStore;
};

describe('xml-analyzer', () => {
    it('parses the bundled Pythia sample', () => {
        const analysis = analyzeStrategyXml(PYTHIA_SAMPLE_XML);

        expect(analysis.valid).toBe(true);
        expect(analysis.hasErrors).toBe(false);
        expect(analysis.symbol).toBe('1HZ100V');
        expect(analysis.contract).toBe('DIGITOVER');
        expect(analysis.purchaseContract).toBe('DIGITOVER');
        expect(analysis.barrier).toBe(3);
        expect(analysis.finalBarrier).toBe(3);
        expect(analysis.duration).toBe(1);
        expect(analysis.durationUnit).toBe('t');
        expect(analysis.vars).toMatchObject({ Stake: 1, LowStreak: 0, TakeProfit: 5, StopLoss: 10 });
        expect(analysis.hasPurchase).toBe(true);
        expect(analysis.outline).toContain('trade_definition');
        expect(analysis.blockCount).toBeGreaterThan(10);
    });

    it('parses every gallery template into the current app schema', () => {
        FREE_BOT_TEMPLATES.forEach(template => {
            const analysis = analyzeStrategyXml(getFreeBotTemplate(template.kind).xml);
            expect(analysis.valid).toBe(true);
            expect(analysis.hasErrors).toBe(false);
            expect(analysis.symbol).toBe(template.symbol);
            expect(analysis.contract).toBe(template.contract);
            expect(analysis.hasTradeDefinition).toBe(true);
            expect(analysis.hasBeforePurchase).toBe(true);
            expect(analysis.hasPurchase).toBe(true);
        });
    });

    it('normalizes RISE/FALL contracts to CALL/PUT', () => {
        const xml = getFreeBotTemplate('risefall').xml.replace('>CALL<', '>RISE<');
        const analysis = analyzeStrategyXml(xml);
        expect(analysis.contract).toBe('CALL');
    });

    it('rejects empty, non-bot, and structureless XML', () => {
        expect(analyzeStrategyXml('').valid).toBe(false);
        expect(analyzeStrategyXml('<foo><block type="controls_if"/></foo>').valid).toBe(false);
        expect(
            analyzeStrategyXml(
                '<xml xmlns="http://www.w3.org/1999/xhtml"><block type="controls_if"></block></xml>'
            ).valid
        ).toBe(false);
        expect(analyzeStrategyXml('<xml xmlns="http://www.w3.org/1999/xhtml"></xml>').valid).toBe(false);
    });

    it('flags a missing symbol as an error', () => {
        const xml = PYTHIA_SAMPLE_XML.replace('>1HZ100V<', '><');
        const analysis = analyzeStrategyXml(xml);
        expect(analysis.valid).toBe(true);
        expect(analysis.hasErrors).toBe(true);
        expect(analysis.issues.some(issue => issue.level === 'err')).toBe(true);
    });

    it('warns when the purchase block has no contract selected (blank bot)', () => {
        const analysis = analyzeStrategyXml(getFreeBotTemplate('blank').xml);
        expect(analysis.issues.some(issue => issue.level === 'warn' && issue.text.includes('no contract selected'))).toBe(
            true
        );
    });

    it('normalizes whitespace for dedupe comparison', () => {
        expect(normalizeXmlForDedup('<a>  <b x="1" /> </a>')).toBe(normalizeXmlForDedup('<a><b x="1" /></a>'));
    });
});

describe('digit-builder', () => {
    it('round-trips build params through the generated XML', () => {
        const { name, xml } = buildDigitBot({
            ...DIGIT_BUILDER_DEFAULTS,
            name: 'Even Bot!!.xml',
            symbol: 'R_75',
            contract: 'DIGITEVEN',
            tradeType: 'evenodd',
            stake: 2.5,
            multiplier: 3,
            takeProfit: 7,
            stopLoss: 12,
            operation: 'GTE',
            digit: 7,
            streak: 5,
            duration: 2,
            prediction: 8,
        });

        expect(name).toBe('Even Bot');
        const parsed = parseDigitBotBuildParams(xml);
        expect(parsed.symbol).toBe('R_75');
        expect(parsed.contract).toBe('DIGITEVEN');
        expect(parsed.stake).toBe(2.5);
        expect(parsed.multiplier).toBe(3);
        expect(parsed.takeProfit).toBe(7);
        expect(parsed.stopLoss).toBe(12);
        expect(parsed.operation).toBe('GTE');
        expect(parsed.digit).toBe(7);
        expect(parsed.streak).toBe(5);
        expect(parsed.duration).toBe(2);
        expect(parsed.prediction).toBe(8);

        const analysis = analyzeStrategyXml(xml);
        expect(analysis.contract).toBe('DIGITEVEN');
        expect(analysis.purchaseContract).toBe('DIGITEVEN');
        expect(analysis.barrier).toBe(8);
        expect(analysis.vars).toMatchObject({ Stake: 2.5, BaseStake: 2.5, Multiplier: 3, TakeProfit: 7, StopLoss: 12 });
    });

    it('clamps out-of-range values the way the DBots builder did', () => {
        const { xml } = buildDigitBot({
            ...DIGIT_BUILDER_DEFAULTS,
            stake: 0.1,
            digit: 99,
            streak: 0,
            duration: 99,
            prediction: -4,
        });
        const parsed = parseDigitBotBuildParams(xml);
        expect(parsed.stake).toBe(0.35);
        expect(parsed.digit).toBe(9);
        expect(parsed.streak).toBe(1);
        expect(parsed.duration).toBe(10);
        expect(parsed.prediction).toBe(0);
    });

    it('falls back to defaults for unreadable XML', () => {
        expect(parseDigitBotBuildParams('not xml').symbol).toBe(DIGIT_BUILDER_DEFAULTS.symbol);
        expect(parseDigitBotBuildParams('').stake).toBe(DIGIT_BUILDER_DEFAULTS.stake);
    });
});

describe('Free Bots tab placement', () => {
    it('sits between Bot Builder and Charts with aligned ids', () => {
        expect(DBOT_TABS.BOT_BUILDER).toBe(1);
        expect(DBOT_TABS.FREE_BOTS).toBe(DBOT_TABS.BOT_BUILDER + 1);
        expect(DBOT_TABS.CHART).toBe(DBOT_TABS.FREE_BOTS + 1);
        expect(DBOT_TABS.TUTORIAL).toBe(DBOT_TABS.CHART + 1);
        expect(TAB_IDS[DBOT_TABS.FREE_BOTS]).toBe('id-free-bots');
        expect(TAB_IDS).toHaveLength(DBOT_TABS.TUTORIAL + 1);
    });
});

describe('created Pythia bot (bots/over3_1tick_bot.xml)', () => {
    it('matches the in-app sample template exactly (modulo whitespace)', () => {
        const filePath = path.join(__dirname, '../../../../bots/over3_1tick_bot.xml');
        const fileXml = fs.readFileSync(filePath, 'utf8');
        expect(normalizeXmlForDedup(fileXml)).toBe(normalizeXmlForDedup(PYTHIA_SAMPLE_XML));
    });

    it('is a complete runnable structure: purchase in before_purchase, trade_again after', () => {
        const analysis = analyzeStrategyXml(PYTHIA_SAMPLE_XML);
        expect(analysis.hasBeforePurchase).toBe(true);
        expect(analysis.hasDuringPurchase).toBe(true);
        expect(analysis.hasAfterPurchase).toBe(true);
        expect(analysis.hasPurchase).toBe(true);
        expect(PYTHIA_SAMPLE_XML).toContain('type="trade_again"');
        expect(PYTHIA_SAMPLE_XML).toContain('type="check_sell"');
        expect(PYTHIA_SAMPLE_XML).toContain('<field name="PURCHASE_LIST">DIGITOVER</field>');
        expect(analysis.vars).toMatchObject({ Stake: 1, LowStreak: 0, TakeProfit: 5, StopLoss: 10 });
        expect(analysis.restartOnError).toBe(true);
    });

    it('creates into the library and opens in Bot Builder in one flow', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const template = getFreeBotTemplate('sample');
        const bot = store.addTemplateXml(template.xml, template.fileName, 'sample');
        expect(bot).not.toBeNull();

        await store.openBot(bot!.id);
        expect(rootStore.load_modal.loadStrategyToBuilder).toHaveBeenCalledWith(
            expect.objectContaining({ id: bot!.id, xml: PYTHIA_SAMPLE_XML })
        );
        expect(rootStore.dashboard.setActiveTab).toHaveBeenCalledWith(DBOT_TABS.BOT_BUILDER);
        expect(store.canStartSelected).toBe(true);
    });
});

describe('martingale at Run-once-at-start + Phase 3 analysis bots', () => {
    it('wires martingale in every gallery bot, driven by Run-once-at-start values', () => {
        FREE_BOT_TEMPLATES.forEach(template => {
            const bot = getFreeBotTemplate(template.kind);
            const analysis = analyzeStrategyXml(bot.xml);
            expect(bot.requiresEntryPoint).toBe(false);
            // Editable at start: base stake + multiplier (any value) live in INITIALIZATION.
            expect(analysis.vars).toMatchObject({
                Stake: 1,
                BaseStake: 1,
                Multiplier: 2,
                PrevTotal: 0,
                TakeProfit: 5,
                StopLoss: 10,
            });
            // Stake update multiplies by the Multiplier variable, never a hardcoded literal.
            expect(bot.xml).toContain('id="b_init_multiplier"');
            expect(bot.xml).toContain('id="v_multiplier">Multiplier');
            expect(bot.xml).toContain('MULTIPLY');
            expect(analysis.issues.some(issue => issue.text.includes('Martingale staking detected'))).toBe(true);
        });
    });

    it('loads a template straight into Bot Builder with no library detour', async () => {
        window.localStorage.clear();
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const template = getFreeBotTemplate('evenodd');

        await expect(store.loadTemplateToBuilder('evenodd')).resolves.toBe(true);

        expect(rootStore.load_modal.loadStrategyToBuilder).toHaveBeenCalledWith(
            expect.objectContaining({ name: 'digit_even_bot', xml: template.xml, save_type: 'local' })
        );
        expect(rootStore.dashboard.setActiveTab).toHaveBeenCalledWith(DBOT_TABS.BOT_BUILDER);
        expect(store.bots).toHaveLength(0);
    });

    it('gives the Phase 3 bots a real digit analysis before buying', () => {
        ['overunder', 'evenodd', 'matches', 'matchbot'].forEach(kind => {
            const xml = getFreeBotTemplate(kind as never).xml;
            expect(xml).toContain('type="last_digit"');
            expect(xml).toContain('<field name="PURCHASE_LIST">');
        });
        expect(getFreeBotTemplate('evenodd').xml).toContain('EvenStreak');
        expect(getFreeBotTemplate('matches').xml).toContain('DIGITDIFF');
        expect(getFreeBotTemplate('matchbot').xml).toContain('FiveStreak');
        expect(getFreeBotTemplate('overunder').xml).toContain('LowStreak');
    });

    it('keeps the blank bot purchase-free (empty contract, warning intact)', () => {
        const analysis = analyzeStrategyXml(getFreeBotTemplate('blank').xml);
        expect(analysis.issues.some(issue => issue.level === 'warn' && issue.text.includes('no contract selected'))).toBe(
            true
        );
    });
});

describe('RootStore wiring (regression: blank Free Bots tab)', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it('actually instantiates tick_extinction so the panel can render', () => {
        const rootStore = new RootStore({} as never);
        expect(rootStore.tick_extinction).toBeInstanceOf(TickExtinctionLibraryStore);
        expect(Array.isArray(rootStore.tick_extinction.bots)).toBe(true);

        expect(rootStore.tick_extinction.seedIfEmpty(PYTHIA_SAMPLE_XML)).toBe(true);
        expect(rootStore.tick_extinction.bots).toHaveLength(1);
        expect(rootStore.tick_extinction.selectedReport?.valid).toBe(true);
    });
});

describe('cleanLibraryBotName', () => {
    it('strips paths, extensions, and unsafe characters', () => {
        expect(cleanLibraryBotName('C:\\bots\\My Bot!.xml')).toBe('My Bot');
        expect(cleanLibraryBotName('  ')).toBe('Untitled Bot');
    });
});

describe('TickExtinctionLibraryStore', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it('seeds the bundled sample exactly once', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        expect(store.seedIfEmpty(PYTHIA_SAMPLE_XML)).toBe(true);
        expect(store.seedIfEmpty(PYTHIA_SAMPLE_XML)).toBe(false);
        expect(store.bots).toHaveLength(1);
        expect(store.bots[0].galleryKind).toBe('sample');
    });

    it('dedupes identical XML and reuses gallery kinds', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        const first = store.addTemplateXml(getFreeBotTemplate('risefall').xml, 'rise_fall_bot.xml', 'risefall');
        const second = store.addTemplateXml(getFreeBotTemplate('risefall').xml, 'rise_fall_bot.xml', 'risefall');
        expect(second?.id).toBe(first?.id);
        expect(store.bots).toHaveLength(1);

        const dup = store.addXml(getFreeBotTemplate('risefall').xml, 'another name.xml', 'import');
        expect(dup?.id).toBe(first?.id);
        expect(store.bots).toHaveLength(1);
    });

    it('persists bots and reloads them in a new store instance', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        store.addXml(PYTHIA_SAMPLE_XML, 'persisted_bot.xml', 'builder');

        const reopened = new TickExtinctionLibraryStore(makeRootStoreMock());
        expect(reopened.bots).toHaveLength(1);
        expect(reopened.bots[0].name).toBe('persisted_bot');
    });

    it('refuses library changes while a bot is running', () => {
        const rootStore = makeRootStoreMock();
        (rootStore.run_panel as { is_running: boolean }).is_running = true;
        const store = new TickExtinctionLibraryStore(rootStore);

        expect(store.addXml(PYTHIA_SAMPLE_XML, 'x.xml', 'builder')).toBeNull();
        expect(store.lastMessage).toContain('Stop the running bot');
    });

    it('imports XML files and rejects non-XML files', async () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());

        const xmlFile = new File([PYTHIA_SAMPLE_XML], 'imported_bot.xml', { type: 'application/xml' });
        const added = await store.importFile(xmlFile);
        expect(added?.name).toBe('imported_bot');

        const textFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
        expect(await store.importFile(textFile)).toBeNull();
        expect(store.lastMessage).toContain("doesn't look like an XML");
    });

    it('opens a bot by passing a strategy object to load_modal and switching tabs', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const bot = store.addXml(PYTHIA_SAMPLE_XML, 'open_me.xml', 'builder');
        expect(bot).not.toBeNull();

        await store.openBot(bot!.id);
        expect(rootStore.load_modal.loadStrategyToBuilder).toHaveBeenCalledWith(
            expect.objectContaining({ id: bot!.id, name: 'open_me', xml: PYTHIA_SAMPLE_XML })
        );
        expect(rootStore.dashboard.setActiveTab).toHaveBeenCalledWith(1);
    });

    it('starts a valid bot through the real run path', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const bot = store.addXml(PYTHIA_SAMPLE_XML, 'starter.xml', 'builder');
        expect(bot).not.toBeNull();
        expect(store.canStartSelected).toBe(true);

        expect(await store.startBot(bot!.id)).toBe(true);
        expect(rootStore.run_panel.onRunButtonClick).toHaveBeenCalledTimes(1);
    });

    it('refuses to start a bot whose checks have errors', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const broken = PYTHIA_SAMPLE_XML.replace('>1HZ100V<', '><');
        const bot = store.addXml(broken, 'broken.xml', 'import');
        expect(bot).not.toBeNull();
        expect(store.canStartSelected).toBe(false);

        expect(await store.startBot(bot!.id)).toBe(false);
        expect(rootStore.load_modal.loadStrategyToBuilder).not.toHaveBeenCalled();
        expect(rootStore.run_panel.onRunButtonClick).not.toHaveBeenCalled();
    });

    it('removing the selected bot selects the next one', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        const first = store.addXml(PYTHIA_SAMPLE_XML, 'first.xml', 'builder');
        const second = store.addXml(getFreeBotTemplate('direct').xml, 'second.xml', 'gallery', 'direct');
        expect(first).not.toBeNull();
        expect(second).not.toBeNull();
        expect(store.selectedId).toBe(second!.id);

        store.remove(second!.id);
        expect(store.bots).toHaveLength(1);
        expect(store.selectedId).toBe(first!.id);
    });
});
