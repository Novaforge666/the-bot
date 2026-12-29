import React from 'react';

export type TickerQuote = {
    symbol: string;
    label: string;
    changePct: number | null;
};

const TICKER_SYMBOLS: Array<Omit<TickerQuote, 'changePct'>> = [
    { symbol: '1HZ100V', label: 'Volatility 100 (1s)' },
    { symbol: 'R_25', label: 'Volatility 25' },
    { symbol: 'R_50', label: 'Volatility 50' },
    { symbol: 'R_75', label: 'Volatility 75' },
    { symbol: 'R_100', label: 'Volatility 100' },
    { symbol: 'R_10', label: 'Volatility 10' },
];

const REFRESH_MS = 20000;

/**
 * Live market strip fed by Deriv's public ticks feed (no login needed).
 * Each symbol's change is computed from its last 10 ticks. Any failure
 * (offline, blocked socket) degrades gracefully to '—' placeholders.
 */
export function useMarketTicker(): { quotes: TickerQuote[]; live: boolean } {
    const [quotes, setQuotes] = React.useState<TickerQuote[]>(() =>
        TICKER_SYMBOLS.map(symbol => ({ ...symbol, changePct: null }))
    );
    const [live, setLive] = React.useState(false);

    React.useEffect(() => {
        const appId = process.env.NEXT_PUBLIC_DERIV_APP_ID;
        if (!appId || typeof WebSocket === 'undefined') return undefined;

        let closed = false;
        let socket: WebSocket;
        try {
            socket = new WebSocket(`wss://api.derivws.com/trading/v1/options/ws/public?app_id=${appId}`);
        } catch {
            return undefined;
        }

        const requestAll = () => {
            TICKER_SYMBOLS.forEach((symbol, index) => {
                try {
                    socket.send(
                        JSON.stringify({
                            ticks_history: symbol.symbol,
                            count: 10,
                            style: 'ticks',
                            req_id: 100 + index,
                            app_id: appId,
                        })
                    );
                } catch {
                    // socket not ready yet — next refresh will retry
                }
            });
        };

        socket.onopen = () => {
            if (closed) return;
            setLive(true);
            requestAll();
        };

        socket.onmessage = event => {
            try {
                const data = JSON.parse(String(event.data));
                if (data.msg_type !== 'ticks_history') return;
                const prices: number[] | undefined = data.history?.prices;
                if (!prices || prices.length < 2) return;
                const symbol =
                    TICKER_SYMBOLS.find(entry => entry.symbol === data.echo_req?.ticks_history)?.symbol ||
                    TICKER_SYMBOLS[Number(data.req_id) - 100]?.symbol;
                if (!symbol) return;
                const first = prices[0];
                const last = prices[prices.length - 1];
                if (!first) return;
                const changePct = ((last - first) / first) * 100;
                setQuotes(prev => prev.map(quote => (quote.symbol === symbol ? { ...quote, changePct } : quote)));
            } catch {
                // non-JSON or unexpected frame — ignore
            }
        };

        socket.onerror = () => {
            if (!closed) setLive(false);
        };
        socket.onclose = () => {
            if (!closed) setLive(false);
        };

        const timer = window.setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) requestAll();
        }, REFRESH_MS);

        return () => {
            closed = true;
            window.clearInterval(timer);
            try {
                socket.close();
            } catch {
                // already closed
            }
        };
    }, []);

    return { quotes, live };
}
