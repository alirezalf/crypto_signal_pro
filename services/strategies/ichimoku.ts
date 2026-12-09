
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzeIchimoku = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    const len = candles.length;
    const last = candles[len - 1];
    const prev = candles[len - 2];
    if (!last || !prev) return { score: 0, reasons: [] };

    let score = 0;
    const reasons: string[] = [];

    const { tenkan, kijun, kumoA, kumoB, close } = last;

    if ([tenkan, kijun, kumoA, kumoB, close].every(Number.isFinite)) {
        // 1. TK Cross (Tenkan/Kijun)
        if (tenkan! > kijun! && Number.isFinite(prev.tenkan) &&
            Number.isFinite(prev.kijun) && prev.tenkan! <= prev.kijun!) {
            score += 40;
            reasons.push('Tenkan-Kijun Bullish Cross');
        } else if (tenkan! < kijun! && Number.isFinite(prev.tenkan) &&
            Number.isFinite(prev.kijun) && prev.tenkan! >= prev.kijun!) {
            score -= 40;
            reasons.push('Tenkan-Kijun Bearish Cross');
        }

        // 2. Kumo Breakout (Cloud)
        const kumoTop = Math.max(kumoA!, kumoB!);
        const kumoBottom = Math.min(kumoA!, kumoB!);

        if (close > kumoTop) {
            score += 30;
            reasons.push('Price Above Cloud (Bullish)');
        } else if (close < kumoBottom) {
            score -= 30;
            reasons.push('Price Below Cloud (Bearish)');
        } else {
            // Inside Cloud = No Trade Zone
            score = score * 0.2; // Reduce confidence of any other signal
            reasons.push('Price Inside Cloud (Neutral/Choppy)');
        }

        // 3. CHIKOU SPAN (Lagging Span) - Crucial for Ichimoku
        // Chikou is current close shifted back 26 periods.
        // We simulate this by comparing current close to the candle 26 periods ago.
        if (len >= 27) {
            const pastCandle = candles[len - 27];
            if (pastCandle) {
                if (close > pastCandle.high) {
                    score += 15;
                    reasons.push('Chikou Span Bullish (Above Past Price)');
                } else if (close < pastCandle.low) {
                    score -= 15;
                    reasons.push('Chikou Span Bearish (Below Past Price)');
                }
            }
        }
    } else {
        reasons.push('Ichimoku Data Calculating...');
    }

    // Normalize
    score = Math.max(-100, Math.min(100, score));

    return { score, reasons };
};
