
import { Candle } from '../../types';
import { assertPeriod, safeDiv } from './mathUtils';

export const calculateRSI = (candles: Candle[], period: number = 14): Candle[] => {
  assertPeriod(period);
  const results = (candles ?? []).map(candle => ({ ...candle, rsi: undefined }));
  if (results.length <= period) return results;

  let gains = 0, losses = 0;

  for (let i = 1; i <= period; i++) {
    if (!Number.isFinite(results[i].close) || !Number.isFinite(results[i - 1].close)) return results;
    const diff = results[i].close - results[i - 1].close;
    if (diff >= 0) gains += diff; else losses += Math.abs(diff);
  }

  let avgGain = safeDiv(gains, period);
  let avgLoss = safeDiv(losses, period);

  const getRSI = () => {
    if (avgGain === 0 && avgLoss === 0) return 50;
    if (avgLoss === 0) return 100;
    const rs = safeDiv(avgGain, avgLoss);
    return 100 - (100 / (1 + rs));
  };
  results[period].rsi = getRSI();

  for (let i = period + 1; i < results.length; i++) {
    if (!Number.isFinite(results[i].close) || !Number.isFinite(results[i - 1].close)) continue;

    const diff = results[i].close - results[i - 1].close;
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;

    avgGain = ((avgGain * (period - 1)) + gain) / period;
    avgLoss = ((avgLoss * (period - 1)) + loss) / period;
    results[i].rsi = getRSI();
  }
  return results;
};

export const calculateMACD = (candles: Candle[], fast: number = 12, slow: number = 26, signal: number = 9): Candle[] => {
  assertPeriod(fast, 'fast period');
  assertPeriod(slow, 'slow period');
  assertPeriod(signal, 'signal period');
  if (fast >= slow) throw new RangeError('MACD fast period must be less than slow period');

  const results = (candles ?? []).map(candle => ({
    ...candle,
    macd: undefined,
    signal: undefined,
    histogram: undefined
  }));
  const emaFast: Array<number | undefined> = new Array(results.length);
  const emaSlow: Array<number | undefined> = new Array(results.length);
  const macdValues: Array<number | undefined> = new Array(results.length);
  const fastAlpha = 2 / (fast + 1);
  const slowAlpha = 2 / (slow + 1);

  if (results.length < slow) return results;
  for (let i = 0; i < slow; i++) {
    if (!Number.isFinite(results[i].close)) return results;
  }

  emaFast[fast - 1] = results.slice(0, fast).reduce((sum, candle) => sum + candle.close, 0) / fast;
  for (let i = fast; i < results.length; i++) {
    const close = results[i].close;
    const previous = emaFast[i - 1];
    if (Number.isFinite(close) && previous !== undefined) {
      emaFast[i] = close * fastAlpha + previous * (1 - fastAlpha);
    }
  }

  emaSlow[slow - 1] = results.slice(0, slow).reduce((sum, candle) => sum + candle.close, 0) / slow;
  for (let i = slow; i < results.length; i++) {
    const close = results[i].close;
    const previous = emaSlow[i - 1];
    if (Number.isFinite(close) && previous !== undefined) {
      emaSlow[i] = close * slowAlpha + previous * (1 - slowAlpha);
    }
  }

  for (let i = slow - 1; i < results.length; i++) {
    if (emaFast[i] === undefined || emaSlow[i] === undefined) continue;
    macdValues[i] = emaFast[i]! - emaSlow[i]!;
    results[i].macd = macdValues[i];
  }

  const firstMacdIndex = slow - 1;
  const firstSignalIndex = firstMacdIndex + signal - 1;
  if (firstSignalIndex >= results.length) return results;

  let signalEma = 0;
  for (let i = firstMacdIndex; i <= firstSignalIndex; i++) {
    const value = macdValues[i];
    if (value === undefined) return results;
    signalEma += value;
  }
  signalEma /= signal;
  results[firstSignalIndex].signal = signalEma;
  results[firstSignalIndex].histogram = results[firstSignalIndex].macd! - signalEma;

  const signalAlpha = 2 / (signal + 1);
  for (let i = firstSignalIndex + 1; i < results.length; i++) {
    const value = macdValues[i];
    if (value === undefined) continue;
    signalEma = value * signalAlpha + signalEma * (1 - signalAlpha);
    results[i].signal = signalEma;
    results[i].histogram = value - signalEma;
  }
  return results;
};
