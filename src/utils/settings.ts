import { safeJsonParse } from './safe-json-parse';

const SETTINGS_KEY = 'dbot_settings';

type TSettings = Record<string, unknown>;

// `dbot_settings` is user-writable localStorage: a corrupt value must degrade
// to "no settings" instead of throwing into every store that reads settings
// at construction time.
const getSettingsFromLocal = (): TSettings | null => {
    return safeJsonParse<TSettings | null>(localStorage.getItem(SETTINGS_KEY), null, (value): value is TSettings => {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    });
};

export const getSetting = (key: string) => {
    const settings = getSettingsFromLocal();
    if (!settings) return null;
    return settings[key];
};

export const storeSetting = (key: string, value: unknown) => {
    const settings = getSettingsFromLocal() || {};
    settings[key] = value;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const removeKeyValue = (key: string) => {
    const settings = getSettingsFromLocal() || {};
    delete settings[key];

    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};
