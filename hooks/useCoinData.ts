import React, { useState, useEffect, useRef } from 'react';
import { Coin, StrategyConfig } from '../types';
import { fetchMarketData } from '../services/api';

const isCoin = (value: unknown): value is Coin => {
    if (typeof value !== 'object' || value === null) return false;
    const coin = value as Record<string, unknown>;
    return typeof coin.id === 'string'
        && typeof coin.symbol === 'string'
        && typeof coin.name === 'string'
        && typeof coin.currentPrice === 'number'
        && typeof coin.change24h === 'number'
        && Array.isArray(coin.history);
};

const sanitizeCachedCoin = (coin: Coin): Coin => coin.priceSource !== 'live' ? coin : {
    ...coin,
    spread: undefined,
    marketCap: coin.marketCapProvider || coin.marketDataProvider === 'coinmarketcap' ? coin.marketCap : undefined,
    marketCapProvider: coin.marketCapProvider || (coin.marketDataProvider === 'coinmarketcap' ? 'coinmarketcap' : undefined),
    marketCapToFdv: Number.isFinite(coin.marketCapToFdv) ? coin.marketCapToFdv : undefined,
    tradeCount24h: coin.marketDataProvider === 'binance' && Number.isFinite(coin.tradeCount24h)
        ? coin.tradeCount24h
        : undefined,
    athPrice: undefined,
    athProvider: undefined,
    athDistance: undefined,
    dominance: coin.marketDataProvider === 'coinmarketcap' && Number.isFinite(coin.dominance)
        ? coin.dominance
        : undefined,
    sentiment: undefined,
    trend: undefined,
    change7d: undefined,
    whaleActivity: undefined,
    realizedVolatility30d: undefined,
    technicalRating: undefined,
    fundamentalScore: undefined,
    volatility: undefined,
    suitability: undefined,
    rsi14: undefined,
    nextSupport: undefined,
    nextResistance: undefined,
    holdersChange: undefined,
    prediction1d: undefined,
    prediction1w: undefined
};

export const loadCachedLiveCoins = (cachedValue: string | null): Coin[] => {
    if (!cachedValue) return [];
    try {
        const parsed: unknown = JSON.parse(cachedValue);
        return Array.isArray(parsed)
            ? parsed.filter(isCoin)
                .filter(coin => coin.priceSource === 'live')
                .map(sanitizeCachedCoin)
            : [];
    } catch {
        return [];
    }
};

export const useCoinData = (config: StrategyConfig, openTabsRef: React.MutableRefObject<string[]>) => {
    const [marketCoins, setMarketCoins] = useState<Coin[]>(() => {
        try {
            return loadCachedLiveCoins(localStorage.getItem('marketCoinsCache'));
        } catch {
            return [];
        }
    });
    const [loading, setLoading] = useState(true);

    // Function to manually add a coin (from search)
    const addCustomCoin = (newCoin: Coin) => {
        setMarketCoins(prev => {
            if (prev.find(c => c.id === newCoin.id)) return prev;
            return [newCoin, ...prev];
        });
    };

    // --- DATA LOADING STRATEGY ---
    // We prioritize Live API data. We replace the list with live data but try to preserve
    // local enhancements (like if we had specific logos or categories for MOCK items).
    useEffect(() => {
        const loadData = async (isBackground = false) => {
            if (!isBackground) setLoading(true);
            try {
                const liveCoins = await fetchMarketData(config);
                
                if (liveCoins && liveCoins.length > 0) {
                    setMarketCoins(prevCoins => {
                        // 1. Create a map of existing coins to preserve any local customizations if needed
                        const existingMap = new Map<string, Coin>(
                            prevCoins.map(c => [c.id, c] as [string, Coin])
                        );
                        
                        // 2. Build the new list from current provider data, not cached synthetic metrics.
                        const mergedList = liveCoins.map(liveCoin => {
                            const existing = existingMap.get(liveCoin.id);
                            if (existing) {
                                const liveHistory = liveCoin.historySource === 'live' ? liveCoin.history : [];
                                const cachedLiveHistory = existing.historySource === 'live' ? existing.history : [];
                                const history = liveHistory.length > 1 ? liveHistory : cachedLiveHistory;
                                return {
                                    ...liveCoin,
                                    logo: liveCoin.logo || existing.logo,
                                    history,
                                    historySource: history.length > 1 ? 'live' : undefined
                                };
                            }
                            // New coin from API
                            return liveCoin;
                        });

                        // 3. Ensure Open Tabs are not lost if they fell out of the top 500
                        openTabsRef.current.forEach(tabId => {
                            if (tabId !== 'OVERVIEW' && !mergedList.find(c => c.id === tabId)) {
                                const hiddenCoin = existingMap.get(tabId);
                                if (hiddenCoin?.priceSource === 'live') {
                                    mergedList.push(sanitizeCachedCoin(hiddenCoin));
                                }
                            }
                        });

                        // Update Cache
                        localStorage.setItem('marketCoinsCache', JSON.stringify(mergedList));
                        return mergedList;
                    });
                }
            } catch (e) {
                console.error("Market Data fetch error", e);
            } finally {
                if (!isBackground) setLoading(false);
            }
        };
        
        loadData(false);
        const interval = setInterval(() => loadData(true), 60000); 
        return () => clearInterval(interval);
    }, [config.activeApiId, config.customApiUrl]); 

    return { marketCoins, loading, addCustomCoin };
};
