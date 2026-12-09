import { Candle, SignalResult, SignalType, StrategyType, TimeFrame } from '../types';
import { getCandleDuration } from './mockData';
import { hasReliableCandleHistory } from './marketDataQuality';
import {
    ForecastObservation,
    ForecastPoint,
    StoredForecast,
    StoredForecastRecord
} from '../types/predictions';

export const FORECAST_MODEL_VERSION = 4;
export const FORECAST_HORIZON = 12;
const HISTORY_WINDOW = 120;
const MINIMUM_HISTORY = 30;

export const getForecastId = (
    coinId: string,
    strategy: StrategyType,
    timeFrame: TimeFrame
): string => `${coinId}::${strategy}::${timeFrame}`;

export const getNextCandleTimestamp = (timeFrame: TimeFrame, timestamp: number): number => {
    if (timeFrame === TimeFrame.MN1) {
        const date = new Date(timestamp);
        return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
    }
    return timestamp + getCandleDuration(timeFrame);
};

export type ForecastPointStatus = 'confirmed' | 'unconfirmed' | 'forming' | 'upcoming' | 'missing';

export const getForecastPointStatus = (
    point: ForecastPoint,
    observation: ForecastObservation | undefined,
    timeFrame: TimeFrame,
    now: number
): ForecastPointStatus => {
    if (observation) {
        return observation.actualClose >= point.uncertaintyLower &&
            observation.actualClose <= point.uncertaintyUpper
            ? 'confirmed'
            : 'unconfirmed';
    }
    if (now < point.timestamp) return 'upcoming';
    return now < getNextCandleTimestamp(timeFrame, point.timestamp) ? 'forming' : 'missing';
};

export const normalizeStoredForecast = (forecast: StoredForecastRecord): StoredForecast => {
    const { forecastCandles, forecastPoints, signalSnapshot, modelVersion, ...stored } = forecast;
    if (forecastPoints) {
        if (forecastPoints.length === 0) throw new Error('سناریوی ذخیره‌شده هیچ نقطه‌ای ندارد.');
        return {
            ...stored,
            modelVersion: modelVersion ?? 1,
            signalSnapshot: signalSnapshot ?? null,
            forecastPoints: forecastPoints.map(point => {
                if (![point.timestamp, point.close, point.uncertaintyUpper, point.uncertaintyLower].every(Number.isFinite)) {
                    throw new Error('دادهٔ پیش‌بینی ذخیره‌شده ناقص است.');
                }
                return { ...point };
            })
        };
    }
    if (!forecastCandles || forecastCandles.length === 0) {
        throw new Error('ساختار سناریوی ذخیره‌شده معتبر نیست.');
    }

    return {
        ...stored,
        modelVersion: modelVersion ?? 1,
        signalSnapshot: signalSnapshot ?? null,
        forecastPoints: forecastCandles.map(point => {
            const uncertaintyUpper = point.uncertaintyUpper ?? point.confidenceUpper;
            const uncertaintyLower = point.uncertaintyLower ?? point.confidenceLower;
            if (
                uncertaintyUpper === undefined ||
                uncertaintyLower === undefined ||
                ![point.timestamp, point.close, uncertaintyUpper, uncertaintyLower].every(Number.isFinite)
            ) {
                throw new Error('دادهٔ پیش‌بینی ذخیره‌شده ناقص است.');
            }
            return {
                time: point.time,
                timestamp: point.timestamp,
                close: point.close,
                uncertaintyUpper,
                uncertaintyLower
            };
        })
    };
};

const formatTime = (timestamp: number): string =>
    new Date(timestamp).toLocaleString([], {
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });

export const createStoredForecast = (
    coinId: string,
    symbol: string,
    strategy: StrategyType,
    timeFrame: TimeFrame,
    sourceCandles: Candle[],
    signal: Pick<SignalResult, 'type' | 'technicalScore' | 'strategyScore'>,
    createdAt = Date.now()
): StoredForecast => {
    if (sourceCandles.length < MINIMUM_HISTORY) {
        throw new Error(`برای پیش‌بینی دست‌کم ${MINIMUM_HISTORY} کندل معتبر لازم است.`);
    }
    if (!hasReliableCandleHistory(sourceCandles)) {
        throw new Error('به‌دلیل نامعتبر یا شبیه‌سازی‌شده بودن تاریخچه، پیش‌بینی ساخته نشد.');
    }

    const baseCandles = sourceCandles.slice(-HISTORY_WINDOW).map(candle => ({ ...candle }));
    const lastCandle = baseCandles[baseCandles.length - 1];
    const returns = baseCandles.slice(1).map((candle, index) =>
        Math.log(candle.close / baseCandles[index].close)
    ).filter(Number.isFinite);
    const recentReturns = returns.slice(-24);
    const meanReturn = recentReturns.reduce((sum, value) => sum + value, 0) /
        Math.max(1, recentReturns.length);
    const variance = recentReturns.reduce((sum, value) => sum + (value - meanReturn) ** 2, 0) /
        Math.max(1, recentReturns.length);
    const volatility = Math.sqrt(variance);

    const directionalScore = typeof signal.strategyScore === 'number' && Number.isFinite(signal.strategyScore)
        ? Math.max(-100, Math.min(100, signal.strategyScore))
        : signal.type === SignalType.BUY || signal.type === SignalType.STRONG_BUY
            ? Math.abs(signal.technicalScore)
            : signal.type === SignalType.SELL || signal.type === SignalType.STRONG_SELL
                ? -Math.abs(signal.technicalScore)
                : 0;
    const drift = directionalScore / 100 * volatility;

    const forecastPoints: ForecastPoint[] = [];
    let previousClose = lastCandle.close;
    let timestamp = getNextCandleTimestamp(timeFrame, lastCandle.timestamp);
    for (let index = 0; index < FORECAST_HORIZON; index++) {
        const step = index + 1;
        const dampedDrift = drift * Math.pow(0.92, index);
        const close = previousClose * Math.exp(dampedDrift);
        const uncertainty = volatility * Math.sqrt(step) * 1.28;
        const uncertaintyUpper = close * Math.exp(uncertainty);
        const uncertaintyLower = Math.max(Number.EPSILON, close * Math.exp(-uncertainty));

        forecastPoints.push({
            time: formatTime(timestamp),
            timestamp,
            close,
            uncertaintyUpper,
            uncertaintyLower
        });
        previousClose = close;
        timestamp = getNextCandleTimestamp(timeFrame, timestamp);
    }

    return {
        id: getForecastId(coinId, strategy, timeFrame),
        coinId,
        symbol,
        strategy,
        timeFrame,
        modelVersion: FORECAST_MODEL_VERSION,
        createdAt,
        sourceTimestamp: lastCandle.timestamp,
        signalSnapshot: {
            type: signal.type,
            technicalScore: signal.technicalScore,
            strategyScore: directionalScore
        },
        baseCandles,
        forecastPoints,
        observations: []
    };
};
