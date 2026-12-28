import { makeAutoObservable, reaction } from 'mobx';
import { DBOT_TABS } from '@/constants/bot-contents';
import type RootStore from '@/stores/root-store';
import { type FreeBotKind,getFreeBotTemplate } from './gallery-templates';
import { analyzeStrategyXml, normalizeXmlForDedup, type StrategyAnalysis } from './xml-analyzer';

export interface LibraryBot {
    id: string;
    name: string;
    xml: string;
    createdAt: number;
    source: 'gallery' | 'builder' | 'import' | 'seed' | 'legacy';
    galleryKind?: string;
}

export interface LibraryCheckReport {
    valid: boolean;
    hasErrors: boolean;
    issues: Array<{ level: 'info' | 'warn' | 'err'; text: string }>;
    contract: string;
    purchaseContract: string;
    symbol: string;
    duration: number | null;
    durationUnit: string;
    barrier: number | null;
    finalBarrier: number | null;
    vars: Record<string, number | string>;
}

const STORAGE_KEY = 'tick-extinction.library.v1';
const MAX_LIBRARY = 40;
const MAX_FILE_SIZE = 2 * 1024 * 1024;

export function cleanLibraryBotName(rawName: string, fallback = 'Untitled Bot'): string {
    const cleaned = rawName
        .split(/[\\/]/)
        .pop()
        ?.replace(/\.xml$/i, '')
        .replace(/[^\w .-]/g, '')
        .trim()
        .slice(0, 40);
    return cleaned || fallback;
}

function readStoredLibrary(): LibraryBot[] {
    try {
        const cached = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (!cached) return [];
        const parsed: unknown = JSON.parse(cached);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((item): item is LibraryBot => {
                return (
                    typeof item === 'object' &&
                    item !== null &&
                    typeof (item as LibraryBot).id === 'string' &&
                    typeof (item as LibraryBot).name === 'string' &&
                    typeof (item as LibraryBot).xml === 'string'
                );
            })
            .slice(0, MAX_LIBRARY);
    } catch {
        return [];
    }
}

function writeStoredLibrary(bots: LibraryBot[]): boolean {
    try {
        if (typeof window === 'undefined') return false;
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bots.slice(0, MAX_LIBRARY)));
        return true;
    } catch {
        return false;
    }
}

function analyze(xml: string): StrategyAnalysis {
    return analyzeStrategyXml(xml);
}

export class TickExtinctionLibraryStore {
    bots: LibraryBot[] = [];
    selectedId: string | null = null;
    lastMessage: string | null = null;
    private rootStore: RootStore;

    constructor(rootStore: RootStore) {
        this.rootStore = rootStore;
        makeAutoObservable(this, {}, { autoBind: true });

        // Mirrors the current default-strategy hydration reaction in load-modal-store.
        this.bots = readStoredLibrary();
        reaction(
            () => this.rootStore.dashboard.strategy_save_type,
            () => {
                this.persist();
            }
        );
    }

    get selectedBot(): LibraryBot | null {
        return this.bots.find(bot => bot.id === this.selectedId) || null;
    }

    get selectedAnalysis(): StrategyAnalysis | null {
        return this.selectedBot ? analyze(this.selectedBot.xml) : null;
    }

    get botCount(): number {
        return this.bots.length;
    }

    get canRunSelected(): boolean {
        const analysis = this.selectedAnalysis;
        return Boolean(analysis?.valid && !analysis.hasErrors);
    }

    get selectedReport(): LibraryCheckReport | null {
        const bot = this.selectedBot;
        if (!bot) return null;
        const analysis = analyze(bot.xml);
        return {
            valid: analysis.valid,
            hasErrors: analysis.hasErrors,
            issues: analysis.issues.slice(0, 6),
            contract: analysis.contract,
            purchaseContract: analysis.purchaseContract,
            symbol: analysis.symbol,
            duration: analysis.duration,
            durationUnit: analysis.durationUnit,
            barrier: analysis.barrier,
            finalBarrier: analysis.finalBarrier,
            vars: analysis.vars,
        };
    }

