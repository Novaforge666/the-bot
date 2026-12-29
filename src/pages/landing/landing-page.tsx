import React from 'react';
import { FREE_BOT_TEMPLATES } from '@/features/tick-extinction/gallery-templates';
import { CONTRACT_LABELS, digitAnalysisSide } from '@/features/tick-extinction/xml-analyzer';
import { useMarketTicker } from './use-market-ticker';
import './landing-page.scss';

type TLandingPageProps = {
    /** Enter the app at the given tab hash (e.g. 'free_bots'). */
    onEnter: (hashName: string) => void;
};

const BarsIcon = () => (
    <svg width='22' height='22' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
        <rect x='3' y='12' width='4' height='8' rx='1' fill='#f97316' />
        <rect x='10' y='7' width='4' height='13' rx='1' fill='#fb923c' />
        <rect x='17' y='3' width='4' height='17' rx='1' fill='#ea580c' />
    </svg>
);

const PulseIcon = () => (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.4' aria-hidden='true'>
        <path d='M3 12h4l2.5-6 4 12 2.5-6H21' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
);

const BoltIcon = () => (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>
        <path d='M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2z' />
    </svg>
);

const AlertIcon = () => (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
        <path d='M12 3 2.5 20h19L12 3z' strokeLinejoin='round' />
        <path d='M12 10v4.5' strokeLinecap='round' />
        <path d='M12 17.4v.1' strokeLinecap='round' />
    </svg>
);

const FEATURES = [
    {
        title: 'Every-tick execution',
        text: 'Fast mode is the default: the engine’s idle waits collapse to milliseconds, so analysis and purchase run back-to-back on each tick the market sends — no artificial delays.',
    },
    {
        title: 'Analysis you can read',
        text: 'Every bot states its exact legs up front — a real digit analysis at every settlement (last-30 frequency fade, absent-digit scan, last-10 trend ride, hot/absent Match-or-Diff), and a martingale that keeps multiplying until a win or your stop-loss — on its card, in your library, and in the Checks panel.',
    },
    {
        title: 'Stakes your way',
        text: 'Two settings only — StartingStake (your run-1 stake) and Martingale Multiplier in Run-once-at-start. After a loss the stake multiplies by YOUR multiplier and the bot re-analyses for the next run; TP/SL guardrails calculate automatically from your settings. No waiting gates, no cooldowns.',
    },
    {
        title: 'One-click load',
        text: 'No library detours. Pick a bot in the gallery and it loads straight into Bot Builder, ready to tweak and run.',
    },
];

const STEPS = [
    { title: '1 · Load a bot', text: 'Choose from three ready-made bots in the Free Bots gallery.' },
    { title: '2 · Set your start values', text: 'StartingStake (first stake) and Martingale Multiplier are the only numbers to set — the multiplying recovery progression and TP/SL calculate themselves from your settings.' },
    { title: '3 · Run every tick', text: 'Press Run. Analysis and execution happen on every tick, with no added delay.' },
];

