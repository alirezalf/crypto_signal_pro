import { Candle, Coin, SignalType, StrategyConfig, StrategyType, StrategyWeights, TimeFrame } from '../types';
import { analyzeMarket } from './marketAnalyzer';
import { processIndicators } from './indicatorProcessor';
import { hasReliableCandleHistory } from './marketDataQuality';
import { createStoredForecast } from './forecastEngine';
import { STRATEGY_MODULES } from './strategies';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface MarketOverviewMetrics {
    change7d?: number;
    trend?: Coin['trend'];
    technicalRating?: Coin['technicalRating'];
    realizedVolatility30d?: number;
    nextSupport?: number;
    nextResistance?: number;
    prediction1d?: number;
    prediction1w?: number;
}

const signalLabels: Record<SignalType, NonNullable<Coin['technicalRating']>> = {
    [SignalType.STRONG_BUY]: 'Strong Buy',
    [SignalType.BUY]: 'Buy',
    [SignalType.NEUTRAL]: 'Neutral',
    [SignalType.SELL]: 'Sell',
    [SignalType.STRONG_SELL]: 'Strong Sell'
};

const isValidStrategyConfig = (config: StrategyConfig): boolean =>
    Number.isInteger(config.rsiPeriod) && config.rsiPeriod >= 2 && config.rsiPeriod <= 100 &&
    Number.isInteger(config.macdFast) && config.macdFast >= 1 &&
    Number.isInteger(config.macdSlow) && config.macdSlow > config.macdFast &&
    Number.isInteger(config.macdSignal) && config.macdSignal >= 1;

const getCompletedDailyCandles = (candles: Candle[], now: number): Candle[] => {
    const ordered = [...candles].sort((left, right) => left.timestamp - right.timestamp);
    if (!hasReliableCandleHistory(ordered)) return [];
    if (ordered.some((candle, index) =>
        index > 0 && candle.timestamp - ordered[index - 1].timestamp !== DAY_MS
    )) return [];
    return ordered.filter(candle => candle.timestamp + DAY_MS <= now);
};

export const calculateClassicDailyPivotLevels = (
    previousCandle: Pick<Candle, 'high' | 'low' | 'close'>,
    currentPrice: number
): Pick<MarketOverviewMetrics, 'nextSupport' | 'nextResistance'> => {
    const { high, low, close } = previousCandle;
    if (
        ![high, low, close, currentPrice].every(Number.isFinite) ||
        high <= 0 || low <= 0 || close <= 0 || currentPrice <= 0 ||
        high < low || high < close || low > close
    ) return {};

    const pivot = (high + low + close) / 3;
    const range = high - low;
    const supports = [
        low - 2 * (high - pivot),
        pivot - range,
        2 * pivot - high,
        pivot
    ].filter(level => Number.isFinite(level) && level > 0 && level < currentPrice);
    const resistances = [
        pivot,
        2 * pivot - low,
        pivot + range,
        high + 2 * (pivot - low)
    ].filter(level => Number.isFinite(level) && level > currentPrice);

    return {
        nextSupport: supports.length ? Math.max(...supports) : undefined,
        nextResistance: resistances.length ? Math.min(...resistances) : undefined
    };
};

const calculateSevenDayChange = (candles: Candle[]): number | undefined => {
    if (candles.length < 8) return undefined;
    const referenceClose = candles[candles.length - 8].close;
    const latestClose = candles[candles.length - 1].close;
    if (referenceClose <= 0 || latestClose <= 0) return undefined;
    const change = ((latestClose / referenceClose) - 1) * 100;
    return Number.isFinite(change) ? change : undefined;
};

const calculateAnnualizedVolatility30d = (candles: Candle[]): number | undefined => {
    if (candles.length < 31) return undefined;
    const closes = candles.slice(-31).map(candle => candle.close);
    const returns = closes.slice(1).map((close, index) => Math.log(close / closes[index]));
    if (returns.some(value => !Number.isFinite(value))) return undefined;

    const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
    const sampleVariance = returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
        (returns.length - 1);
    return Math.sqrt(sampleVariance) * Math.sqrt(365) * 100;
};

export const calculateMarketOverviewMetrics = (
    rawCandles: Candle[],
    currentPrice: number,
    coinId: string,
    symbol: string,
    strategy: StrategyType,
    config: StrategyConfig,
    weights?: StrategyWeights,
    now = Date.now()
): MarketOverviewMetrics => {
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) return {};

    const candles = getCompletedDailyCandles(rawCandles, now);
    if (!candles.length) return {};

    const metrics: MarketOverviewMetrics = {
        change7d: calculateSevenDayChange(candles),
        realizedVolatility30d: calculateAnnualizedVolatility30d(candles),
        ...calculateClassicDailyPivotLevels(candles[candles.length - 1], currentPrice)
    };

    const minimumCandles = Math.max(50, STRATEGY_MODULES[strategy]?.minimumCandles ?? 50);
    if (candles.length < minimumCandles || !isValidStrategyConfig(config)) return metrics;

    const processedCandles = processIndicators(candles, config);
    const lastCandle = processedCandles[processedCandles.length - 1];
    if (lastCandle.ma20 !== undefined && lastCandle.ma50 !== undefined) {
        metrics.trend = lastCandle.close > lastCandle.ma20 && lastCandle.ma20 > lastCandle.ma50
            ? 'Uptrend'
            : lastCandle.close < lastCandle.ma20 && lastCandle.ma20 < lastCandle.ma50
                ? 'Downtrend'
                : 'Ranging';
    }

    const signal = analyzeMarket(processedCandles, config, strategy, weights, { includeBacktest: false });
    metrics.technicalRating = signalLabels[signal.type];

    const forecast = createStoredForecast(
        coinId,
        symbol,
        strategy,
        TimeFrame.D1,
        processedCandles,
        signal,
        now
    );
    metrics.prediction1d = forecast.forecastPoints[0]?.close;
    metrics.prediction1w = forecast.forecastPoints[6]?.close;
    return metrics;
};
