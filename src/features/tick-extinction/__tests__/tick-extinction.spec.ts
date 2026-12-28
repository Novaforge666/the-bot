import fs from 'fs';
import path from 'path';
import { DBOT_TABS, TAB_IDS } from '@/constants/bot-contents';
import RootStore from '@/stores/root-store';
import { FREE_BOT_TEMPLATES, getFreeBotTemplate, SEED_BOT_XML } from '../gallery-templates';
import { cleanLibraryBotName, TickExtinctionLibraryStore } from '../library-store';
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
    it('parses the bundled FrequencyFade-60 bot', () => {
        const analysis = analyzeStrategyXml(SEED_BOT_XML);

        expect(analysis.valid).toBe(true);
        expect(analysis.hasErrors).toBe(false);
        expect(analysis.symbol).toBe('1HZ100V');
        expect(analysis.contract).toBe('both');
        expect(analysis.purchaseContract).toBe('DIGITOVER');
        // Barrier is variable-driven (preset per leg), so there is no literal barrier to report.
        expect(analysis.barrier).toBeNull();
        expect(analysis.finalBarrier).toBeNull();
        expect(analysis.duration).toBe(1);
        expect(analysis.durationUnit).toBe('t');
        expect(analysis.vars).toMatchObject({
            StartingStake: 1,
            MartingaleMultiplier: 2,
            ProfitBeforeTrade: 0,
            SignalBarrier: 3,
            SignalIsOver: 1,
            RecoveryStep: 0,
        });
        expect(analysis.vars).not.toHaveProperty('RecoveryLevel');
        expect(analysis.vars).not.toHaveProperty('Cooldown');
        expect(analysis.vars).not.toHaveProperty('LowStreak');
        expect(analysis.hasPurchase).toBe(true);
        expect(analysis.outline).toContain('trade_definition');
        expect(analysis.blockCount).toBeGreaterThan(10);
        expect(analysis.issues.some(issue => issue.text.includes('Contract-switch recovery ladder detected'))).toBe(false);
        expect(analysis.issues.some(issue => issue.text.includes('Defaulting to 3'))).toBe(false);
    });

    it('parses every gallery template into the current app schema', () => {
        expect(FREE_BOT_TEMPLATES.map(template => template.kind)).toEqual(['fade', 'absent', 'ride', 'matchdiff']);
        FREE_BOT_TEMPLATES.forEach(template => {
            const analysis = analyzeStrategyXml(getFreeBotTemplate(template.kind).xml);
            expect(analysis.valid).toBe(true);
            expect(analysis.hasErrors).toBe(false);
            expect(analysis.symbol).toBe(template.symbol);
            expect(analysis.hasTradeDefinition).toBe(true);
            expect(analysis.hasBeforePurchase).toBe(true);
            expect(analysis.hasPurchase).toBe(true);
        });
    });

    it('normalizes RISE/FALL contracts to CALL/PUT', () => {
        const xml = SEED_BOT_XML.replace('>both<', '>RISE<');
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
        const xml = SEED_BOT_XML.replace('>1HZ100V<', '><');
        const analysis = analyzeStrategyXml(xml);
        expect(analysis.valid).toBe(true);
        expect(analysis.hasErrors).toBe(true);
        expect(analysis.issues.some(issue => issue.level === 'err')).toBe(true);
    });

    it('warns when the purchase blocks have no contract selected', () => {
        const blankXml = SEED_BOT_XML.split('>DIGITOVER<').join('><').split('>DIGITUNDER<').join('><');
        const analysis = analyzeStrategyXml(blankXml);
        expect(analysis.issues.some(issue => issue.level === 'warn' && issue.text.includes('no contract selected'))).toBe(
            true
        );
    });

    it('normalizes whitespace for dedupe comparison', () => {
        expect(normalizeXmlForDedup('<a>  <b x="1" /> </a>')).toBe(normalizeXmlForDedup('<a><b x="1" /></a>'));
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

describe('created gallery bots (bots/*.xml standalone files)', () => {
    it('matches the in-app template exactly (modulo whitespace)', () => {
        const filePath = path.join(__dirname, '../../../../bots/frequencyfade60_bot.xml');
        const fileXml = fs.readFileSync(filePath, 'utf8');
        expect(normalizeXmlForDedup(fileXml)).toBe(normalizeXmlForDedup(SEED_BOT_XML));
    });

    it('every gallery bot ships a matching standalone file', () => {
        FREE_BOT_TEMPLATES.forEach(template => {
            const filePath = path.join(__dirname, '../../../../bots', template.fileName);
            const fileXml = fs.readFileSync(filePath, 'utf8');
            expect(normalizeXmlForDedup(fileXml)).toBe(normalizeXmlForDedup(getFreeBotTemplate(template.kind).xml));
        });
    });

    it('is a complete runnable structure: purchases in before_purchase, trade_again after', () => {
        const analysis = analyzeStrategyXml(SEED_BOT_XML);
        expect(analysis.hasBeforePurchase).toBe(true);
        expect(analysis.hasDuringPurchase).toBe(true);
        expect(analysis.hasAfterPurchase).toBe(true);
        expect(analysis.hasPurchase).toBe(true);
        expect(SEED_BOT_XML).toContain('type="trade_again"');
        expect(SEED_BOT_XML).toContain('type="check_sell"');
        expect(SEED_BOT_XML).toContain('<field name="PURCHASE_LIST">DIGITOVER</field>');
        expect(SEED_BOT_XML).toContain('<field name="PURCHASE_LIST">DIGITUNDER</field>');
        expect(analysis.vars).toMatchObject({ StartingStake: 1, MartingaleMultiplier: 2, SignalBarrier: 3, SignalIsOver: 1 });
        expect(analysis.restartOnError).toBe(true);
    });

    it('creates into the library and opens in Bot Builder in one flow', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const template = getFreeBotTemplate('fade');
        const bot = store.addTemplateXml(template.xml, template.fileName, 'fade');
        expect(bot).not.toBeNull();

        await store.openBot(bot!.id);
        expect(rootStore.load_modal.loadStrategyToBuilder).toHaveBeenCalledWith(
            expect.objectContaining({ id: bot!.id, xml: SEED_BOT_XML })
        );
        expect(rootStore.dashboard.setActiveTab).toHaveBeenCalledWith(DBOT_TABS.BOT_BUILDER);
        expect(store.canStartSelected).toBe(true);
    });
});

describe('FrequencyFade-60 3-run setup at Run-once-at-start', () => {
    it('leads the gallery, with two client settings at start (stake + martingale multiplier)', () => {
        expect(FREE_BOT_TEMPLATES.map(template => template.kind)).toEqual(['fade', 'absent', 'ride', 'matchdiff']);

        const bot = getFreeBotTemplate('fade');
        const analysis = analyzeStrategyXml(bot.xml);
        expect(bot.requiresEntryPoint).toBe(false);
        expect(analysis.vars).toMatchObject({
            StartingStake: 1,
            MartingaleMultiplier: 2,
            ProfitBeforeTrade: 0,
            SignalBarrier: 3,
            SignalIsOver: 1,
            RecoveryStep: 0,
        });
        expect(analysis.vars).not.toHaveProperty('RecoveryStake1');
        expect(analysis.vars).not.toHaveProperty('RecoveryStake2');
        expect(bot.xml).toContain('id="b_init_barrier"');
        expect(bot.xml).toContain('id="b_init_base"');
        expect(bot.xml).toContain('id="b_init_tp_mul"');
        expect(bot.xml).not.toContain('RecoveryStake');
        expect(bot.xml).not.toContain('RecoveryLevel');
        expect(bot.xml).not.toContain('Cooldown');
        expect(analysis.issues.some(issue => issue.text.includes('Contract-switch recovery ladder detected'))).toBe(false);
    });

    it('loads a template straight into Bot Builder with no library detour', async () => {
        window.localStorage.clear();
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const template = getFreeBotTemplate('fade');

        await expect(store.loadTemplateToBuilder('fade')).resolves.toBe(true);

        expect(rootStore.load_modal.loadStrategyToBuilder).toHaveBeenCalledWith(
            expect.objectContaining({ name: 'frequencyfade60_bot', xml: template.xml, save_type: 'local' })
        );
        expect(rootStore.dashboard.setActiveTab).toHaveBeenCalledWith(DBOT_TABS.BOT_BUILDER);
        expect(store.bots).toHaveLength(0);
    });

    it('buys the preset side immediately (no waiting gate) and advances a 3-attempt sequence after a loss', () => {
        const xml = getFreeBotTemplate('fade').xml;
        expect(xml).toContain('type="lastDigitList"');
        expect(xml).not.toContain('type="last_digit"');
        expect(xml).not.toContain('LowStreak');
        expect(xml).toContain('id="b_win_end_analysis_digits"');
        expect(xml).toContain('id="b_win_end_analysis_loop_for"');
        expect(xml).toContain('id="b_loss_step"');
        expect(xml).toContain('id="b_loss_stake"');
        expect(xml).not.toContain('b_snapshot_digit');
        expect(xml).toContain('<field name="PURCHASE_LIST">');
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

        expect(rootStore.tick_extinction.seedIfEmpty(SEED_BOT_XML)).toBe(true);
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

    it('seeds the bundled FrequencyFade-60 exactly once', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        expect(store.seedIfEmpty(SEED_BOT_XML)).toBe(true);
        expect(store.seedIfEmpty(SEED_BOT_XML)).toBe(false);
        expect(store.bots).toHaveLength(1);
        expect(store.bots[0].galleryKind).toBe('fade');
        expect(store.bots[0].name).toBe('frequencyfade60_bot');
    });

    it('dedupes identical XML and reuses gallery kinds', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        const first = store.addTemplateXml(getFreeBotTemplate('fade').xml, 'frequencyfade60_bot.xml', 'fade');
        const second = store.addTemplateXml(getFreeBotTemplate('fade').xml, 'frequencyfade60_bot.xml', 'fade');
        expect(second?.id).toBe(first?.id);
        expect(store.bots).toHaveLength(1);

        const dup = store.addXml(getFreeBotTemplate('fade').xml, 'another name.xml', 'import');
        expect(dup?.id).toBe(first?.id);
        expect(store.bots).toHaveLength(1);
    });

    it('persists bots and reloads them in a new store instance', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        store.addXml(SEED_BOT_XML, 'persisted_bot.xml', 'builder');

        const reopened = new TickExtinctionLibraryStore(makeRootStoreMock());
        expect(reopened.bots).toHaveLength(1);
        expect(reopened.bots[0].name).toBe('persisted_bot');
    });

    it('refuses library changes while a bot is running', () => {
        const rootStore = makeRootStoreMock();
        (rootStore.run_panel as { is_running: boolean }).is_running = true;
        const store = new TickExtinctionLibraryStore(rootStore);

        expect(store.addXml(SEED_BOT_XML, 'x.xml', 'builder')).toBeNull();
        expect(store.lastMessage).toContain('Stop the running bot');
    });

    it('imports XML files and rejects non-XML files', async () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());

        const xmlFile = new File([SEED_BOT_XML], 'imported_bot.xml', { type: 'application/xml' });
        const added = await store.importFile(xmlFile);
        expect(added?.name).toBe('imported_bot');

        const textFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
        expect(await store.importFile(textFile)).toBeNull();
        expect(store.lastMessage).toContain("doesn't look like an XML");
    });

    it('opens a bot by passing a strategy object to load_modal and switching tabs', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const bot = store.addXml(SEED_BOT_XML, 'open_me.xml', 'builder');
        expect(bot).not.toBeNull();

        await store.openBot(bot!.id);
        expect(rootStore.load_modal.loadStrategyToBuilder).toHaveBeenCalledWith(
            expect.objectContaining({ id: bot!.id, name: 'open_me', xml: SEED_BOT_XML })
        );
        expect(rootStore.dashboard.setActiveTab).toHaveBeenCalledWith(1);
    });

    it('starts a valid bot through the real run path', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const bot = store.addXml(SEED_BOT_XML, 'starter.xml', 'builder');
        expect(bot).not.toBeNull();
        expect(store.canStartSelected).toBe(true);

        expect(await store.startBot(bot!.id)).toBe(true);
        expect(rootStore.run_panel.onRunButtonClick).toHaveBeenCalledTimes(1);
    });

    it('refuses to start a bot whose checks have errors', async () => {
        const rootStore = makeRootStoreMock();
        const store = new TickExtinctionLibraryStore(rootStore);
        const broken = SEED_BOT_XML.replace('>1HZ100V<', '><');
        const bot = store.addXml(broken, 'broken.xml', 'import');
        expect(bot).not.toBeNull();
        expect(store.canStartSelected).toBe(false);

        expect(await store.startBot(bot!.id)).toBe(false);
        expect(rootStore.load_modal.loadStrategyToBuilder).not.toHaveBeenCalled();
        expect(rootStore.run_panel.onRunButtonClick).not.toHaveBeenCalled();
    });

    it('removing the selected bot selects the next one', () => {
        const store = new TickExtinctionLibraryStore(makeRootStoreMock());
        const first = store.addXml(SEED_BOT_XML, 'first.xml', 'builder');
        const secondXml = SEED_BOT_XML.replace('>7<', '>8<');
        const second = store.addXml(secondXml, 'second.xml', 'gallery', 'fade');
        expect(first).not.toBeNull();
        expect(second).not.toBeNull();
        expect(store.selectedId).toBe(second!.id);

        store.remove(second!.id);
        expect(store.bots).toHaveLength(1);
        expect(store.selectedId).toBe(first!.id);
    });
});
