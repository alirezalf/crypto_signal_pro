
import { Candle } from '../../types';

// Exponential Smoothing helper
export const smoothing = (prev: number, curr: number, period: number) => {
    const res = (prev * (period - 1) + curr) / period;
    return isNaN(res) ? curr : res;
};

export const assertPeriod = (period: number, name = 'period'): void => {
    if (!Number.isInteger(period) || period < 1) {
        throw new RangeError(`${name} must be a positive integer`);
    }
};

// Safe access helper
export const safeClose = (c: Candle | undefined): number => c?.close ?? 0;

// Safe Division to prevent Infinity/NaN
export const safeDiv = (numerator: number, denominator: number): number => {
    if (denominator === 0) return 0;
    const res = numerator / denominator;
    return Number.isFinite(res) ? res : 0;
};

// Standard Deviation Helper
export const calculateStdDev = (values: number[]): number => {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
};

// Calculates Pearson correlation between Close and ComparisonClose (e.g. BTC)
export const calculateCorrelation = (candles: Candle[], period: number = 30): number => {
    if (!candles || candles.length < period) return 0;
    
    const slice = candles.slice(-period);
    const validSlice = slice.filter(c => Number.isFinite(c.comparisonClose));
    
    if (validSlice.length < period * 0.8) return 0; // Not enough comparison data

    const x = validSlice.map(c => c.close);
    const y = validSlice.map(c => c.comparisonClose!);
    const n = validSlice.length;

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((a, b, i) => a + b * y[i], 0);
    const sumX2 = x.reduce((a, b) => a + b * b, 0);
    const sumY2 = y.reduce((a, b) => a + b * b, 0);

    const numerator = (n * sumXY) - (sumX * sumY);
    const denominator = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));

    if (denominator === 0) return 0;
    return Math.max(-1, Math.min(1, numerator / denominator));
};
