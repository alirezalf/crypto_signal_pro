
import { Candle } from '../../types';
import { assertPeriod } from './mathUtils';

export const calculateEMA = (candles: Candle[], period: number): number[] => {
    if (!candles || candles.length === 0) return [];
    assertPeriod(period);
    const emaArray = new Array(candles.length).fill(null);
    if (candles.length < period) return emaArray;

    const k = 2 / (period + 1);
    let sma = 0;

    for (let i = 0; i < period; i++) {
        if (!Number.isFinite(candles[i]?.close)) return emaArray;
        sma += candles[i].close;
    }

    sma /= period;
    emaArray[period - 1] = sma;

    for (let i = period; i < candles.length; i++) {
        const c = candles[i];
        const prevEma = emaArray[i - 1];
        if (Number.isFinite(c?.close) && prevEma !== null) {
            emaArray[i] = (c.close * k) + (prevEma * (1 - k));
        }
    }
    return emaArray;
};

export const calculateSMA = (candles: Candle[], period: number): number[] => {
    if (!candles || candles.length === 0) return [];
    assertPeriod(period);
    const smaArray = new Array(candles.length).fill(null);
    if (candles.length < period) return smaArray;
    
    for (let i = period - 1; i < candles.length; i++) {
        let sum = 0;
        let isValidWindow = true;
        for (let j = 0; j < period; j++) {
            const index = i - j;
            const close = candles[index]?.close;
            if (!Number.isFinite(close)) {
                isValidWindow = false;
                break;
            }
            sum += close;
        }
        if (isValidWindow) smaArray[i] = sum / period;
    }
    return smaArray;
};

export const calculateVWAP = (candles: Candle[]): Candle[] => {
    if (!candles || candles.length === 0) return [];
    const results = candles.map(candle => ({ ...candle, vwap: undefined }));
    if (results.some(candle => !Number.isFinite(candle.timestamp))) {
        throw new RangeError('VWAP requires finite candle timestamps');
    }

    const intervals = results.slice(1)
        .map((candle, index) => candle.timestamp - results[index].timestamp)
        .filter(interval => interval > 0)
        .sort((left, right) => left - right);
    if (intervals.length > 0 && intervals[Math.floor(intervals.length / 2)] > 86_400_000) {
        return results;
    }

    let cumVol = 0;
    let cumVolPrice = 0;
    let sessionDay: number | undefined;

    for (let i = 0; i < results.length; i++) {
        const candle = results[i];
        const currentDay = Math.floor(candle.timestamp / 86_400_000);
        if (sessionDay !== currentDay) {
            sessionDay = currentDay;
            cumVol = 0;
            cumVolPrice = 0;
        }

        const typicalPrice = (candle.high + candle.low + candle.close) / 3;
        const volume = Number.isFinite(candle.volume) && candle.volume > 0 ? candle.volume : 0;
        cumVol += volume;
        cumVolPrice += typicalPrice * volume;
        results[i].vwap = cumVol > 0 ? cumVolPrice / cumVol : undefined;
    }
    return results;
};
