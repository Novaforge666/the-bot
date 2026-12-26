import { isRecord, safeJsonParse } from '../safe-json-parse';

describe('safeJsonParse', () => {
    it('parses valid JSON', () => {
        expect(safeJsonParse('{"a":1}', {})).toEqual({ a: 1 });
        expect(safeJsonParse('[1,2]', [])).toEqual([1, 2]);
        expect(safeJsonParse('"x"', '')).toBe('x');
    });

    it('returns the fallback for null/undefined/empty input', () => {
        expect(safeJsonParse(null, {})).toEqual({});
        expect(safeJsonParse(undefined, {})).toEqual({});
        expect(safeJsonParse('', {})).toEqual({});
    });

    it('returns the fallback instead of throwing on corrupt JSON', () => {
        expect(() => safeJsonParse('{corrupt', {})).not.toThrow();
        expect(safeJsonParse('{corrupt', { fallback: true })).toEqual({ fallback: true });
        expect(safeJsonParse('undefined', [])).toEqual([]);
    });

    it('rejects parsed values that fail the shape guard', () => {
        expect(safeJsonParse('42', {}, isRecord)).toEqual({});
        expect(safeJsonParse('[1]', {}, isRecord)).toEqual({});
        expect(safeJsonParse('{"a":2}', {}, isRecord)).toEqual({ a: 2 });
    });
});

describe('isRecord', () => {
    it('accepts plain objects only', () => {
        expect(isRecord({})).toBe(true);
        expect(isRecord([])).toBe(false);
        expect(isRecord(null)).toBe(false);
        expect(isRecord('x')).toBe(false);
    });
});
