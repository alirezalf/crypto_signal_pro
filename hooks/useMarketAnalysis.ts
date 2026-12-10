
import { useState, useEffect, useRef } from 'react';
import { Candle, SignalResult, StrategyConfig, StrategyType, Coin, TimeFrame, SentSignal, StrategyWeights } from '../types';
import { getCandleDuration } from '../services/mockData';
import { fetchCandleHistory } from '../services/api';
import { analyzeMarket } from '../services/marketAnalyzer';
import { processIndicators } from '../services/indicatorProcessor';
import { useCryptoScanner, MarketCandidate } from './useCryptoScanner';
import { useLivePriceStream } from './useLivePriceStream';

// Re-export for compatibility
export type { MarketCandidate };

export interface MarketDataState {
    candles: Candle[];
    signal: SignalResult;
    lastPrice: number;
    updatedAt: number;
    priceSource: 'history' | 'websocket';
}

export const useMarketAnalysis = (
  coins: Coin[],
  activeTabs: string[],
  config: StrategyConfig,
  strategy: StrategyType,
  timeFrame: TimeFrame,
  isAutoTradingEnabled: boolean = false,
  onAutoSignalTriggered?: (signal: SentSignal) => void,
  strategyWeights?: StrategyWeights,
  canAutoTrack: boolean = false,
  isScannerEnabled: boolean = true,
  learningAdjustment = 1,
  learningSampleCount = 0
) => {
  const [marketData, setMarketData] = useState<Record<string, MarketDataState>>({});
  
  const {
      scanningCoin,
      potentialCandidates,
      scanProgress,
      scanTotal,
      reliableCount: scanReady,
      isScanning,
      scanError
  } = useCryptoScanner(
      coins,
      config,
      strategy,
      timeFrame,
      strategyWeights,
      isAutoTradingEnabled,
      onAutoSignalTriggered,
      canAutoTrack,
      isScannerEnabled,
      learningAdjustment,
      learningSampleCount
  );
  
  // Delegate WebSocket Stream Logic
  const latestPricesRef = useLivePriceStream(activeTabs, coins);

  // Refs for performance and state access in callbacks
  const historyRef = useRef<Record<string, Candle[]>>({});
  const historyLimitRef = useRef(config.backtestCandles);
  const timeFrameRef = useRef<TimeFrame>(timeFrame);
  const analysisContextRef = useRef({
      config, strategy, strategyWeights, learningAdjustment, learningSampleCount
  });
  analysisContextRef.current = {
      config, strategy, strategyWeights, learningAdjustment, learningSampleCount
  };
  const coinsRef = useRef<Coin[]>(coins);
  const refreshingHistoryRef = useRef(new Set<string>());
  const isMountedRef = useRef(true);
  
  // Throttle Control
  const lastProcessedTimeRef = useRef(0);

  // Sync Refs
  useEffect(() => { coinsRef.current = coins; }, [coins]);
  
  // Cleanup
  useEffect(() => {
      isMountedRef.current = true;
      return () => { isMountedRef.current = false; };
  }, []);

  // Detect TimeFrame Change to reset state if needed
  useEffect(() => { 
      if (timeFrameRef.current !== timeFrame) {
          historyRef.current = {};
          setMarketData({});
      }
      timeFrameRef.current = timeFrame; 
  }, [timeFrame]);

  useEffect(() => {
      if (historyLimitRef.current === config.backtestCandles) return;
      historyLimitRef.current = config.backtestCandles;
      historyRef.current = {};
      setMarketData(prev => {
          const next = { ...prev };
          activeTabs.forEach(coinId => { delete next[coinId]; });
          return next;
      });
  }, [activeTabs, config.backtestCandles]);

  // --- 1. INITIALIZATION & DATA LOADING ---
  useEffect(() => {
    const initTabs = async () => {
        // Only fetch for tabs that don't have data for the *current* timeframe
        const tabsToFetch = activeTabs.filter(id => id !== 'OVERVIEW' && !historyRef.current[id]);

        if (tabsToFetch.length === 0) return;

        tabsToFetch.forEach(async (coinId) => {
            const coin = coins.find(c => c.id === coinId);
            if (!coin) return;

            // REMOVED: The "Preemptive Mock Data" generation block was here.
            // This prevents the chart from showing fake data then jumping to real data.

            try {
                // Fetch Real Data directly
                const realCandles = await fetchCandleHistory(
                    coin,
                    timeFrame,
                    config.backtestCandles,
                    {
                        allowSimulatedFallback: config.apiSource === 'Mock',
                        preferredApiId: config.activeApiId
                    }
                );
                
                if (!isMountedRef.current) return;
                // Double check if timeframe hasn't changed while fetching
                if (
                    timeFrameRef.current !== timeFrame ||
                    historyLimitRef.current !== config.backtestCandles
                ) return;

                if (realCandles.length > 0) {
                    historyRef.current[coinId] = realCandles;
                    
                    // Heavy calculation in async to not block UI
                    const {
                        config: latestConfig,
                        strategy: latestStrategy,
                        strategyWeights: latestWeights,
                        learningAdjustment: latestLearningAdjustment,
                        learningSampleCount: latestLearningSampleCount
                    } =
                        analysisContextRef.current;
                    const processedReal = processIndicators(realCandles, latestConfig);
                    const signalReal = analyzeMarket(processedReal, latestConfig, latestStrategy, latestWeights, {
                        confidenceAdjustment: latestLearningAdjustment,
                        learningSampleCount: latestLearningSampleCount
                    });
                    
                    setMarketData(prev => ({
                        ...prev,
                        [coinId]: { 
                            candles: processedReal, 
                            signal: signalReal, 
                            lastPrice: realCandles[realCandles.length-1].close,
                            updatedAt: Date.now(),
                            priceSource: 'history'
                        }
                    }));
                }
            } catch (e) {
                console.error(`Failed to load data for ${coinId}`, e);
            }
        });
    };

    initTabs();
  }, [activeTabs, timeFrame, config]); 

  useEffect(() => {
      const updates: Record<string, MarketDataState> = {};
      for (const coinId of activeTabs) {
          const candles = historyRef.current[coinId];
          if (!candles?.length) continue;
          const processed = processIndicators(candles, config);
          updates[coinId] = {
              candles: processed,
              signal: analyzeMarket(processed, config, strategy, strategyWeights, {
                  confidenceAdjustment: learningAdjustment,
                  learningSampleCount
              }),
              lastPrice: processed[processed.length - 1].close,
              updatedAt: Date.now(),
              priceSource: 'history'
          };
      }
      if (Object.keys(updates).length) {
          setMarketData(prev => ({ ...prev, ...updates }));
      }
  }, [activeTabs, config, strategy, strategyWeights, learningAdjustment, learningSampleCount]);

  // --- 2. PROCESSING LOOP (THROTTLED & ROBUST) ---
  useEffect(() => {
      const loop = setInterval(() => {
      if (!isMountedRef.current) return;
      if (Object.keys(latestPricesRef.current).length === 0) return;
          const now = Date.now();
      if (now - lastProcessedTimeRef.current < 1000) return;

          const updatesToApply: Record<string, MarketDataState> = {};
          const processedSymbols: string[] = [];
          let hasUpdates = false;

          Object.keys(latestPricesRef.current).forEach(symbol => {
              const { price, time, volume } = latestPricesRef.current[symbol];
              const coin = coinsRef.current.find(c => c.symbol === symbol);
              if (!coin) return;
              const coinId = coin.id;
              if (!Number.isFinite(price)) return;
              
              if (!historyRef.current[coinId]) return;
              const candles = historyRef.current[coinId];
              if (candles.length === 0) return;

              const lastCandle = candles[candles.length - 1];
              
              // --- OUTLIER PROTECTION ---
              if (price <= 0 || (lastCandle.close > 0 && Math.abs(price - lastCandle.close) / lastCandle.close > 0.25)) {
                  return;
              }

              const candleDuration = getCandleDuration(timeFrameRef.current);
              
              // --- TIME SNAPPING ---
              const currentCandleTime = Math.floor(time / candleDuration) * candleDuration;
              const lastCandleTime = lastCandle.timestamp;
              if (currentCandleTime < lastCandleTime) {
                  processedSymbols.push(symbol);
                  return;
              }
              if (currentCandleTime > lastCandleTime + candleDuration) {
                  if (!refreshingHistoryRef.current.has(coinId)) {
                      refreshingHistoryRef.current.add(coinId);
                      const requestTimeFrame = timeFrameRef.current;
                      const requestLimit = historyLimitRef.current;
                      void fetchCandleHistory(coin, requestTimeFrame, requestLimit, {
                          allowSimulatedFallback: analysisContextRef.current.config.apiSource === 'Mock',
                          preferredApiId: analysisContextRef.current.config.activeApiId
                      })
                          .then(refreshedCandles => {
                              if (
                                  !isMountedRef.current ||
                                  timeFrameRef.current !== requestTimeFrame ||
                                  historyLimitRef.current !== requestLimit ||
                                  refreshedCandles.length === 0
                              ) return;
                              historyRef.current[coinId] = refreshedCandles;
                              const {
                                  config: latestConfig,
                                  strategy: latestStrategy,
                                  strategyWeights: latestWeights,
                                  learningAdjustment: latestLearningAdjustment,
                                  learningSampleCount: latestLearningSampleCount
                              } =
                                  analysisContextRef.current;
                              const processed = processIndicators(refreshedCandles, latestConfig);
                              setMarketData(prev => ({
                                  ...prev,
                                  [coinId]: {
                                      candles: processed,
                                      signal: analyzeMarket(processed, latestConfig, latestStrategy, latestWeights, {
                                          confidenceAdjustment: latestLearningAdjustment,
                                          learningSampleCount: latestLearningSampleCount
                                      }),
                                      lastPrice: processed[processed.length - 1].close,
                                      updatedAt: Date.now(),
                                      priceSource: 'history'
                                  }
                              }));
                          })
                          .catch(error => console.error(`Failed to refresh candle history for ${coinId}`, error))
                          .finally(() => refreshingHistoryRef.current.delete(coinId));
                  }
                  processedSymbols.push(symbol);
                  return;
              }

              if (currentCandleTime > lastCandleTime) {
                  // NEW CANDLE DETECTED
                  const newCandle: Candle = {
                      time: new Date(currentCandleTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                      timestamp: currentCandleTime,
                      open: price, 
                      high: price,
                      low: price,
                      close: price,
                      volume
                  };
                  candles.push(newCandle);
                  if (candles.length > 500) candles.shift(); 
              } else {
                  // UPDATE EXISTING CANDLE
                  if (currentCandleTime === lastCandleTime) {
                      lastCandle.close = price;
                      lastCandle.high = Math.max(lastCandle.high, price);
                      lastCandle.low = Math.min(lastCandle.low, price);
                      lastCandle.volume = (lastCandle.volume || 0) + volume;
                  }
              }

              // Re-calculate Indicators
              const processed = processIndicators(candles, config);
              const signal = analyzeMarket(processed, config, strategy, strategyWeights, {
                  confidenceAdjustment: learningAdjustment,
                  learningSampleCount
              });

              updatesToApply[coinId] = {
                  candles: processed, 
                  signal,
                  lastPrice: price,
                  updatedAt: now,
                  priceSource: 'websocket'
              };
              processedSymbols.push(symbol);
              hasUpdates = true;
          });

          if (hasUpdates && isMountedRef.current) {
              setMarketData(prev => ({ ...prev, ...updatesToApply }));
              lastProcessedTimeRef.current = now;
          }
          processedSymbols.forEach(symbol => { delete latestPricesRef.current[symbol]; });

      }, 250);

      return () => clearInterval(loop);
  }, [config, strategy, strategyWeights, learningAdjustment, learningSampleCount]);

  return {
      marketData,
      scanningCoin,
      potentialCandidates,
      scanProgress,
      scanTotal,
      scanReady,
      isScanning,
      scanError
  };
};
