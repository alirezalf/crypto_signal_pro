import React, { useState, useEffect, useRef } from 'react';
import { Coin, StrategyConfig } from '../types';
import { MOCK_COINS } from '../constants/coins';
import { fetchMarketData, searchCoinsOnAPI } from '../services/api';

export const useCoinData = (config: StrategyConfig, openTabsRef: React.MutableRefObject<string[]>) => {
    // Initialize with cache if available, else use Mock initially
    const [marketCoins, setMarketCoins] = useState<Coin[]>(() => {
        try {
            const cached = localStorage.getItem('marketCoinsCache');
            return cached ? JSON.parse(cached) : MOCK_COINS;
        } catch (e) {
            return MOCK_COINS;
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
                        
                        // 2. Build new list mainly from LIVE data
                        const mergedList = liveCoins.map(liveCoin => {
                            const existing = existingMap.get(liveCoin.id);
                            if (existing) {
                                const liveHistory = liveCoin.historySource === 'live' ? liveCoin.history : [];
                                const cachedLiveHistory = existing.historySource === 'live' ? existing.history : [];
                                const history = liveHistory.length > 1 ? liveHistory : cachedLiveHistory;
                                // Keep existing logic/category if it's better, but take latest price
                                return {
                                    ...existing,
                                    currentPrice: liveCoin.currentPrice,
                                    priceSource: liveCoin.priceSource ?? 'live',
                                    priceUpdatedAt: liveCoin.priceUpdatedAt ?? Date.now(),
                                    marketDataProvider: liveCoin.marketDataProvider ?? existing.marketDataProvider,
                                    change24h: liveCoin.change24h,
                                    vol24h: liveCoin.vol24h,
                                    marketCap: liveCoin.marketCap,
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
                                if (hiddenCoin) mergedList.push(hiddenCoin);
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
