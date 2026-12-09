
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzeSuperTrend = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2];
    if (!last || !prev || !Number.isFinite(last.superTrend) ||
        !['Bullish', 'Bearish'].includes(last.superTrendDirection ?? '')) {
        return { score: 0, reasons: [] };
    }

    let score = 0;
    const reasons: string[] = [];
    const adx = Number.isFinite(last.adx) ? last.adx! : 0;

    // 1. BASIC TREND DIRECTION
    if (last.superTrendDirection === 'Bullish') score = 30;
    else score = -30;

    // 2. CROSSOVER SIGNALS (Trend Change)
    if (last.superTrendDirection === 'Bullish' && prev.superTrendDirection === 'Bearish') {
        score = 85; 
        reasons.push('SuperTrend Buy Signal (Trend Reversal)');
    } 
    else if (last.superTrendDirection === 'Bearish' && prev.superTrendDirection === 'Bullish') {
        score = -85;
        reasons.push('SuperTrend Sell Signal (Trend Reversal)');
    }
    
    // 3. BOUNCE STRATEGY (High Probability)
    // Price touches the SuperTrend line and rejects it (Perfect entry within trend)
    // Calculate distance to SuperTrend line
    const distToLine = last.close > 0
        ? Math.abs(last.close - last.superTrend!) / last.close
        : Number.POSITIVE_INFINITY;
    const isCloseToLine = distToLine < 0.01; // Within 1%

    if (last.superTrendDirection === 'Bullish' && isCloseToLine) {
        // Price dipped near support line but closed green or hammer-like
        const isBouncing = last.close > last.open || (last.close - last.low) > (last.high - last.close);
        if (isBouncing) {
            score = 90; // Even stronger than a crossover sometimes
            reasons.push('SuperTrend Perfect Bounce (Trend Continuation)');
        }
    }
    else if (last.superTrendDirection === 'Bearish' && isCloseToLine) {
        const isRejecting = last.close < last.open || (last.high - last.close) > (last.close - last.low);
        if (isRejecting) {
            score = -90;
            reasons.push('SuperTrend Resistance Reject (Trend Continuation)');
        }
    }

    // 4. TREND STRENGTH FILTER
    if (adx > 25 && Math.abs(score) > 20) {
        if (score > 0) score += 10; else score -= 10;
        reasons.push(`Strong ${last.superTrendDirection} Trend Confirmed (ADX: ${adx.toFixed(0)})`);
    }

    return { score, reasons };
};
