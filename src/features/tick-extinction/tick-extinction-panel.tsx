import React, { useEffect, useMemo, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import { FREE_BOT_TEMPLATES, getFreeBotTemplate,PYTHIA_SAMPLE_XML } from './gallery-templates';
import { analyzeStrategyXml, CONTRACT_LABELS, digitAnalysisSide } from './xml-analyzer';
import './tick-extinction.scss';

const scrollToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const downloadXml = (name: string, xml: string) => {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name.toLowerCase().endsWith('.xml') ? name : `${name}.xml`;
    anchor.click();
    URL.revokeObjectURL(url);
};

const TickExtinctionPanel = observer(() => {
    const { tick_extinction } = useStore();
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        tick_extinction?.seedIfEmpty(PYTHIA_SAMPLE_XML);
    }, [tick_extinction]);

    const analyses = useMemo(() => {
        const map = new Map<string, ReturnType<typeof analyzeStrategyXml>>();
        (tick_extinction?.bots || []).forEach(bot => map.set(bot.id, analyzeStrategyXml(bot.xml)));
        return map;
    }, [tick_extinction?.bots]);

    if (!tick_extinction) return null;

    const { bots, selectedBot, selectedReport, canStartSelected, builderRunning, lastMessage } = tick_extinction;

    const handleAddTemplate = (kind: (typeof FREE_BOT_TEMPLATES)[number]['kind']) => {
        const template = getFreeBotTemplate(kind);
        tick_extinction.addTemplateXml(template.xml, template.fileName, kind);
        scrollToId('te-library');
    };

    /** One-click create: add the template bot to the library and open it in Bot Builder. */
    const handleCreateBot = async (kind: (typeof FREE_BOT_TEMPLATES)[number]['kind']) => {
        const template = getFreeBotTemplate(kind);
        const bot = tick_extinction.addTemplateXml(template.xml, template.fileName, kind);
        if (bot) {
            await tick_extinction.openBot(bot.id);
        }
    };

    const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        await tick_extinction.importFile(file);
        scrollToId('te-library');
    };

    const varsEntries = selectedReport ? Object.entries(selectedReport.vars) : [];

    return (
        <section className='te-panel' aria-label='Tick Extinction bot gallery and library'>
            <div className='te-panel__header'>
                <h2>Tick Extinction — Bot Gallery &amp; Library</h2>
                <span className='te-panel__badge'>{bots.length} bot(s) in library</span>
            </div>
            <p className='te-panel__sub'>
                Start from a ready-made bot or import your own XML strategy. Bots
                you add here open in Bot Builder with the same runner as your saved workspaces.
            </p>

            {lastMessage && (
                <div className='te-panel__message' role='status'>
                    <span>{lastMessage}</span>
                    <button type='button' aria-label='Dismiss message' onClick={() => tick_extinction.clearMessage()}>
                        ×
                    </button>
                </div>
            )}

            {builderRunning && (
                <div className='te-panel__message' role='status'>
                    <span>A bot is running — library changes are paused until it stops.</span>
                </div>
            )}

            <h3 className='te-panel__section-title' id='te-gallery'>
                Bot Gallery
            </h3>
            <div className='te-panel__grid'>
                {FREE_BOT_TEMPLATES.map(template => (
                    <article key={template.kind} className='te-panel__card'>
                        <span className='te-panel__glyph' aria-hidden='true'>
                            {template.glyph}
                        </span>
                        <h3>{template.name}</h3>
                        <span className='te-panel__epithet'>{template.epithet}</span>
                        <p>{template.description}</p>
                        <span className='te-panel__meta'>
                            {template.symbol} · {CONTRACT_LABELS[template.contract] || template.contract}
                            {template.barrier != null
                                ? ` · barrier ${template.barrier} (${digitAnalysisSide(template.contract, template.barrier)})`
                                : ''}{' '}
                            · {template.duration} tick
                            {template.duration === 1 ? '' : 's'}
                        </span>
                        {template.requiresEntryPoint && (
                            <span className='te-panel__badge'>Needs an Entry Point — arrives in Phase 3</span>
                        )}
                        <div className='te-panel__actions'>
                            {template.kind === 'sample' && (
                                <button
                                    type='button'
                                    className='te-btn te-btn--primary'
                                    disabled={builderRunning}
                                    onClick={() => {
                                        void handleCreateBot(template.kind);
                                    }}
                                >
                                    Create bot
                                </button>
                            )}
                            <button
                                type='button'
                                className={template.kind === 'sample' ? 'te-btn' : 'te-btn te-btn--primary'}
                                disabled={builderRunning}
                                onClick={() => handleAddTemplate(template.kind)}
                            >
                                Add to library
                            </button>
                        </div>
                    </article>
                ))}
            </div>

            <h3 className='te-panel__section-title' id='te-library'>
                Your Library
            </h3>
            <div className='te-panel__actions' style={{ marginTop: 0, marginBottom: '1.2rem' }}>
                <input
                    ref={fileInputRef}
                    type='file'
                    accept='.xml,application/xml,text/xml'
                    style={{ display: 'none' }}
                    onChange={event => {
                        void handleImport(event);
                    }}
                />
                <button
                    type='button'
                    className='te-btn'
                    disabled={builderRunning}
                    onClick={() => fileInputRef.current?.click()}
                >
                    Import bot XML…
                </button>
            </div>

            {bots.length === 0 ? (
                <p className='te-panel__sub'>No bots yet. Add one from the gallery, build one above, or import an XML file.</p>
            ) : (
                <div className='te-panel__list'>
                    {bots.map(bot => {
                        const analysis = analyses.get(bot.id);
                        return (
                            <button
                                key={bot.id}
                                type='button'
                                className={`te-panel__row${
                                    selectedBot?.id === bot.id ? ' te-panel__row--selected' : ''
                                }`}
                                onClick={() => tick_extinction.select(bot.id)}
                            >
                                <span>
                                    <strong>{bot.name}</strong>
                                    <span className='te-panel__meta'>
                                        {' '}
                                        · {bot.source}
                                        {bot.galleryKind ? ` · ${bot.galleryKind}` : ''} ·{' '}
                                        {new Date(bot.createdAt).toLocaleDateString()}
                                    </span>
                                </span>
                                <span className='te-panel__meta'>
                                    {analysis?.symbol || '—'} ·{' '}
                                    {CONTRACT_LABELS[analysis?.contract || analysis?.purchaseContract || ''] ||
                                        analysis?.contract ||
                                        analysis?.purchaseContract ||
                                        'unknown contract'}
                                    {analysis?.finalBarrier != null
                                        ? ` · barrier ${analysis.finalBarrier} (${digitAnalysisSide(analysis?.contract || analysis?.purchaseContract || '', analysis.finalBarrier)})`
                                        : ''}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {selectedBot && selectedReport && (
                <div className='te-panel__checks' aria-label='Bot checks'>
                    <h3>
                        Checks — {selectedBot.name}
                    </h3>
                    <span className='te-panel__meta'>
                        {selectedReport.symbol || '—'} · {selectedReport.contract || selectedReport.purchaseContract || '—'}
                        {selectedReport.duration != null
                            ? ` · ${selectedReport.duration}${selectedReport.durationUnit ? ` ${selectedReport.durationUnit}` : ''}`
                            : ''}
                        {selectedReport.finalBarrier != null
                            ? ` · barrier ${selectedReport.finalBarrier} (${digitAnalysisSide(selectedReport.contract || selectedReport.purchaseContract || '', selectedReport.finalBarrier)})`
                            : ''}
                    </span>
                    <ul>
                        {selectedReport.issues.map((issue, index) => (
                            <li key={`${issue.level}-${index}`} className={`te-panel__issue--${issue.level}`}>
                                {issue.text}
                            </li>
                        ))}
                    </ul>
                    {varsEntries.length > 0 && (
                        <div className='te-panel__vars'>
                            Variables:{' '}
                            {varsEntries.map(([name, value]) => `${name} = ${value}`).join(' · ')}
                        </div>
                    )}
                    <div className='te-panel__actions'>
                        <button
                            type='button'
                            className='te-btn te-btn--primary'
                            disabled={!canStartSelected || builderRunning}
                            onClick={() => {
                                void tick_extinction.startBot(selectedBot.id);
                            }}
                        >
                            Start bot
                        </button>
                        <button
                            type='button'
                            className='te-btn'
                            onClick={() => {
                                void tick_extinction.openBot(selectedBot.id);
                            }}
                        >
                            Open in Bot Builder
                        </button>
                        <button
                            type='button'
                            className='te-btn'
                            onClick={() => downloadXml(selectedBot.name, selectedBot.xml)}
                        >
                            Download XML
                        </button>
                        <button
                            type='button'
                            className='te-btn'
                            disabled={builderRunning}
                            onClick={() => tick_extinction.remove(selectedBot.id)}
                        >
                            Remove
                        </button>
                    </div>
                    {!canStartSelected && (
                        <p className='te-panel__sub' style={{ marginTop: '0.8rem' }}>
                            This bot has errors in its checks, so Start is disabled. Open it in Bot Builder to fix it.
                        </p>
                    )}
                </div>
            )}
        </section>
    );
});

export default TickExtinctionPanel;
