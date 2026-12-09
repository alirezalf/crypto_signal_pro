
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzeMACD = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2];
    const prev2 = candles[candles.length - 3];

    if (!last || !prev || !prev2 ||
        ![last.macd, last.signal, last.histogram, prev.macd, prev.signal,
            prev.histogram, prev2.histogram].every(Number.isFinite)) {
        return { score: 0, reasons: [] };
    }

    let score = 0;
    const reasons: string[] = [];
    
    const macd = last.macd!;
    const signal = last.signal!;
    const hist = last.histogram!;
    const prevHist = prev.histogram!;
    const prev2Hist = prev2.histogram!;

    // 1. CLASSIC CROSSOVER (Weighted heavily if below/above zero line optimally)
    if (macd > signal && prev.macd! <= prev.signal!) {
        // Bullish Cross
        if (macd < 0) {
            score = 85; // Crossover below zero is stronger
            reasons.push('MACD Bullish Cross (Oversold Zone)');
        } else {
            score = 60;
            reasons.push('MACD Bullish Cross');
        }
    }
    else if (macd < signal && prev.macd! >= prev.signal!) {
        // Bearish Cross
        if (macd > 0) {
            score = -85; // Crossover above zero is stronger
            reasons.push('MACD Bearish Cross (Overbought Zone)');
        } else {
            score = -60;
            reasons.push('MACD Bearish Cross');
        }
    }

    // 2. ZERO LINE REJECTION / CROSS (Trend Continuation)
    // If MACD crosses Zero line upwards
    if (macd > 0 && prev.macd! <= 0) {
        score += 30;
        reasons.push('MACD Zero Line Bullish Breakout');
    }
    else if (macd < 0 && prev.macd! >= 0) {
        score -= 30;
        reasons.push('MACD Zero Line Bearish Breakdown');
    }

    // 3. MOMENTUM ACCELERATION (Histogram Slope)
    // Bullish Expansion: Hist is positive and growing larger
    if (hist > 0 && hist > prevHist && prevHist > prev2Hist) {
        if (score === 0) score = 20; // Weak signal if no cross
        else score += 10; // Boost existing signal
        reasons.push('Momentum Accelerating Up');
    }
    // Bearish Expansion: Hist is negative and growing larger (more negative)
    else if (hist < 0 && hist < prevHist && prevHist < prev2Hist) {
        if (score === 0) score = -20;
        else score -= 10;
        reasons.push('Momentum Accelerating Down');
    }
    // Loss of Momentum (Divergence within Histogram)
    else if (hist > 0 && hist < prevHist && prevHist < prev2Hist) {
        // Hump formed, momentum dying
        score -= 15;
        reasons.push('Bullish Momentum Fading');
    }

    return { score, reasons };
};
