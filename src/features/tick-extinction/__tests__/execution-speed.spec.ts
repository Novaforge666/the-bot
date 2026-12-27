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

    it('shrinks the generated loop polls in Fast mode', () => {
        setExecutionFast(true);
        expect(scaleSleepSeconds(1)).toBe(0.05);
        expect(scaleSleepSeconds(5)).toBe(0.25);
        expect(scaleSleepSeconds(0.1)).toBe(0.02);
    });
});

describe('run-panel execution mode', () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(() => setExecutionFast(false));

    it('defaults to normal and toggles fast with persistence', () => {
        const rootStore = new RootStore({} as never);
        expect(rootStore.run_panel.execution_mode).toBe('normal');
        expect(isExecutionFast()).toBe(false);

        rootStore.run_panel.toggleExecutionMode();
        expect(rootStore.run_panel.execution_mode).toBe('fast');
        expect(isExecutionFast()).toBe(true);
        expect(window.localStorage.getItem('tick-extinction.execution-mode.v1')).toBe('fast');

        rootStore.run_panel.toggleExecutionMode();
        expect(rootStore.run_panel.execution_mode).toBe('normal');
        expect(isExecutionFast()).toBe(false);
    });

    it('restores the persisted fast mode on a fresh store', () => {
        window.localStorage.setItem('tick-extinction.execution-mode.v1', 'fast');
        const rootStore = new RootStore({} as never);
        expect(rootStore.run_panel.execution_mode).toBe('fast');
        expect(isExecutionFast()).toBe(true);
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
