
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzeBollinger = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    const last = candles[candles.length - 1];
    if (!last ||
        ![last.upperBand, last.middleBand, last.lowerBand, last.close].every(Number.isFinite) ||
        last.middleBand! <= 0) {
        return { score: 0, reasons: [] };
    }

    let score = 0;
    const reasons: string[] = [];
    const upperBand = last.upperBand!;
    const lowerBand = last.lowerBand!;
    const middleBand = last.middleBand!;
    const close = last.close;

    const bandwidth = (upperBand - lowerBand) / middleBand;
    const recentWidths = candles.slice(-21).map(candle => {
        if (![candle.upperBand, candle.middleBand, candle.lowerBand].every(Number.isFinite) ||
            candle.middleBand! <= 0) return undefined;
        return (candle.upperBand! - candle.lowerBand!) / candle.middleBand!;
    });
    const previousWidths = recentWidths.slice(0, -1).filter((width): width is number => width !== undefined);
    const priorCompressionWindow = previousWidths.slice(-5);
    const baselineWidths = previousWidths.slice(0, -5);
    const baselineWidth = baselineWidths.length > 0
        ? baselineWidths.reduce((sum, width) => sum + width, 0) / baselineWidths.length
        : 0;
    const previousBandwidth = previousWidths[previousWidths.length - 1] ?? bandwidth;
    const wasSqueezed = baselineWidth > 0 &&
        priorCompressionWindow.some(width => width < baselineWidth * 0.75) &&
        bandwidth > previousBandwidth * 1.1;

    // Breakout Logic with Squeeze Confirmation
    if (close > upperBand) {
        if (wasSqueezed) {
            score = 85;
            reasons.push('Bollinger Squeeze Breakout (Strong)');
        } else {
            // If strictly overbought without squeeze, it might reverse
            score = 40; 
            reasons.push('Upper Band Touch (Momentum)');
        }
    } else if (close < lowerBand) {
        if (wasSqueezed) {
            score = -85;
            reasons.push('Bollinger Squeeze Breakdown (Strong)');
        } else {
            score = -40;
            reasons.push('Lower Band Touch (Momentum)');
        }
    } else {
        // Mean Reversion Logic (Trading inside bands)
        // Only trade mean reversion if market is NOT squeezed (Ranging)
        if (!wasSqueezed && bandwidth > 0 && bandwidth < 0.05) {
             if (close <= lowerBand * 1.01) {
                 score = 30;
                 reasons.push('Lower Band Support (Range)');
             } else if (close >= upperBand * 0.99) {
                 score = -30;
                 reasons.push('Upper Band Resistance (Range)');
             }
        }
    }

    return { score, reasons };
};
