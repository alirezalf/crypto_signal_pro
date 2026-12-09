
import { Candle } from '../../types';
import { calculateATR } from './volatility';
import { assertPeriod } from './mathUtils';

export const calculateSuperTrend = (candles: Candle[], period: number = 10, multiplier: number = 3): Candle[] => {
    assertPeriod(period);
    if (!Number.isFinite(multiplier) || multiplier <= 0) {
        throw new RangeError('SuperTrend multiplier must be a positive number');
    }

    const atrCandles = calculateATR(candles ?? [], period);
    const results = (candles ?? []).map((candle, index) => ({
        ...candle,
        atr: Number.isFinite(candle.atr) ? candle.atr : atrCandles[index]?.atr,
        superTrend: undefined,
        superTrendDirection: undefined
    }));
    let finalUpperband: number | undefined;
    let finalLowerband: number | undefined;
    let direction: 'Bullish' | 'Bearish' = 'Bullish';

    for (let i = period; i < results.length; i++) {
        const candle = results[i];
        const previous = results[i - 1];
        const atr = atrCandles[i]?.atr;
        if (!Number.isFinite(atr) ||
            ![candle.high, candle.low, candle.close, previous.close].every(Number.isFinite)) continue;

        const mid = (candle.high + candle.low) / 2;
        const basicUpperband = mid + multiplier * atr!;
        const basicLowerband = mid - multiplier * atr!;

        if (finalUpperband === undefined || finalLowerband === undefined) {
            finalUpperband = basicUpperband;
            finalLowerband = basicLowerband;
        } else {
            finalUpperband = basicUpperband < finalUpperband || previous.close > finalUpperband
                ? basicUpperband
                : finalUpperband;
            finalLowerband = basicLowerband > finalLowerband || previous.close < finalLowerband
                ? basicLowerband
                : finalLowerband;

            if (direction === 'Bullish' && candle.close < finalLowerband) direction = 'Bearish';
            else if (direction === 'Bearish' && candle.close > finalUpperband) direction = 'Bullish';
        }

        results[i].superTrendDirection = direction;
        results[i].superTrend = direction === 'Bullish' ? finalLowerband : finalUpperband;
    }
    return results;
};

export const calculateIchimoku = (candles: Candle[]): Candle[] => {
    const results = (candles ?? []).map(candle => ({
        ...candle,
        tenkan: undefined,
        kijun: undefined,
        senkouA: undefined,
        senkouB: undefined,
        kumoA: undefined,
        kumoB: undefined
    }));

    const midRange = (endIndex: number, period: number): number | undefined => {
        const start = endIndex - period + 1;
        if (start < 0) return undefined;
        const window = results.slice(start, endIndex + 1);
        if (!window.every(candle => Number.isFinite(candle.high) && Number.isFinite(candle.low))) {
            return undefined;
        }
        return (Math.max(...window.map(candle => candle.high)) +
            Math.min(...window.map(candle => candle.low))) / 2;
    };

    for (let i = 0; i < results.length; i++) {
        const tenkan = midRange(i, 9);
        const kijun = midRange(i, 26);
        const senkouB = midRange(i, 52);
        if (tenkan !== undefined) results[i].tenkan = tenkan;
        if (kijun !== undefined) results[i].kijun = kijun;
        if (tenkan !== undefined && kijun !== undefined) {
            results[i].senkouA = (tenkan + kijun) / 2;
        }
        if (senkouB !== undefined) results[i].senkouB = senkouB;

        const cloudSource = results[i - 26];
        if (cloudSource && Number.isFinite(cloudSource.senkouA)) {
            results[i].kumoA = cloudSource.senkouA;
        }
        if (cloudSource && Number.isFinite(cloudSource.senkouB)) {
            results[i].kumoB = cloudSource.senkouB;
        }
    }
    return results;
};
