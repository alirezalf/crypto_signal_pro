import { useEffect, useState } from 'react';
import { Coin, OrderBookEntry, RecentTrade } from '../types';
import { fetchMarketDepth, LiveMarketDepth } from '../services/api';

type ConnectionStatus = 'connecting' | 'live' | 'disconnected';

const EMPTY_ORDER_BOOK: { asks: OrderBookEntry[]; bids: OrderBookEntry[] } = { asks: [], bids: [] };
const EMPTY_TRADES: RecentTrade[] = [];

export const useOrderBookData = (coin: Pick<Coin, 'symbol' | 'marketDataProvider'> | null) => {
    const [snapshot, setSnapshot] = useState<LiveMarketDepth | null>(null);
    const [status, setStatus] = useState<ConnectionStatus>('connecting');
    const [error, setError] = useState<string | null>(null);
    const symbol = coin?.symbol;
    const provider = coin?.marketDataProvider;

    useEffect(() => {
        let cancelled = false;
        let refreshTimer: ReturnType<typeof setTimeout> | undefined;

        if (!symbol) {
            setSnapshot(null);
            setStatus('disconnected');
            setError(null);
            return;
        }

        setSnapshot(null);
        setStatus('connecting');
        setError(null);

        const refresh = async () => {
            try {
                const nextSnapshot = await fetchMarketDepth({ symbol, marketDataProvider: provider });
                if (cancelled) return;
                setSnapshot(nextSnapshot);
                setStatus('live');
                setError(null);
            } catch (requestError) {
                if (cancelled) return;
                setStatus('disconnected');
                setError(requestError instanceof Error ? requestError.message : 'Live order book connection failed');
            } finally {
                if (!cancelled) refreshTimer = setTimeout(refresh, 5000);
            }
        };

        void refresh();
        return () => {
            cancelled = true;
            if (refreshTimer) clearTimeout(refreshTimer);
        };
    }, [symbol, provider]);

    return {
        orderBookData: snapshot ?? EMPTY_ORDER_BOOK,
        recentTrades: snapshot?.recentTrades ?? EMPTY_TRADES,
        status,
        source: snapshot?.provider ?? null,
        updatedAt: snapshot?.fetchedAt ?? null,
        error
    };
};
