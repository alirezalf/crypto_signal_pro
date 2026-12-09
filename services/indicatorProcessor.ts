import { Candle, StrategyConfig } from '../types';
import {
    calculateADX,
    calculateATR,
    calculateBollinger,
    calculateChoppinessIndex,
    calculateEMA,
    calculateFibonacci,
    calculateHeikinAshi,
    calculateIchimoku,
    calculateMACD,
    calculatePivots,
    calculateRSI,
    calculateSMA,
    calculateSMC,
    calculateSuperTrend,
    calculateVWAP,
    detectPatterns
} from './indicators';

export const processIndicators = (
    rawCandles: Candle[],
    config: StrategyConfig
): Candle[] => {
    if (!Array.isArray(rawCandles) || rawCandles.length === 0) return [];
    if (!Number.isInteger(config.rsiPeriod) || config.rsiPeriod < 2 || config.rsiPeriod > 100) {
        throw new RangeError('RSI period must be an integer from 2 to 100');
    }
    if (!Number.isInteger(config.macdFast) || config.macdFast < 1 ||
        !Number.isInteger(config.macdSlow) || config.macdSlow <= config.macdFast ||
        !Number.isInteger(config.macdSignal) || config.macdSignal < 1) {
        throw new RangeError('MACD periods must be positive integers with fast less than slow');
    }

    let processed = rawCandles.map(candle => ({ ...candle }));
    processed = calculateATR(processed, 14);
    processed = calculateRSI(processed, config.rsiPeriod);
    processed = calculateMACD(processed, config.macdFast, config.macdSlow, config.macdSignal);
    processed = calculateBollinger(processed);
    processed = calculateIchimoku(processed);
    processed = calculateSuperTrend(processed);
    processed = calculateADX(processed);
    processed = calculateChoppinessIndex(processed);
    processed = calculateSMC(processed);
    processed = calculateHeikinAshi(processed);
    processed = calculatePivots(processed);
    processed = calculateFibonacci(processed);

    const ema50 = calculateEMA(processed, 50);
    const ema200 = calculateEMA(processed, 200);
    const ma20 = calculateSMA(processed, 20);
    const ma50 = calculateSMA(processed, 50);
    const ma100 = calculateSMA(processed, 100);

    processed = processed.map((candle, index) => ({
        ...candle,
        ema50: ema50[index] ?? undefined,
        ema200: ema200[index] ?? undefined,
        ma20: ma20[index] ?? undefined,
        ma50: ma50[index] ?? undefined,
        ma100: ma100[index] ?? undefined
    }));

    processed = calculateVWAP(processed);
    return detectPatterns(processed);
};
