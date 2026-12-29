/**
 * Landing-page gate.
 *
 * The landing page shows only on a bare visit to the app root: no tab hash,
 * no OAuth callback parameters, and not already entered this browser-tab
 * session. Deep links (#free_bots), OAuth returns (?code=…), the preview
 * route, and post-login reloads all go straight into the app.
 */
export const LANDING_ENTERED_KEY = 'tick-extinction.entered-app';

const OAUTH_PARAMS = ['code', 'state', 'error', 'error_description'];

export function shouldShowLandingPage(href: string, enteredApp: boolean): boolean {
    let url: URL;
    try {
        url = new URL(href, 'https://tick-extinction.invalid');
    } catch {
        return false;
    }
    if (enteredApp) return false;
    if (url.pathname !== '/' && url.pathname !== '') return false;
    if (url.hash) return false;
    if (OAUTH_PARAMS.some(param => url.searchParams.has(param))) return false;
    return true;
}

export function hasEnteredApp(): boolean {
    try {
        return window.sessionStorage.getItem(LANDING_ENTERED_KEY) === '1';
    } catch {
        return false;
    }
}

export function markAppEntered(): void {
    try {
        window.sessionStorage.setItem(LANDING_ENTERED_KEY, '1');
    } catch {
        // Storage unavailable (private mode) — the in-memory gate still applies for this mount.
    }
}