    get canStartSelected(): boolean {
        return Boolean(this.selectedReport && this.selectedReport.valid && !this.selectedReport.hasErrors);
    }

    get builderRunning(): boolean {
        return Boolean(
            this.rootStore.run_panel?.is_running || this.rootStore.run_panel?.is_contract_buying_in_progress
        );
    }

    get isBusyError(): boolean {
        return this.builderRunning;
    }

    setLastMessage(message: string | null) {
        this.lastMessage = message;
    }

    persist(): boolean {
        // Library records may carry large XML strings; keep persistence best-effort and quiet if storage is unavailable.
        return writeStoredLibrary(this.bots);
    }

    select(id: string | null) {
        this.selectedId = id;
    }

    addXml(xml: string, rawName: string, source: LibraryBot['source'] = 'builder', galleryKind?: string): LibraryBot | null {
        if (this.isBusyError) {
            this.lastMessage = 'Stop the running bot before adding another strategy to the library.';
            return null;
        }
        if (!xml || !xml.trim()) {
            this.lastMessage = 'That XML file has no content.';
            return null;
        }
        if (xml.length > MAX_FILE_SIZE) {
            this.lastMessage = "That file is too big (max 2 MB). It hasn't been added.";
            return null;
        }

        const normalized = normalizeXmlForDedup(xml);
        const existing = this.bots.find(bot => normalizeXmlForDedup(bot.xml) === normalized);
        if (existing) {
            this.selectedId = existing.id;
            if (galleryKind && !existing.galleryKind) {
                existing.galleryKind = galleryKind;
            }
            this.persist();
            const analysis = analyze(existing.xml);
            this.lastMessage = `“${existing.name}” is already in the library${
                analysis.blockCount ? ` (${analysis.blockCount} blocks · ${analysis.contract || existing.name})` : ''
            }.`;
            return existing;
        }

        const record: LibraryBot = {
            id: `te_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
            name: cleanLibraryBotName(rawName),
            xml,
            createdAt: Date.now(),
            source,
            galleryKind,
        };
        this.bots = [record, ...this.bots].slice(0, MAX_LIBRARY);
        this.selectedId = record.id;
        this.persist();
        const analysis = analyze(record.xml);
        this.lastMessage = `Added “${record.name}” (${analysis.blockCount} blocks · ${analysis.contract || 'unknown contract'}).`;
        return record;
    }

    addTemplateXml(xml: string, rawName: string, galleryKind: string): LibraryBot | null {
        if (this.isBusyError) {
            this.lastMessage = 'Stop the running bot before adding a template.';
            return null;
        }
        const inlineExisting = this.bots.find(bot => bot.galleryKind === galleryKind);
        if (inlineExisting) {
            // Mirrors DBots: reuse the gallery record, do not duplicate.
            this.selectedId = inlineExisting.id;
            this.lastMessage = `“${inlineExisting.name}” is already in the library.`;
            return inlineExisting;
        }

        const record: LibraryBot = {
            id: `te_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
            name: cleanLibraryBotName(rawName),
            xml,
            createdAt: Date.now(),
            source: 'gallery',
            galleryKind,
        };
        this.bots = [record, ...this.bots].slice(0, MAX_LIBRARY);
        this.selectedId = record.id;
        this.persist();
        const analysis = analyze(record.xml);
        this.lastMessage = `Added “${record.name}” (${analysis.blockCount} blocks · ${analysis.contract || 'unknown contract'}).`;
        return record;
    }

    seedIfEmpty(sampleXml: string, name = 'frequencyfade60_bot', galleryKind: FreeBotKind = 'fade') {
        if (this.bots.length > 0) return false;
        const record: LibraryBot = {
            id: 'te_frequencyfade60',
            name,
            xml: sampleXml,
            createdAt: Date.now(),
            source: 'seed',
            galleryKind,
        };
        this.bots = [record];
        this.selectedId = record.id;
        this.persist();
        this.lastMessage = `Added “${name}” from the bundled sample to your library.`;
        return true;
    }

