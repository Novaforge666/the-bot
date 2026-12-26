/* global globalThis */
import { evaluateExpression, parseNumericExpression } from '../evaluate-expression';

describe('parseNumericExpression', () => {
    beforeEach(() => {
        delete globalThis.__tickDelayPwned;
        delete globalThis.__tickDelaySpy;
        localStorage.removeItem('tickDelayPwned');
    });

    afterEach(() => {
        delete globalThis.__tickDelayPwned;
        delete globalThis.__tickDelaySpy;
        localStorage.removeItem('tickDelayPwned');
    });

    it.each([
        ['5', 5],
        [' 2 + 3 * 4 ', 14],
        ['(2 + 3) * 4', 20],
        ['10 % 3', 1],
        ['2 ** 3', 8],
        ['-1', -1],
        ['.5 + .25', 0.75],
        ['1e3', 1000],
        ['0x10', 16],
        ['Math.pow(2, 3)', 8],
        ['Math.sqrt(9)', 3],
        ['Math.abs(-2)', 2],
        ['Math.min(3, 1)', 1],
        ['Math.max(3, 1)', 3],
    ])('folds constant %j to %s', (input, expected) => {
        expect(parseNumericExpression(input)).toEqual({ kind: 'constant', value: expected });
    });

    it('recognizes supported Math constants without executing input', () => {
        expect(parseNumericExpression('Math.PI')).toEqual({ kind: 'constant', value: Math.PI });
        expect(parseNumericExpression('(1 + Math.sqrt(5)) / 2')).toEqual({
            kind: 'constant',
            value: (1 + Math.sqrt(5)) / 2,
        });
        expect(parseNumericExpression('Infinity')).toEqual({ kind: 'constant', value: Infinity });
    });

    it.each([
        'delay_ticks',
        'delay_ticks + 1',
        '-delay_ticks',
        'getDelay()',
        'Bot.getLastDigit()',
        'values[0]',
        'ready ? 1 : 2',
        'Math.pow(delay_ticks, 2)',
        'Math.random()',
        'obj.nested.value',
    ])('classifies dynamic expression %j without running it', input => {
        expect(parseNumericExpression(input)).toEqual({ kind: 'dynamic' });
    });

    it.each([
        '',
        '   ',
        null,
        undefined,
        5,
        '1 +',
        '(1',
        '1)',
        '1 2',
        'foo(',
        'foo bar',
        "'unterminated",
        'x = 1',
        '1; 2',
        '"5"',
        "'abc'",
        'NaN',
        '0/0',
        '1 + * 2',
    ])('rejects invalid input %j', input => {
        expect(parseNumericExpression(input)).toEqual({ kind: 'invalid' });
    });

    it('does not execute host-side payloads during validation', () => {
        globalThis.__tickDelaySpy = jest.fn(() => 123);

        expect(parseNumericExpression('__tickDelaySpy()')).toEqual({ kind: 'dynamic' });
        expect(globalThis.__tickDelaySpy).not.toHaveBeenCalled();

        expect(parseNumericExpression("localStorage.setItem('tickDelayPwned', 'yes')")).toEqual({
            kind: 'dynamic',
        });
        expect(localStorage.getItem('tickDelayPwned')).toBeNull();

        expect(parseNumericExpression('globalThis.__tickDelayPwned = true')).toEqual({ kind: 'invalid' });
        expect(parseNumericExpression('(() => { globalThis.__tickDelayPwned = true; return 1; })()')).toEqual({
            kind: 'invalid',
        });
        expect(parseNumericExpression("this.constructor.constructor('globalThis.__tickDelayPwned = true')()")).toEqual(
            { kind: 'dynamic' }
        );

        expect(globalThis.__tickDelayPwned).toBeUndefined();
    });
});

describe('evaluateExpression (backward-compatible wrapper)', () => {
    it('returns folded constants and stable sentinels without executing input', () => {
        globalThis.__tickDelaySpy = jest.fn(() => 123);

        expect(evaluateExpression('2 + 3')).toBe(5);
        expect(evaluateExpression('-1')).toBe(-1);
        expect(evaluateExpression('delay_ticks')).toBe('dynamic_input');
        expect(evaluateExpression('__tickDelaySpy()')).toBe('dynamic_input');
        expect(evaluateExpression('1 +')).toBe('invalid_input');
        expect(evaluateExpression('')).toBe('invalid_input');
        expect(globalThis.__tickDelaySpy).not.toHaveBeenCalled();

        delete globalThis.__tickDelaySpy;
    });
});
