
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

const getClosedContextCandles = (
    candles: Candle[],
    timeFrame: TimeFrame,
    now = Date.now()
): Candle[] => candles.filter(candle =>
    candle.timestamp + getCandleDuration(timeFrame) <= now
);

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
  const multiTimeframeHistoryRef = useRef<Record<string, Partial<Record<TimeFrame, Candle[]>>>>({});
  const historyLimitRef = useRef(config.backtestCandles);
  const timeFrameRef = useRef<TimeFrame>(timeFrame);
  const analysisContextRef = useRef({
      config, strategy, strategyWeights, learningAdjustment, learningSampleCount
  });
  analysisContextRef.current = {
      config, strategy, strategyWeights, learningAdjustment, learningSampleCount
  };
  const getAnalysisOptions = (
      coinId: string,
      selectedTimeFrame: TimeFrame,
      context = analysisContextRef.current
  ) => ({
      confidenceAdjustment: context.learningAdjustment,
      learningSampleCount: context.learningSampleCount,
      timeFrame: selectedTimeFrame,
      multiTimeframeCandles: multiTimeframeHistoryRef.current[coinId]
  });
  const coinsRef = useRef<Coin[]>(coins);
  const refreshingHistoryRef = useRef(new Set<string>());
  const refreshingTimeframesRef = useRef(new Set<string>());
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
          multiTimeframeHistoryRef.current = {};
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
                const contextTimeFrames = [TimeFrame.M15, TimeFrame.H1, TimeFrame.H4, TimeFrame.D1]
                    .filter(contextTimeFrame => contextTimeFrame !== timeFrame);
                const [realCandles, contextCandles] = await Promise.all([
                    fetchCandleHistory(
                        coin,
                        timeFrame,
                        config.backtestCandles,
                        {
                            allowSimulatedFallback: config.apiSource === 'Mock',
                            preferredApiId: config.activeApiId
                        }
                    ),
                    Promise.all(contextTimeFrames.map(async contextTimeFrame => {
                        try {
                            const candles = await fetchCandleHistory(
                                coin,
                                contextTimeFrame,
                                Math.min(config.backtestCandles, 300),
                                {
                                    allowSimulatedFallback: false,
                                    scannerMode: true,
                                    preferredApiId: config.activeApiId
                                }
                            );
                            return [contextTimeFrame, candles] as const;
                        } catch (error) {
                            console.warn(
                                `Failed to load ${contextTimeFrame} context for ${coinId}:`,
                                error
                            );
                            return [contextTimeFrame, [] as Candle[]] as const;
                        }
                    }))
                ]);
                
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
                    const timeframeHistory: Partial<Record<TimeFrame, Candle[]>> = {
                        [timeFrame]: processedReal
                    };
                    for (const [contextTimeFrame, candles] of contextCandles) {
                        const closedCandles = getClosedContextCandles(candles, contextTimeFrame);
                        if (closedCandles.length > 0) {
                            timeframeHistory[contextTimeFrame] = processIndicators(
                                closedCandles,
                                latestConfig
                            );
                        }
                    }
                    multiTimeframeHistoryRef.current[coinId] = timeframeHistory;
                    const signalReal = analyzeMarket(processedReal, latestConfig, latestStrategy, latestWeights, {
                        ...getAnalysisOptions(coinId, timeFrame, {
                            config: latestConfig,
                            strategy: latestStrategy,
                            strategyWeights: latestWeights,
                            learningAdjustment: latestLearningAdjustment,
                            learningSampleCount: latestLearningSampleCount
                        })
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
      let active = true;
      const refreshTimeframeContext = async () => {
          const visibleCoins = activeTabs.filter(coinId =>
              coinId !== 'OVERVIEW' && !refreshingTimeframesRef.current.has(coinId)
          );
          await Promise.all(visibleCoins.map(async coinId => {
              const coin = coinsRef.current.find(item => item.id === coinId);
              if (!coin) return;
              refreshingTimeframesRef.current.add(coinId);
              try {
                  const contexts = await Promise.all(
                      [TimeFrame.M15, TimeFrame.H1, TimeFrame.H4, TimeFrame.D1]
                          .filter(contextTimeFrame => contextTimeFrame !== timeFrame)
                          .map(async contextTimeFrame => {
                              const candles = await fetchCandleHistory(
                                  coin,
                                  contextTimeFrame,
                                  Math.min(config.backtestCandles, 300),
                                  {
                                      allowSimulatedFallback: false,
                                      scannerMode: true,
                                      preferredApiId: config.activeApiId
                                  }
                              );
                              return [contextTimeFrame, candles] as const;
                          })
                  );
                  if (!active) return;
                  const latestConfig = analysisContextRef.current.config;
                  const currentHistory = multiTimeframeHistoryRef.current[coinId] ?? {};
                  for (const [contextTimeFrame, candles] of contexts) {
                      const closedCandles = getClosedContextCandles(candles, contextTimeFrame);
                      if (closedCandles.length > 0) {
                          currentHistory[contextTimeFrame] = processIndicators(closedCandles, latestConfig);
                      } else {
                          delete currentHistory[contextTimeFrame];
                      }
                  }
                  multiTimeframeHistoryRef.current[coinId] = currentHistory;
                  setMarketData(previous => {
                      const current = previous[coinId];
                      if (!current) return previous;
                      const context = analysisContextRef.current;
                      return {
                          ...previous,
                          [coinId]: {
                              ...current,
                              signal: analyzeMarket(
                                  current.candles,
                                  context.config,
                                  context.strategy,
                                  context.strategyWeights,
                                  getAnalysisOptions(coinId, timeFrame, context)
                              )
                          }
                      };
                  });
              } catch (error) {
                  console.warn(`Failed to refresh timeframe context for ${coinId}:`, error);
              } finally {
                  refreshingTimeframesRef.current.delete(coinId);
              }
          }));
      };

      const timer = window.setInterval(() => { void refreshTimeframeContext(); }, 5 * 60_000);
      return () => {
          active = false;
          window.clearInterval(timer);
      };
  }, [activeTabs, config, timeFrame]);

  useEffect(() => {
      let active = true;
      const refreshWithoutLiveTicks = async () => {
          const now = Date.now();
          await Promise.all(activeTabs.map(async coinId => {
              const coin = coinsRef.current.find(item => item.id === coinId);
              if (
                  !coin ||
                  !historyRef.current[coinId] ||
                  refreshingHistoryRef.current.has(coinId)
              ) return;

              const latestTick = latestPricesRef.current[coin.symbol];
              if (latestTick && now - latestTick.time <= 30_000) return;

              refreshingHistoryRef.current.add(coinId);
              const requestTimeFrame = timeFrameRef.current;
              const requestLimit = historyLimitRef.current;
              try {
                  const refreshedCandles = await fetchCandleHistory(
                      coin,
                      requestTimeFrame,
                      requestLimit,
                      {
                          allowSimulatedFallback: false,
                          preferredApiId: analysisContextRef.current.config.activeApiId
                      }
                  );
                  if (
                      !active ||
                      !isMountedRef.current ||
                      timeFrameRef.current !== requestTimeFrame ||
                      historyLimitRef.current !== requestLimit ||
                      refreshedCandles.length === 0
                  ) return;

                  const latestCandle = refreshedCandles.at(-1);
                  const duration = getCandleDuration(requestTimeFrame);
                  const receivedAt = Date.now();
                  if (
                      !latestCandle ||
                      !Number.isFinite(latestCandle.timestamp) ||
                      latestCandle.timestamp > receivedAt + duration ||
                      receivedAt - latestCandle.timestamp > duration * 2
                  ) {
                      console.warn(`REST candle fallback returned stale history for ${coinId}.`);
                      return;
                  }

                  const newestTick = latestPricesRef.current[coin.symbol];
                  if (newestTick && Date.now() - newestTick.time <= 30_000) return;

                  historyRef.current[coinId] = refreshedCandles;
                  const context = analysisContextRef.current;
                  const processed = processIndicators(refreshedCandles, context.config);
                  setMarketData(previous => ({
                      ...previous,
                      [coinId]: {
                          candles: processed,
                          signal: analyzeMarket(
                              processed,
                              context.config,
                              context.strategy,
                              context.strategyWeights,
                              getAnalysisOptions(coinId, requestTimeFrame, context)
                          ),
                          lastPrice: latestCandle.close,
                          updatedAt: receivedAt,
                          priceSource: 'history'
                      }
                  }));
              } catch (error) {
                  console.warn(`REST candle fallback failed for ${coinId}:`, error);
              } finally {
                  refreshingHistoryRef.current.delete(coinId);
              }
          }));
      };

      const timer = window.setInterval(() => { void refreshWithoutLiveTicks(); }, 60_000);
      return () => {
          active = false;
          window.clearInterval(timer);
      };
  }, [activeTabs, config.activeApiId]);

  useEffect(() => {
      const updates: Record<string, MarketDataState> = {};
      for (const coinId of activeTabs) {
          const candles = historyRef.current[coinId];
          if (!candles?.length) continue;
          const processed = processIndicators(candles, config);
          updates[coinId] = {
              candles: processed,
              signal: analyzeMarket(processed, config, strategy, strategyWeights, {
                  ...getAnalysisOptions(coinId, timeFrame)
              }),
              lastPrice: processed[processed.length - 1].close,
              updatedAt: Date.now(),
              priceSource: 'history'
          };
      }
      if (Object.keys(updates).length) {
          setMarketData(prev => ({ ...prev, ...updates }));
      }
  }, [activeTabs, config, strategy, strategyWeights, learningAdjustment, learningSampleCount, timeFrame]);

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
                                          ...getAnalysisOptions(coinId, requestTimeFrame, {
                                              config: latestConfig,
                                              strategy: latestStrategy,
                                              strategyWeights: latestWeights,
                                              learningAdjustment: latestLearningAdjustment,
                                              learningSampleCount: latestLearningSampleCount
                                          })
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
                  ...getAnalysisOptions(coinId, timeFrameRef.current)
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
