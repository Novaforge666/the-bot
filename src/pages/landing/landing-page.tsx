import React from 'react';
import { FREE_BOT_TEMPLATES } from '@/features/tick-extinction/gallery-templates';
import { CONTRACT_LABELS, digitAnalysisSide } from '@/features/tick-extinction/xml-analyzer';
import './landing-page.scss';

type TLandingPageProps = {
    /** Enter the app at the given tab hash (e.g. 'free_bots'). */
    onEnter: (hashName: string) => void;
};

const FEATURES = [
    {
        title: 'Every-tick execution',
        text: 'Fast mode is the default: the engine’s idle waits collapse to milliseconds, so analysis and purchase run back-to-back on each tick the market sends — no artificial delays.',
    },
    {
        title: 'Analysis you can read',
        text: 'Every bot names the exact digit side it analyses — “low side 0–3”, “even digits”, “digit 7” — on its card, in your library, and in the Checks panel.',
    },
    {
        title: 'Martingale your way',
        text: 'Stake, BaseStake and Multiplier live in the Run-once-at-start block. Set the multiplier to any value you want; a win resets the stake to base, overall +$5 / −$10 limits guard the run.',
    },
    {
        title: 'One-click load',
        text: 'No library detours. Pick a bot in the gallery and it loads straight into Bot Builder, ready to tweak and run.',
    },
];

const STEPS = [
    { title: '1 · Load a bot', text: 'Choose from eight ready-made digit strategies in the Free Bots gallery.' },
    { title: '2 · Set your start values', text: 'Stake, Multiplier and TP/SL are plain set-blocks in Run-once-at-start — edit any number.' },
    { title: '3 · Run every tick', text: 'Press Run. Analysis and execution happen on every tick, with no added delay.' },
];

const LandingPage = ({ onEnter }: TLandingPageProps) => (
    <div className='te-landing'>
        <header className='te-landing__header'>
            <span className='te-landing__brand'>
                Tick<span className='te-landing__brand-accent'>Extinction</span>
            </span>
            <nav className='te-landing__nav' aria-label='Landing'>
                <a href='#te-landing-bots'>Bots</a>
                <a href='#te-landing-features'>Features</a>
                <a href='#te-landing-how'>How it works</a>
            </nav>
            <button type='button' className='te-landing__btn te-landing__btn--primary' onClick={() => onEnter('free_bots')}>
                Browse free bots
            </button>
        </header>

        <main>
            <section className='te-landing__hero'>
                <span className='te-landing__eyebrow'>Digit bots · Volatility indices</span>
                <h1>
                    Digit analysis. <span className='te-landing__accent'>Every tick.</span> No delays.
                </h1>
                <p className='te-landing__lede'>
                    Ready-made Over/Under, Even/Odd, Matches/Differs and Rise/Fall bots that tell you exactly which
                    digits they analyse, execute the moment a tick lands, and stake by martingale rules you set at
                    start.
                </p>
                <div className='te-landing__cta-row'>
                    <button type='button' className='te-landing__btn te-landing__btn--primary te-landing__btn--lg' onClick={() => onEnter('free_bots')}>
                        Browse the free bots
                    </button>
                    <button type='button' className='te-landing__btn te-landing__btn--ghost te-landing__btn--lg' onClick={() => onEnter('bot_builder')}>
                        Open Bot Builder
                    </button>
                </div>
                <dl className='te-landing__stats'>
                    <div>
                        <dt>8</dt>
                        <dd>ready-made bots</dd>
                    </div>
                    <div>
                        <dt>Every tick</dt>
                        <dd>execution, no added delay</dd>
                    </div>
                    <div>
                        <dt>×Multiplier</dt>
                        <dd>editable at Run-once-at-start</dd>
                    </div>
                    <div>
                        <dt>+$5 / −$10</dt>
                        <dd>overall stop limits</dd>
                    </div>
                </dl>
            </section>

            <section id='te-landing-bots' className='te-landing__section'>
                <h2>The bots</h2>
                <p className='te-landing__section-lede'>Each card states the analysed digit side and the exact entry condition.</p>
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
                <div className='te-landing__cta-row te-landing__cta-row--center'>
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
                always verify settings (stake, multiplier, limits) before running on a real account.
            </p>
        </footer>
    </div>
);

export default LandingPage;
