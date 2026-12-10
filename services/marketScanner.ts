import { Candle, Coin, SentSignal, SignalType, StrategyConfig, StrategyType, StrategyWeights, TimeFrame } from '../types';
import { getCandleDuration } from './mockData';
import { analyzeMarket } from './marketAnalyzer';
import { processIndicators } from './indicatorProcessor';
import { hasReliableCandleHistory } from './marketDataQuality';
import { isValidTradeSetup } from './tradeMath';

export interface MarketCandidate {
    coinId: string;
    symbol: string;
    score: number;
    reason: string;
    timestamp: number;
    type: 'Buy' | 'Sell';
}

export interface MarketScanCoin extends Pick<Coin, 'id' | 'symbol' | 'currentPrice'> {
    priceSource?: Coin['priceSource'];
    priceUpdatedAt?: number;
}

export interface MarketScanEvaluation {
    hasReliableData: boolean;
    candidate: MarketCandidate | null;
    autoSignal: SentSignal | null;
}

export interface MarketScanRequest {
    type: 'scan';
    coins: MarketScanCoin[];
    config: StrategyConfig;
    strategy: StrategyType;
    timeFrame: TimeFrame;
    strategyWeights?: StrategyWeights;
    learningAdjustment?: number;
    learningSampleCount?: number;
    autoTrackingEnabled: boolean;
}

export type MarketScanWorkerMessage =
    | {
        type: 'progress';
        currentSymbol: string | null;
        processed: number;
        total: number;
        reliableCount: number;
        candidates: MarketCandidate[];
    }
    | {
        type: 'complete';
        currentSymbol: null;
        processed: number;
        total: number;
        reliableCount: number;
        candidates: MarketCandidate[];
        autoSignals: SentSignal[];
        unavailableCount: number;
    }
    | {
        type: 'error';
        message: string;
    };

const CANDLE_FRESHNESS_PERIODS = 2;

export const isEligibleMarketScanCoin = (coin: MarketScanCoin): boolean => Boolean(
    coin.id.trim() &&
    coin.symbol.trim() &&
    coin.priceSource === 'live' &&
    Number.isFinite(coin.currentPrice) &&
    coin.currentPrice > 0
);

export const hasCompatibleCandleTimeFrame = (
    candles: Candle[],
    timeFrame: TimeFrame
): boolean => {
    if (candles.length < 2) return false;

    const expectedInterval = getCandleDuration(timeFrame);
    const recent = candles.slice(-31);
    const intervals = recent.slice(1)
        .map((candle, index) => candle.timestamp - recent[index].timestamp)
        .filter(interval => interval > 0);
    if (intervals.length === 0) return false;

    intervals.sort((left, right) => left - right);
    const medianInterval = intervals[Math.floor(intervals.length / 2)];
    const tolerance = timeFrame === TimeFrame.MN1 ? 0.2 : 0.1;
    return Math.abs(medianInterval - expectedInterval) <= expectedInterval * tolerance;
};

const hasFreshCandleHistory = (
    candles: Candle[],
    timeFrame: TimeFrame,
    now: number
): boolean => {
    const latestTimestamp = candles[candles.length - 1]?.timestamp;
    if (!Number.isFinite(latestTimestamp)) return false;

    const freshnessWindow = getCandleDuration(timeFrame) * CANDLE_FRESHNESS_PERIODS;
    return now - latestTimestamp <= freshnessWindow &&
        latestTimestamp <= now + getCandleDuration(timeFrame);
};

export const evaluateMarketCoin = (
    coin: Pick<MarketScanCoin, 'id' | 'symbol'>,
    candles: Candle[],
    config: StrategyConfig,
    strategy: StrategyType,
    timeFrame: TimeFrame,
    strategyWeights?: StrategyWeights,
    autoTrackingEnabled = false,
    now = Date.now(),
    learningAdjustment = 1,
    learningSampleCount = 0
): MarketScanEvaluation => {
    if (
        !hasReliableCandleHistory(candles) ||
        !hasCompatibleCandleTimeFrame(candles, timeFrame) ||
        !hasFreshCandleHistory(candles, timeFrame, now)
    ) {
        return { hasReliableData: false, candidate: null, autoSignal: null };
    }

    const processedCandles = processIndicators(candles, config);
    const signal = analyzeMarket(processedCandles, config, strategy, strategyWeights, {
        includeBacktest: false,
        confidenceAdjustment: learningAdjustment,
        learningSampleCount
    });
    const candidate = signal.type !== SignalType.NEUTRAL && isValidTradeSetup(signal)
        ? {
            coinId: coin.id,
            symbol: coin.symbol,
            score: signal.technicalScore,
            reason: signal.reason.find(item =>
                !/^(warning|caution|danger|critical):/i.test(item)
            ) ?? signal.reason[0] ?? 'Active strategy signal',
            timestamp: processedCandles[processedCandles.length - 1].timestamp,
            type: signal.type.includes('BUY') ? 'Buy' as const : 'Sell' as const
        }
        : null;

    let autoSignal: SentSignal | null = null;
    if (autoTrackingEnabled) {
        const closedCandles = processedCandles.slice(0, -1);
        const closedCandle = closedCandles[closedCandles.length - 1];
        if (closedCandle && closedCandles.length >= 50) {
            const closedSignal = analyzeMarket(closedCandles, config, strategy, strategyWeights, {
                includeBacktest: false,
                confidenceAdjustment: learningAdjustment,
                learningSampleCount
            });
            if (isValidTradeSetup(closedSignal)) {
                autoSignal = {
                    id: `auto-${coin.id}-${closedCandle.timestamp}`,
                    coinId: coin.id,
                    symbol: coin.symbol,
                    type: closedSignal.type.includes('BUY') ? 'LONG' : 'SHORT',
                    entryPrice: closedSignal.entryPrice,
                    stopLoss: closedSignal.stopLoss,
                    takeProfit1: closedSignal.takeProfit1,
                    takeProfit2: closedSignal.takeProfit2,
                    takeProfit3: closedSignal.takeProfit3,
                    timestamp: closedCandle.timestamp,
                    status: 'ACTIVE',
                    maxPriceReached: closedSignal.entryPrice,
                    minPriceReached: closedSignal.entryPrice,
                    strategy,
                    timeFrame
                };
            }
        }
    }

    return { hasReliableData: true, candidate, autoSignal };
};