const LandingPage = ({ onEnter }: TLandingPageProps) => {
    const { quotes, live } = useMarketTicker();

    const tickerItems = (keyPrefix: string) =>
        quotes.map(quote => (
            <span key={`${keyPrefix}-${quote.symbol}`} className='te-landing__ticker-item'>
                <span className='te-landing__ticker-sym'>{quote.label}</span>
                {quote.changePct == null ? (
                    <span className='te-landing__ticker-flat'>—</span>
                ) : (
                    <span className={quote.changePct >= 0 ? 'te-landing__ticker-up' : 'te-landing__ticker-down'}>
                        {quote.changePct >= 0 ? '▲' : '▼'} {quote.changePct >= 0 ? '+' : ''}
                        {quote.changePct.toFixed(2)}%
                    </span>
                )}
            </span>
        ));

    return (
        <div className='te-landing'>
            <header className='te-landing__header'>
                <span className='te-landing__brand'>
                    <BarsIcon />
                    <span className='te-landing__brand-text'>
                        <span>
                            Tick<span className='te-landing__brand-accent'>Extinction</span>
                        </span>
                        <span className='te-landing__powered'>
                            powered by <span className='te-landing__deriv'>deriv</span>
                        </span>
                    </span>
                </span>
                <nav className='te-landing__nav' aria-label='Landing'>
                    <a href='#te-landing-bots'>Bots</a>
                    <a href='#te-landing-features'>Features</a>
                    <a href='#te-landing-how'>How it works</a>
                </nav>
                <button type='button' className='te-landing__btn te-landing__btn--ghost' onClick={() => onEnter('dashboard')}>
                    Log In
                </button>
                <button type='button' className='te-landing__btn te-landing__btn--primary' onClick={() => onEnter('free_bots')}>
                    Get Started
                </button>
            </header>

            <div className='te-landing__ticker' aria-label='Live market ticker'>
                <div className='te-landing__ticker-track'>
                    {tickerItems('a')}
                    {tickerItems('b')}
                </div>
            </div>

            <main>
                <section className='te-landing__hero'>
                    <span className='te-landing__badge'>
                        <span className='te-landing__badge-dot' />
                        Free bots. Real market tools.
                    </span>
                    <h1>
                        Free <span className='te-landing__grad'>bots</span> ready to <span className='te-landing__grad'>load</span>
                    </h1>
                    <p className='te-landing__lede'>
                        Search proven templates, check exactly which digits each bot analyses, and load straight into
                        the bot builder — executing on every tick, with no delays.
                    </p>
                    <div className='te-landing__cta-stack'>
                        <button type='button' className='te-landing__btn te-landing__btn--primary te-landing__btn--xl' onClick={() => onEnter('dashboard')}>
                            <PulseIcon />
                            Log In and Trade
                        </button>
                        <a
                            className='te-landing__btn te-landing__btn--light te-landing__btn--xl'
                            href='https://deriv.com/signup'
                            target='_blank'
                            rel='noreferrer'
                        >
                            <BoltIcon />
                            Create Free Account
                        </a>
                    </div>
                    <a className='te-landing__explore' href='#te-landing-bots'>
                        Explore the bots ↓
                    </a>

                    <div className='te-landing__stats'>
                        <div className='te-landing__stat te-landing__stat--highlight'>
                            <span className='te-landing__stat-icon'>
                                <AlertIcon />
                            </span>
                            <span className='te-landing__stat-text'>
                                <strong>Free</strong>
                                <small>BOT TEMPLATES</small>
                            </span>
                        </div>
                        <div className='te-landing__stat'>
                            <span className='te-landing__stat-text'>
                                <strong>24/7</strong>
                                <small>SYNTHETIC MARKET FOCUS</small>
                            </span>
                        </div>
                        <div className='te-landing__stat'>
                            <span className='te-landing__stat-text'>
                                <strong>Tick Extinction</strong>
                                <small>BRANDED WORKSPACE</small>
                            </span>
                        </div>
                        <div className='te-landing__stat'>
                            <span className='te-landing__stat-text'>
                                <strong>
                                    <span className={live ? 'te-landing__live-dot' : 'te-landing__live-dot te-landing__live-dot--off'} />
                                    {live ? 'Live' : 'Connecting…'}
                                </strong>
                                <small>MARKET STATUS</small>
                            </span>
                        </div>
                    </div>
                </section>

                <section id='te-landing-bots' className='te-landing__section'>
                    <h2>The bots</h2>
                    <p className='te-landing__section-lede'>
                        Each card states the analysed digit side and the exact entry condition.
                    </p>
                    <div className='te-landing__grid'>
                        {FREE_BOT_TEMPLATES.map(template => (
                            <article key={template.kind} className='te-landing__card'>
                                <span className='te-landing__glyph' aria-hidden='true'>
                                    {template.glyph}
                                </span>
                                <h3>{template.name}</h3>
                                <span className='te-landing__epithet'>{template.epithet}</span>
                                <p>{template.description}</p>
                                <span className='te-landing__meta'>
                                    {template.symbol} · {CONTRACT_LABELS[template.contract] || template.contract}
                                    {template.barrier != null
                                        ? ` · barrier ${template.barrier} (${digitAnalysisSide(template.contract, template.barrier)})`
                                        : ''}
                                </span>
                                <button type='button' className='te-landing__btn te-landing__btn--primary' onClick={() => onEnter('free_bots')}>
                                    Get this bot
                                </button>
                            </article>
                        ))}
                    </div>
                </section>

                <section id='te-landing-features' className='te-landing__section'>
                    <h2>Built for tick-speed trading</h2>
                    <div className='te-landing__grid te-landing__grid--features'>
                        {FEATURES.map(feature => (
                            <article key={feature.title} className='te-landing__card'>
                                <h3>{feature.title}</h3>
                                <p>{feature.text}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <section id='te-landing-how' className='te-landing__section'>
                    <h2>How it works</h2>
                    <div className='te-landing__grid te-landing__grid--features'>
                        {STEPS.map(step => (
                            <article key={step.title} className='te-landing__card'>
                                <h3>{step.title}</h3>
                                <p>{step.text}</p>
                            </article>
                        ))}
                    </div>
                    <div className='te-landing__cta-row'>
                        <button type='button' className='te-landing__btn te-landing__btn--primary te-landing__btn--lg' onClick={() => onEnter('free_bots')}>
                            Start with a free bot
                        </button>
                    </div>
                </section>
            </main>

            <footer className='te-landing__footer'>
                <span>
                    Tick<span className='te-landing__brand-accent'>Extinction</span>
                </span>
                <p>
                    Trading digit contracts involves risk of loss. Bots analyse market ticks and execute automatically —
                    always verify settings (stakes, recovery ladder, limits) before running on a real account.
                </p>
            </footer>
        </div>
    );
};

export default LandingPage;
