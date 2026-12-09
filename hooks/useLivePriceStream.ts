
import { useEffect, useRef, useCallback } from 'react';
import { Coin } from '../types';
import { wsManager } from '../services/websocketManager';

export const useLivePriceStream = (activeTabs: string[], coins: Coin[]) => {
    const latestPricesRef = useRef<Record<string, { price: number; time: number; volume: number }>>({});

    // WEBSOCKET HANDLER
    const handlePriceUpdate = useCallback((symbol: string, price: number, timestamp: number, quantity: number) => {
        const previous = latestPricesRef.current[symbol];
        latestPricesRef.current[symbol] = {
            price,
            time: timestamp,
            volume: (previous?.volume ?? 0) + (Number.isFinite(quantity) && quantity > 0 ? quantity : 0)
        };
    }, []);

    useEffect(() => {
        const activeSymbols = activeTabs
            .filter(id => id !== 'OVERVIEW')
            .map(id => coins.find(c => c.id === id)?.symbol)
            .filter(s => s) as string[];

        wsManager.connect(activeSymbols, handlePriceUpdate);

        return () => {
            wsManager.disconnect();
        };
    }, [activeTabs, handlePriceUpdate, coins]);

    return latestPricesRef;
};
