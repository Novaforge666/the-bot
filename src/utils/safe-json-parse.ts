/**
 * Parse JSON read from storage (localStorage / sessionStorage / cookies)
 * without ever throwing.
 *
 * Stored values are untrusted input in practice: they can be truncated by a
 * quota error, written by an older app version with a different shape, or
 * edited by the user. A bare `JSON.parse` on such a value during render or
 * store construction throws `SyntaxError` and white-screens the app.
 *
 * Returns `fallback` when the input is null/empty, not valid JSON, or when
 * the optional `isValid` guard rejects the parsed shape.
 */
export function safeJsonParse<T>(raw: string | null | undefined, fallback: T, isValid?: (value: unknown) => value is T): T {
    if (!raw) return fallback;

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return fallback;
    }

    if (isValid) {
        return isValid(parsed) ? parsed : fallback;
    }
    return parsed as T;
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
