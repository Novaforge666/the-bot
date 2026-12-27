import { CANONICAL_APP_ORIGIN, resolveOAuthRedirectUri } from '../config';

describe('resolveOAuthRedirectUri', () => {
    it('returns the canonical production origin for Vercel alias hosts', () => {
        expect(resolveOAuthRedirectUri('https://thevert-the-vert.vercel.app', 'thevert-the-vert.vercel.app')).toBe(
            CANONICAL_APP_ORIGIN
        );
        expect(
            resolveOAuthRedirectUri(
                'https://thevert-qq3n37v6b-the-vert.vercel.app',
                'thevert-qq3n37v6b-the-vert.vercel.app'
            )
        ).toBe(CANONICAL_APP_ORIGIN);
    });

    it('leaves the registered production domain untouched', () => {
        expect(resolveOAuthRedirectUri('https://thevert-seven.vercel.app', 'thevert-seven.vercel.app')).toBe(
            'https://thevert-seven.vercel.app'
        );
    });

    it('leaves custom domains and localhost untouched', () => {
        expect(resolveOAuthRedirectUri('https://bot.example.com', 'bot.example.com')).toBe('https://bot.example.com');
        expect(resolveOAuthRedirectUri('http://localhost:3000', 'localhost')).toBe('http://localhost:3000');
    });

    it('does not rewrite unrelated vercel.app hosts', () => {
        expect(resolveOAuthRedirectUri('https://other-the-vert.vercel.app', 'other-the-vert.vercel.app')).toBe(
            'https://other-the-vert.vercel.app'
        );
    });
});
