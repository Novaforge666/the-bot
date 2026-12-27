import { fireEvent, render, screen } from '@testing-library/react';
import LandingPage from '../landing-page';
import { shouldShowLandingPage } from '../landing-utils';

describe('shouldShowLandingPage', () => {
    it('shows on a bare root visit', () => {
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/', false)).toBe(true);
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app', false)).toBe(true);
    });

    it('never intercepts tab deep links', () => {
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/#free_bots', false)).toBe(false);
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/#bot_builder', false)).toBe(false);
    });

    it('never intercepts OAuth callbacks', () => {
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/?code=abc&state=xyz', false)).toBe(false);
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/?error=access_denied', false)).toBe(false);
    });

    it('does not show within an entered session or on non-root paths', () => {
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/', true)).toBe(false);
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/preview', false)).toBe(false);
        expect(shouldShowLandingPage('https://thevert-seven.vercel.app/callback', false)).toBe(false);
    });
});

describe('LandingPage', () => {
    it('renders every gallery bot with its analysed side', () => {
        render(<LandingPage onEnter={jest.fn()} />);
        expect(screen.getByRole('heading', { name: 'Pythia' })).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'Janus' })).toBeTruthy();
        expect(screen.getAllByText(/low side 0–3 analysed/).length).toBeGreaterThan(0);
    });

    it('enters the app at the free-bots gallery from the hero CTA', () => {
        const onEnter = jest.fn();
        render(<LandingPage onEnter={onEnter} />);
        fireEvent.click(screen.getAllByText('Browse the free bots')[0]);
        expect(onEnter).toHaveBeenCalledWith('free_bots');
    });
});
