import {
    isExecutionFast,
    scaleSleepSeconds,
    setExecutionFast,
} from '@/external/bot-skeleton/services/tradeEngine/utils/execution-speed';
import RootStore from '@/stores/root-store';
import { digitAnalysisSide } from '../xml-analyzer';

describe('execution-speed scaling', () => {
    afterEach(() => setExecutionFast(false));

    it('passes sleeps through untouched in Normal mode', () => {
        expect(isExecutionFast()).toBe(false);
        expect(scaleSleepSeconds(1)).toBe(1);
        expect(scaleSleepSeconds(5)).toBe(5);
    });

    it('collapses execution polls in Fast mode so every tick is acted on', () => {
        setExecutionFast(true);
        expect(scaleSleepSeconds(1)).toBe(0.01);
        expect(scaleSleepSeconds(5)).toBe(0.25);
        expect(scaleSleepSeconds(0.1)).toBe(0.005);
    });
});

describe('run-panel execution mode', () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(() => setExecutionFast(false));

    it('defaults to fast (no added delay) and toggles to normal with persistence', () => {
        const rootStore = new RootStore({} as never);
        expect(rootStore.run_panel.execution_mode).toBe('fast');
        expect(isExecutionFast()).toBe(true);

        rootStore.run_panel.toggleExecutionMode();
        expect(rootStore.run_panel.execution_mode).toBe('normal');
        expect(isExecutionFast()).toBe(false);
        expect(window.localStorage.getItem('tick-extinction.execution-mode.v1')).toBe('normal');

        rootStore.run_panel.toggleExecutionMode();
        expect(rootStore.run_panel.execution_mode).toBe('fast');
        expect(isExecutionFast()).toBe(true);
    });

    it('restores a persisted normal mode on a fresh store', () => {
        window.localStorage.setItem('tick-extinction.execution-mode.v1', 'normal');
        const rootStore = new RootStore({} as never);
        expect(rootStore.run_panel.execution_mode).toBe('normal');
        expect(isExecutionFast()).toBe(false);
    });
});

describe('digitAnalysisSide', () => {
    it('names the analysed low side for Digit Over (Pythia)', () => {
        expect(digitAnalysisSide('DIGITOVER', 3)).toBe('low side 0–3 analysed; buy wins on digits 4–9');
    });

    it('names the analysed side for the other digit contracts', () => {
        expect(digitAnalysisSide('DIGITUNDER', 3)).toContain('digits 0–2');
        expect(digitAnalysisSide('DIGITEVEN', 0)).toContain('even digits');
        expect(digitAnalysisSide('DIGITODD', 0)).toContain('odd digits');
        expect(digitAnalysisSide('CALL', 3)).toBe('');
    });
});
