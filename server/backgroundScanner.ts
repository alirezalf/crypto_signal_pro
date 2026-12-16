import { Coin, StrategyConfig, StrategyType, StrategyWeights, TimeFrame } from '../types';
import { fetchCandleHistory, fetchMarketData } from '../services/api';
import {
    evaluateMarketCoin,
    isEligibleMarketScanCoin,
    MarketCandidate
} from '../services/marketScanner';
import { getStrategyConfidenceAdjustment } from '../services/internalLearning';
import { InternalLearningState, SentSignal } from '../types';

const MAX_CONCURRENT_FETCHES = 4;

export const loadBackgroundMarket = (config: StrategyConfig): Promise<Coin[]> =>
    fetchMarketData(config);

export const getBackgroundLearningAdjustment = (
    state: InternalLearningState | null,
    strategy: StrategyType,
    timeFrame: TimeFrame
) => getStrategyConfidenceAdjustment(
    state?.history ?? [],
    strategy,
    timeFrame,
    state?.enabled ?? true
);

export const runBackgroundScan = async (
    coins: Coin[],
    config: StrategyConfig,
    strategy: StrategyType,
    timeFrame: TimeFrame,
    strategyWeights: StrategyWeights | undefined,
    learningAdjustment: number,
    learningSampleCount: number,
    autoTrackingEnabled: boolean,
    now = Date.now()
): Promise<{
    candidates: MarketCandidate[];
    autoSignals: SentSignal[];
    total: number;
    reliableCount: number;
    unavailableCount: number;
}> => {
    const uniqueCoins = new Map<string, Coin>();
    for (const coin of coins) {
        if (!isEligibleMarketScanCoin(coin)) continue;
        const symbol = coin.symbol.replace('/', '').toUpperCase();
        if (!uniqueCoins.has(symbol)) uniqueCoins.set(symbol, coin);
    }

    const eligibleCoins = [...uniqueCoins.values()];
    const candidates = new Map<string, MarketCandidate>();
    const autoSignals = new Map<string, SentSignal>();
    let reliableCount = 0;
    let unavailableCount = coins.length - eligibleCoins.length;
    let nextIndex = 0;
    const requestedLimit = Number.isFinite(config.backtestCandles)
        ? Math.max(200, Math.min(300, Math.floor(config.backtestCandles)))
        : 300;

    const scanNextCoin = async () => {
        while (nextIndex < eligibleCoins.length) {
            const coin = eligibleCoins[nextIndex++];
            try {
                const candles = await fetchCandleHistory(coin, timeFrame, requestedLimit, {
                    allowSimulatedFallback: false,
                    scannerMode: true,
                    preferredApiId: config.activeApiId
                });
                const result = evaluateMarketCoin(
                    coin,
                    candles,
                    config,
                    strategy,
                    timeFrame,
                    strategyWeights,
                    autoTrackingEnabled,
                    now,
                    learningAdjustment,
                    learningSampleCount
                );
                if (result.hasReliableData) reliableCount++;
                else unavailableCount++;
                if (result.candidate) candidates.set(coin.id, result.candidate);
                if (result.autoSignal) autoSignals.set(coin.id, result.autoSignal);
            } catch (error) {
                unavailableCount++;
                console.warn(`Server market scan failed for ${coin.symbol}:`, error);
            }
        }
    };

    await Promise.all(
        Array.from(
            { length: Math.min(MAX_CONCURRENT_FETCHES, eligibleCoins.length) },
            () => scanNextCoin()
        )
    );

    return {
        candidates: [...candidates.values()].sort((left, right) => right.score - left.score).slice(0, 5),
        autoSignals: [...autoSignals.values()],
        total: eligibleCoins.length,
        reliableCount,
        unavailableCount
    };
};
