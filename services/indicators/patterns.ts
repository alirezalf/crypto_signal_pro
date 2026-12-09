
import { Candle } from '../../types';

export const detectPatterns = (candles: Candle[]): Candle[] => {
    const results = (candles ?? []).map(candle => ({
        ...candle,
        candlePattern: null,
        patternDirection: undefined
    }));
    if (results.length < 3) return results;

    // Iterate through candles (skipping the very first few to have history)
    for (let i = 2; i < results.length; i++) {
        const curr = results[i];
        const prev = results[i-1];
        const first = results[i-2];
        
        if (!curr || !prev || !first) continue;

        const open = curr.open;
        const close = curr.close;
        const high = curr.high;
        const low = curr.low;
        
        const bodySize = Math.abs(close - open);
        const totalRange = high - low;
        const upperWick = high - Math.max(close, open);
        const lowerWick = Math.min(close, open) - low;
        const isGreen = close > open;
        const isRed = close < open;

        // Previous candle stats
        const prevBodySize = Math.abs(prev.close - prev.open);
        const firstBodySize = Math.abs(first.close - first.open);
        const firstRange = first.high - first.low;
        const prevRange = prev.high - prev.low;
        const prevGreen = prev.close > prev.open;
        const prevRed = prev.close < prev.open;
        const firstRed = first.close < first.open;
        const firstGreen = first.close > first.open;
        const isSmallStar = prevBodySize > 0 &&
            prevBodySize <= firstBodySize * 0.5 &&
            prevRange > 0 &&
            prevBodySize <= prevRange * 0.3;

        let pattern: Candle['candlePattern'] = null;
        let direction: Candle['patternDirection'] = undefined;

        if (firstRed && firstRange > 0 && firstBodySize >= firstRange * 0.5 &&
            isSmallStar && isGreen && close > (first.open + first.close) / 2) {
            pattern = 'Morning Star';
            direction = 'Bullish';
        } else if (firstGreen && firstRange > 0 && firstBodySize >= firstRange * 0.5 &&
            isSmallStar && isRed && close < (first.open + first.close) / 2) {
            pattern = 'Evening Star';
            direction = 'Bearish';
        }

        // Doji: body is very small relative to its full range.
        else if (totalRange > 0 && bodySize <= totalRange * 0.1) {
            pattern = 'Doji';
            direction = 'Neutral';
        }

        // 2. HAMMER (Bullish Reversal)
        // Small body at top, long lower wick (>2x body), little/no upper wick
        // Must happen after a red candle (simplistic trend check)
        else if (prevRed && lowerWick > bodySize * 2 && upperWick < bodySize * 0.5) {
            pattern = 'Hammer';
            direction = 'Bullish';
        }

        // 3. SHOOTING STAR (Bearish Reversal)
        // Small body at bottom, long upper wick (>2x body), little/no lower wick
        // Must happen after a green candle
        else if (prevGreen && upperWick > bodySize * 2 && lowerWick < bodySize * 0.5) {
            pattern = 'Shooting Star';
            direction = 'Bearish';
        }

        // 4. BULLISH ENGULFING (Strong Reversal)
        // Current Green completely covers Previous Red
        else if (isGreen && prevRed && close > prev.open && open < prev.close) {
            pattern = 'Bullish Engulfing';
            direction = 'Bullish';
        }

        // 5. BEARISH ENGULFING (Strong Reversal)
        // Current Red completely covers Previous Green
        else if (isRed && prevGreen && close < prev.open && open > prev.close) {
            pattern = 'Bearish Engulfing';
            direction = 'Bearish';
        }

        results[i] = { 
            ...results[i], 
            candlePattern: pattern,
            patternDirection: direction
        };
    }
    return results;
};

