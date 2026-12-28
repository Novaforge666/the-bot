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
    it('renders the reference-style hero, ticker labels, and the gallery bots', () => {
        render(<LandingPage onEnter={jest.fn()} />);
        expect(screen.getByRole('heading', { name: /free bots ready to load/i })).toBeTruthy();
        expect(screen.getAllByText('Volatility 100 (1s)').length).toBeGreaterThan(0);
        expect(screen.getByRole('heading', { name: 'FrequencyFade-60' })).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'AbsentDigit-50' })).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'TrendRide-70' })).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'MatchDiff-30' })).toBeTruthy();
        expect(screen.getAllByText(/StartingStake/).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/last 30/).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/keeps multiplying/i).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/waiting gates/i).length).toBeGreaterThan(0);
        expect(screen.queryByRole('heading', { name: 'Pythia' })).toBeNull();
    });

    it('enters the app from the hero CTAs and bot cards', () => {
        const onEnter = jest.fn();
        render(<LandingPage onEnter={onEnter} />);

        fireEvent.click(screen.getByText('Log In and Trade'));
        expect(onEnter).toHaveBeenLastCalledWith('dashboard');

        fireEvent.click(screen.getAllByText('Get this bot')[0]);
        expect(onEnter).toHaveBeenLastCalledWith('free_bots');

        fireEvent.click(screen.getByText('Log In'));
        expect(onEnter).toHaveBeenLastCalledWith('dashboard');
    });
});
