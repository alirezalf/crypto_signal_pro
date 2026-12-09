
import { Candle } from '../../types';
import { assertPeriod } from './mathUtils';

export const calculateBollinger = (candles: Candle[]): Candle[] => {
  const period = 20;
  const multiplier = 2;
  const results = (candles ?? []).map(candle => ({
    ...candle,
    upperBand: undefined,
    middleBand: undefined,
    lowerBand: undefined
  }));
  for (let i = period - 1; i < results.length; i++) {
    const slice = results.slice(i - period + 1, i + 1);
    if (!slice.every(candle => Number.isFinite(candle.close))) continue;

    const mean = slice.reduce((sum, candle) => sum + candle.close, 0) / period;
    const variance = slice.reduce((sum, candle) => sum + Math.pow(candle.close - mean, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    results[i].middleBand = mean;
    results[i].upperBand = mean + stdDev * multiplier;
    results[i].lowerBand = mean - stdDev * multiplier;
  }
  return results;
};

export const calculateATR = (candles: Candle[], period: number = 14): Candle[] => {
    assertPeriod(period);
    const results = (candles ?? []).map(candle => ({ ...candle, atr: undefined }));
    if (results.length <= period) return results;

    const trueRanges = new Array(results.length).fill(undefined);
    for (let i = 1; i < results.length; i++) {
        const current = results[i];
        const previous = results[i - 1];
        if (![current.high, current.low, previous.close].every(Number.isFinite)) continue;
        trueRanges[i] = Math.max(
            current.high - current.low,
            Math.abs(current.high - previous.close),
            Math.abs(current.low - previous.close)
        );
    }

    const initialRanges = trueRanges.slice(1, period + 1);
    if (!initialRanges.every(Number.isFinite)) return results;
    let atr = initialRanges.reduce((sum, range) => sum + range, 0) / period;
    results[period].atr = atr;

    for (let i = period + 1; i < results.length; i++) {
        const trueRange = trueRanges[i];
        if (!Number.isFinite(trueRange)) continue;
        atr = ((atr * (period - 1)) + trueRange) / period;
        results[i].atr = atr;
    }
    return results;
};

export const calculateChoppinessIndex = (candles: Candle[], period: number = 14): Candle[] => {
    assertPeriod(period);
    const results = (candles ?? []).map(candle => ({ ...candle, choppiness: undefined }));
    if (results.length <= period) return results;

    const trueRanges = new Array(results.length).fill(undefined);
    for (let i = 1; i < results.length; i++) {
        const current = results[i];
        const previous = results[i - 1];
        if (![current.high, current.low, previous.close].every(Number.isFinite)) continue;
        trueRanges[i] = Math.max(
            current.high - current.low,
            Math.abs(current.high - previous.close),
            Math.abs(current.low - previous.close)
        );
    }

    for (let i = period; i < results.length; i++) {
        const slice = results.slice(i - period + 1, i + 1);
        const trSlice = trueRanges.slice(i - period + 1, i + 1);
        if (!slice.every(candle => Number.isFinite(candle.high) && Number.isFinite(candle.low)) ||
            !trSlice.every(Number.isFinite)) continue;

        const sumTr = trSlice.reduce((sum, range) => sum + range, 0);
        const maxHi = Math.max(...slice.map(candle => candle.high));
        const minLo = Math.min(...slice.map(candle => candle.low));
        const range = maxHi - minLo;
        if (range <= 0 || sumTr <= 0) continue;

        const index = 100 * Math.log10(sumTr / range) / Math.log10(period);
        results[i].choppiness = Math.max(0, Math.min(100, index));
    }
    return results;
};

export const calculateADX = (candles: Candle[], period: number = 14): Candle[] => {
    assertPeriod(period);
    const results = (candles ?? []).map(candle => ({
        ...candle,
        adx: undefined,
        diPlus: undefined,
        diMinus: undefined
    }));
    if (results.length < period * 2) return results;

    const trueRanges = new Array(results.length).fill(undefined);
    const plusDM = new Array(results.length).fill(undefined);
    const minusDM = new Array(results.length).fill(undefined);

    for (let i = 1; i < results.length; i++) {
        const current = results[i];
        const previous = results[i - 1];
        if (![current.high, current.low, previous.high, previous.low, previous.close].every(Number.isFinite)) continue;

        trueRanges[i] = Math.max(
            current.high - current.low,
            Math.abs(current.high - previous.close),
            Math.abs(current.low - previous.close)
        );
        const upMove = current.high - previous.high;
        const downMove = previous.low - current.low;
        plusDM[i] = upMove > downMove && upMove > 0 ? upMove : 0;
        minusDM[i] = downMove > upMove && downMove > 0 ? downMove : 0;
    }

    const initialRanges = trueRanges.slice(1, period + 1);
    const initialPlusDM = plusDM.slice(1, period + 1);
    const initialMinusDM = minusDM.slice(1, period + 1);
    if (![...initialRanges, ...initialPlusDM, ...initialMinusDM].every(Number.isFinite)) return results;

    let smoothedTR = initialRanges.reduce((sum, value) => sum + value, 0);
    let smoothedPlusDM = initialPlusDM.reduce((sum, value) => sum + value, 0);
    let smoothedMinusDM = initialMinusDM.reduce((sum, value) => sum + value, 0);
    const dxValues = new Array(results.length).fill(undefined);

    for (let i = period; i < results.length; i++) {
        if (i > period) {
            if (![trueRanges[i], plusDM[i], minusDM[i]].every(Number.isFinite)) continue;
            smoothedTR = smoothedTR - smoothedTR / period + trueRanges[i];
            smoothedPlusDM = smoothedPlusDM - smoothedPlusDM / period + plusDM[i];
            smoothedMinusDM = smoothedMinusDM - smoothedMinusDM / period + minusDM[i];
        }

        const diPlus = smoothedTR > 0 ? (smoothedPlusDM / smoothedTR) * 100 : 0;
        const diMinus = smoothedTR > 0 ? (smoothedMinusDM / smoothedTR) * 100 : 0;
        const sumDI = diPlus + diMinus;
        dxValues[i] = sumDI > 0 ? (Math.abs(diPlus - diMinus) / sumDI) * 100 : 0;
        results[i].diPlus = diPlus;
        results[i].diMinus = diMinus;
    }

    const firstAdxIndex = period * 2 - 1;
    const initialDX = dxValues.slice(period, firstAdxIndex + 1);
    if (!initialDX.every(Number.isFinite)) return results;
    let adx = initialDX.reduce((sum, value) => sum + value, 0) / period;
    results[firstAdxIndex].adx = adx;

    for (let i = firstAdxIndex + 1; i < results.length; i++) {
        if (!Number.isFinite(dxValues[i])) continue;
        adx = ((adx * (period - 1)) + dxValues[i]) / period;
        results[i].adx = adx;
    }
    return results;
};