// ... (Other functions like calculateHeikinAshi, calculatePivots etc. remain unchanged but exported)
export const calculateHeikinAshi = (candles: Candle[]): Candle[] => {
    const results = (candles ?? []).map(candle => ({
        ...candle,
        haOpen: undefined,
        haHigh: undefined,
        haLow: undefined,
        haClose: undefined
    }));
    if (results.length === 0) return results;

    results[0].haClose = (results[0].open + results[0].high + results[0].low + results[0].close) / 4;
    results[0].haOpen = (results[0].open + results[0].close) / 2;
    results[0].haHigh = Math.max(results[0].high, results[0].haOpen, results[0].haClose);
    results[0].haLow = Math.min(results[0].low, results[0].haOpen, results[0].haClose);

    for (let i = 1; i < results.length; i++) {
        const curr = results[i];
        const prev = results[i-1];
        
        if (!curr || !prev) continue;

        const prevHaOpen = prev.haOpen ?? prev.open;
        const prevHaClose = prev.haClose ?? prev.close;
        
        const haOpen = (prevHaOpen + prevHaClose) / 2;
        const haClose = (curr.open + curr.high + curr.low + curr.close) / 4;
        const haHigh = Math.max(curr.high, haOpen, haClose);
        const haLow = Math.min(curr.low, haOpen, haClose);
        
        results[i] = { ...results[i], haOpen, haClose, haHigh, haLow };
    }
    return results;
};

export const calculatePivots = (candles: Candle[]): Candle[] => {
    const results = (candles ?? []).map(candle => ({
        ...candle,
        pivot: undefined,
        r1: undefined,
        s1: undefined
    }));
    for (let i = 1; i < results.length; i++) {

        const prev = results[i-1];
        const p = (prev.high + prev.low + prev.close) / 3;
        results[i] = {
            ...results[i],
            pivot: p,
            r1: (2 * p) - prev.low,
            s1: (2 * p) - prev.high
        };
    }
    return results;
};

export const calculateFibonacci = (candles: Candle[]): Candle[] => {
    const results = (candles ?? []).map(candle => ({
        ...candle,
        fib0: undefined,
        fib23: undefined,
        fib38: undefined,
        fib50: undefined,
        fib61: undefined,
        fib100: undefined,
        fibDirection: undefined
    }));
    if (results.length === 0) return results;
    const lookback = 100;

    for (let i = 20; i < results.length; i++) {
        if (!results[i]) continue;
        const start = Math.max(0, i - lookback);
        const window = results.slice(start, i);
        let highest = -Infinity;
        let lowest = Infinity;
        let highIndex = -1;
        let lowIndex = -1;

        for (let j = 0; j < window.length; j++) {
            const candle = window[j];
            if (!Number.isFinite(candle.high) || !Number.isFinite(candle.low) || candle.high < candle.low) continue;
            if (candle.high >= highest) {
                highest = candle.high;
                highIndex = start + j;
            }
            if (candle.low <= lowest) {
                lowest = candle.low;
                lowIndex = start + j;
            }
        }

        const diff = highest - lowest;
        if (!(diff > 0) || highIndex < 0 || lowIndex < 0 || highIndex === lowIndex) continue;

        const isBullishSwing = highIndex > lowIndex;
        const origin = isBullishSwing ? highest : lowest;
        const destination = isBullishSwing ? lowest : highest;
        const level = (ratio: number) => origin + (destination - origin) * ratio;

        results[i] = {
            ...results[i],
            fib0: origin,
            fib23: level(0.236),
            fib38: level(0.382),
            fib50: level(0.5),
            fib61: level(0.618),
            fib100: destination,
            fibDirection: isBullishSwing ? 'Bullish' : 'Bearish'
        };
    }
    return results;
};

export const calculateSMC = (candles: Candle[]): Candle[] => {
    const results = (candles ?? []).map(candle => ({ ...candle, orderBlock: undefined }));
    if (results.length < 5) return results;
    
    for(let i=2; i<results.length; i++) {
        const potentialOB = results[i-2]; 
        const confirmation1 = results[i-1];
        const confirmation2 = results[i];
        
        if (!potentialOB || !confirmation1 || !confirmation2) continue;

        if (potentialOB.close < potentialOB.open) { 
            const isImpulseUp = confirmation1.close > confirmation1.open && 
                                confirmation1.close > potentialOB.high && 
                                confirmation2.close > confirmation1.high; 
            
            if (isImpulseUp) {
                results[i-2] = { ...results[i-2], orderBlock: 'Bullish' };
            }
        }

        if (potentialOB.close > potentialOB.open) { 
            const isImpulseDown = confirmation1.close < confirmation1.open && 
                                  confirmation1.close < potentialOB.low && 
                                  confirmation2.close < confirmation1.low; 
            
            if (isImpulseDown) {
                results[i-2] = { ...results[i-2], orderBlock: 'Bearish' };
            }
        }
    }
    
    return results;
};