    async importFile(file: File): Promise<LibraryBot | null> {
        if (file.size > MAX_FILE_SIZE) {
            this.lastMessage = "That file is too big (max 2 MB). It hasn't been added.";
            return null;
        }
        if (!file.name.toLowerCase().endsWith('.xml') && file.type && !file.type.includes('xml')) {
            this.lastMessage = "That doesn't look like an XML bot file. Nothing was added.";
            return null;
        }
        try {
            const text =
                typeof file.text === 'function'
                    ? await file.text()
                    : await new Promise<string>((resolve, reject) => {
                          const reader = new FileReader();
                          reader.onload = () => resolve(String(reader.result || ''));
                          reader.onerror = () => reject(reader.error);
                          reader.readAsText(file);
                      });
            return this.addXml(text, file.name, 'import');
        } catch {
            this.lastMessage = 'That file could not be read. Nothing was added.';
            return null;
        }
    }

    remove(id: string) {
        if (this.isBusyError) {
            this.lastMessage = 'Stop the running bot before removing library bots.';
            return;
        }
        const target = this.bots.find(bot => bot.id === id);
        this.bots = this.bots.filter(bot => bot.id !== id);
        if (this.selectedId === id) {
            this.selectedId = this.bots[0]?.id || null;
        }
        this.persist();
        this.lastMessage = target ? `Removed “${target.name}” from the library.` : 'Bot removed from the library.';
    }

    checkBot(id: string): LibraryCheckReport | null {
        const bot = this.bots.find(item => item.id === id);
        if (!bot) return null;
        this.selectedId = id;
        const analysis = analyze(bot.xml);
        return {
            valid: analysis.valid,
            hasErrors: analysis.hasErrors,
            issues: analysis.issues.slice(0, 6),
            contract: analysis.contract,
            purchaseContract: analysis.purchaseContract,
            symbol: analysis.symbol,
            duration: analysis.duration,
            durationUnit: analysis.durationUnit,
            barrier: analysis.barrier,
            finalBarrier: analysis.finalBarrier,
            vars: analysis.vars,
        };
    }

    /** Load a gallery template straight into Bot Builder — no library detour. */
    async loadTemplateToBuilder(kind: FreeBotKind): Promise<boolean> {
        if (this.builderRunning) {
            this.lastMessage = 'Stop the running bot before loading another bot.';
            return false;
        }
        const template = getFreeBotTemplate(kind);
        const name = cleanLibraryBotName(template.fileName);
        // loadStrategyToBuilder expects a saved-workspace-shaped strategy object (see load-modal-store).
        await this.rootStore.load_modal.loadStrategyToBuilder({
            id: `template_${kind}`,
            name,
            xml: template.xml,
            save_type: 'local',
        });
        this.rootStore.dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
        this.lastMessage = `Loaded “${name}” in Bot Builder.`;
        return true;
    }

    async openBot(id: string): Promise<boolean> {
        const bot = this.bots.find(item => item.id === id);
        if (!bot) return false;
        this.selectedId = id;
        // loadStrategyToBuilder expects a saved-workspace-shaped strategy object (see load-modal-store).
        await this.rootStore.load_modal.loadStrategyToBuilder({
            id: bot.id,
            name: bot.name,
            xml: bot.xml,
            save_type: 'local',
        });
        this.rootStore.dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
        this.lastMessage = `Opened “${bot.name}” in Bot Builder.`;
        return true;
    }

    async startBot(id: string) {
        const bot = this.bots.find(item => item.id === id);
        if (!bot) return false;
        if (this.builderRunning) {
            this.lastMessage = 'A bot is already running.';
            return false;
        }
        const analysis = analyze(bot.xml);
        if (!analysis.valid || analysis.hasErrors) {
            this.lastMessage = `“${bot.name}” has errors in its checks and cannot be started from the library. Open it in Bot Builder to fix it.`;
            return false;
        }
        const opened = await this.openBot(id);
        if (!opened) return false;
        // Reuse the real run path: it validates mandatory blocks, checks login, and registers listeners.
        await this.rootStore.run_panel.onRunButtonClick();
        this.lastMessage = `Started “${bot.name}” in Bot Builder.`;
        return true;
    }

    clearMessage() {
        this.lastMessage = null;
    }
}
