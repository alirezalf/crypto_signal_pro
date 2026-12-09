
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzeRSI = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    const len = candles.length;
    if (len < 15) return { score: 0, reasons: [] };

    const last = candles[len - 1];
    const prev = candles[len - 2];
    if (!Number.isFinite(last?.rsi)) return { score: 0, reasons: [] };
    const rsi = last.rsi!;
    
    let score = 0;
    const reasons: string[] = [];

    // 1. Basic Overbought/Oversold
    if (rsi < config.rsiOversold) { 
        score = 60; 
        reasons.push(`RSI Oversold (${rsi.toFixed(1)})`); 
    } else if (rsi > config.rsiOverbought) { 
        score = -60; 
        reasons.push(`RSI Overbought (${rsi.toFixed(1)})`); 
    }

    // Compare the two latest confirmed price pivots rather than arbitrary candles.
    let divergenceFound = false;
    const pivotEnd = len - 2;
    const pivotStart = Math.max(1, len - 20);
    const pivotLows: number[] = [];
    const pivotHighs: number[] = [];
    for (let i = pivotEnd - 1; i >= pivotStart; i--) {
        const candle = candles[i];
        const previous = candles[i - 1];
        const next = candles[i + 1];
        if (!Number.isFinite(candle.rsi) || !previous || !next) continue;
        if (candle.low <= previous.low && candle.low < next.low) pivotLows.push(i);
        if (candle.high >= previous.high && candle.high > next.high) pivotHighs.push(i);
    }

    if (pivotLows.length >= 2) {
        const [latestIndex, previousIndex] = pivotLows;
        const latest = candles[latestIndex];
        const previousPivot = candles[previousIndex];
        if (latest.low < previousPivot.low && latest.rsi! > previousPivot.rsi! &&
            latest.rsi! < 45 && previousPivot.rsi! < 45) {
            score += 40;
            reasons.push('Bullish RSI Divergence');
            divergenceFound = true;
        }
    }
    if (!divergenceFound && pivotHighs.length >= 2) {
        const [latestIndex, previousIndex] = pivotHighs;
        const latest = candles[latestIndex];
        const previousPivot = candles[previousIndex];
        if (latest.high > previousPivot.high && latest.rsi! < previousPivot.rsi! &&
            latest.rsi! > 55 && previousPivot.rsi! > 55) {
            score -= 40;
            reasons.push('Bearish RSI Divergence');
            divergenceFound = true;
        }
    }

    // 3. RSI Trend Confirmation (50 Cross)
    if (!divergenceFound) {
        if (Number.isFinite(prev?.rsi) && rsi > 50 && prev.rsi! <= 50) {
            score += 15;
            reasons.push('RSI Bullish Cross 50');
        } else if (Number.isFinite(prev?.rsi) && rsi < 50 && prev.rsi! >= 50) {
            score -= 15;
            reasons.push('RSI Bearish Cross 50');
        }
    }

    return { score: Math.max(-100, Math.min(100, score)), reasons };
};
