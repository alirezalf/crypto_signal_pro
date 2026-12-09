
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzePriceAction = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    const last = candles[candles.length - 1];
    if (!last) return { score: 0, reasons: [] };

    let score = 0;
    const reasons: string[] = [];
    const isOversold = Number.isFinite(last.rsi) && last.rsi! < 40;
    const isOverbought = Number.isFinite(last.rsi) && last.rsi! > 60;
    const atSupport = Number.isFinite(last.s1) && last.s1! > 0 &&
        Math.abs(last.close - last.s1!) / last.s1! <= 0.01;
    const atResistance = Number.isFinite(last.r1) && last.r1! > 0 &&
        Math.abs(last.close - last.r1!) / last.r1! <= 0.01;

    // 1. Candlestick Patterns with Context
    if (last.candlePattern === 'Bullish Engulfing') {
        if (isOversold || atSupport) {
            score = 90;
            reasons.push('Bullish Engulfing at Support (High Prob)');
        } else {
            score = 50;
            reasons.push('Bullish Engulfing');
        }
    } 
    else if (last.candlePattern === 'Bearish Engulfing') {
        if (isOverbought || atResistance) {
            score = -90;
            reasons.push('Bearish Engulfing at Resistance (High Prob)');
        } else {
            score = -50;
            reasons.push('Bearish Engulfing');
        }
    } 
    else if (last.candlePattern === 'Morning Star') {
        score = isOversold || atSupport ? 90 : 50;
        reasons.push(isOversold || atSupport ? 'Morning Star at Support' : 'Morning Star');
    }
    else if (last.candlePattern === 'Evening Star') {
        score = isOverbought || atResistance ? -90 : -50;
        reasons.push(isOverbought || atResistance ? 'Evening Star at Resistance' : 'Evening Star');
    }
    else if (last.candlePattern === 'Hammer') {
        if (isOversold) {
            score = 70;
            reasons.push('Hammer at Bottom');
        } else {
            score = 20; // Weak signal in middle of nowhere
            reasons.push('Hammer (Weak Context)');
        }
    } 
    else if (last.candlePattern === 'Shooting Star') {
        score = isOverbought || atResistance ? -70 : -20;
        reasons.push(isOverbought || atResistance
            ? 'Shooting Star at Resistance'
            : 'Shooting Star (Weak Context)');
    }
    else if (last.candlePattern === 'Doji') {
        // Indecision - Waiting for breakout
        score = 0;
        reasons.push('Doji (Indecision)');
    }

    // 2. Pure Support/Resistance bounce check (Pinbar logic)
    const bodySize = Math.abs(last.close - last.open);
    const wickLow = Math.min(last.open, last.close) - last.low;
    const wickHigh = last.high - Math.max(last.open, last.close);

    // Bullish Pinbar (Long lower wick) at Support
    if (bodySize > 0 && wickLow >= bodySize * 2 && atSupport) {
        score += 30;
        reasons.push('Price Rejection at Support');
    }

    // Bearish Pinbar (Long upper wick) at Resistance
    if (bodySize > 0 && wickHigh >= bodySize * 2 && atResistance) {
        score -= 30;
        reasons.push('Price Rejection at Resistance');
    }

    return { score, reasons };
};
