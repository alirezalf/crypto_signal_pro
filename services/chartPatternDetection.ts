import { Candle } from '../types';

export type ChartPatternName = 'Rising Wedge' | 'Falling Wedge' | 'Bull Flag' | 'Bear Flag';
export type ChartPatternDirection = 'Bullish' | 'Bearish';
export type ChartPatternStatus = 'forming' | 'confirmed';

export interface ChartPattern {
    name: ChartPatternName;
    direction: ChartPatternDirection;
    status: ChartPatternStatus;
    startTime: string;
    time: string;
    price: number;
}

interface TrendLine {
    slope: number;
    intercept: number;
}

const WEDGE_WINDOW = 24;
const FLAG_IMPULSE_LENGTH = 12;
const FLAG_LENGTH = 8;
const PATTERN_LOOKBACK = 180;
const DEDUPE_DISTANCE = 12;

const fitLine = (values: number[]): TrendLine | null => {
    if (values.length < 2) return null;
    const meanX = (values.length - 1) / 2;
    const meanY = values.reduce((sum, value) => sum + value, 0) / values.length;
    const denominator = values.reduce((sum, _, index) => sum + (index - meanX) ** 2, 0);
    if (denominator === 0) return null;
    const slope = values.reduce((sum, value, index) =>
        sum + (index - meanX) * (value - meanY), 0
    ) / denominator;
    return { slope, intercept: meanY - slope * meanX };
};

const getWedgePattern = (
    base: Candle[],
    breakout: Candle,
    startTime: string
): ChartPattern | null => {
    const upper = fitLine(base.map(candle => candle.high));
    const lower = fitLine(base.map(candle => candle.low));
    if (!upper || !lower) return null;

    const meanPrice = base.reduce((sum, candle) => sum + candle.close, 0) / base.length;
    if (!Number.isFinite(meanPrice) || meanPrice <= 0) return null;

    const endX = base.length;
    const upperAtStart = upper.intercept;
    const lowerAtStart = lower.intercept;
    const upperAtEnd = upper.intercept + upper.slope * endX;
    const lowerAtEnd = lower.intercept + lower.slope * endX;
    const startWidth = upperAtStart - lowerAtStart;
    const endWidth = upperAtEnd - lowerAtEnd;
    const slopesConverge = upper.slope < lower.slope;
    if (
        startWidth <= 0 ||
        endWidth <= meanPrice * 0.001 ||
        endWidth > startWidth * 0.75 ||
        !slopesConverge
    ) return null;

    const rising = upper.slope > meanPrice * 0.00005 && lower.slope > meanPrice * 0.00005;
    const falling = upper.slope < -meanPrice * 0.00005 && lower.slope < -meanPrice * 0.00005;
    if (!rising && !falling) return null;

    const name: ChartPatternName = rising ? 'Rising Wedge' : 'Falling Wedge';
    const direction: ChartPatternDirection = rising ? 'Bearish' : 'Bullish';
    const expectedBoundary = direction === 'Bullish' ? upperAtEnd : lowerAtEnd;
    const oppositeBoundary = direction === 'Bullish' ? lowerAtEnd : upperAtEnd;
    const breakoutBuffer = meanPrice * 0.001;
    const confirmed = direction === 'Bullish'
        ? breakout.close > expectedBoundary + breakoutBuffer
        : breakout.close < expectedBoundary - breakoutBuffer;
    const invalidated = direction === 'Bullish'
        ? breakout.close < oppositeBoundary - breakoutBuffer
        : breakout.close > oppositeBoundary + breakoutBuffer;
    if (invalidated) return null;

    return {
        name,
        direction,
        startTime,
        time: breakout.time,
        price: direction === 'Bullish' ? breakout.low : breakout.high,
        status: confirmed ? 'confirmed' : 'forming'
    };
};

const isFlagSetup = (impulse: Candle[], consolidation: Candle[], direction: ChartPatternDirection): boolean => {
    const firstImpulse = impulse[0];
    const lastImpulse = impulse.at(-1);
    const firstFlag = consolidation[0];
    const lastFlag = consolidation.at(-1);
    if (!firstImpulse || !lastImpulse || !firstFlag || !lastFlag) return false;

    const impulseMove = lastImpulse.close - firstImpulse.close;
    const impulseMagnitude = Math.abs(impulseMove);
    const impulsePercent = impulseMove / firstImpulse.close;
    const flagMove = lastFlag.close - firstFlag.close;
    const flagRange = Math.max(...consolidation.map(candle => candle.high)) -
        Math.min(...consolidation.map(candle => candle.low));
    if (impulseMagnitude <= 0 || flagRange > impulseMagnitude * 0.8) return false;

    if (direction === 'Bullish') {
        return impulsePercent >= 0.035 &&
            flagMove >= -impulseMagnitude * 0.5 &&
            flagMove <= impulseMagnitude * 0.25;
    }
    return impulsePercent <= -0.035 &&
        flagMove <= impulseMagnitude * 0.5 &&
        flagMove >= -impulseMagnitude * 0.25;
};

const hasValidOhlc = (candle: Candle): boolean =>
    !candle.dataQuality &&
    [candle.open, candle.high, candle.low, candle.close].every(value =>
        Number.isFinite(value) && value > 0
    ) &&
    candle.high >= Math.max(candle.open, candle.close) &&
    candle.low <= Math.min(candle.open, candle.close);

export const detectChartPatterns = (candles: Candle[]): ChartPattern[] => {
    const minimumLength = FLAG_IMPULSE_LENGTH + FLAG_LENGTH + 1;
    if (!Array.isArray(candles) || candles.length < minimumLength) return [];

    const closedCandles = candles.slice(0, -1);
    if (closedCandles.some(candle => !hasValidOhlc(candle) || !candle.time)) return [];

    const firstIndex = Math.max(FLAG_IMPULSE_LENGTH + FLAG_LENGTH - 1, closedCandles.length - PATTERN_LOOKBACK);
    const patterns: ChartPattern[] = [];
    const lastAccepted = new Map<ChartPatternName, number>();
    const addPattern = (pattern: ChartPattern, index: number) => {
        const previousIndex = lastAccepted.get(pattern.name);
        if (previousIndex !== undefined && index - previousIndex < DEDUPE_DISTANCE) return;
        lastAccepted.set(pattern.name, index);
        patterns.push(pattern);
    };

    for (let index = firstIndex; index < closedCandles.length; index++) {
        if (index >= WEDGE_WINDOW) {
            const base = closedCandles.slice(index - WEDGE_WINDOW, index);
            const wedge = getWedgePattern(base, closedCandles[index], base[0].time);
            if (wedge && (wedge.status === 'confirmed' || index === closedCandles.length - 1)) {
                addPattern(wedge, index);
            }
        }

        const patternLength = FLAG_IMPULSE_LENGTH + FLAG_LENGTH;
        if (index >= patternLength) {
            const setup = closedCandles.slice(index - patternLength, index);
            const impulse = setup.slice(0, FLAG_IMPULSE_LENGTH);
            const consolidation = setup.slice(FLAG_IMPULSE_LENGTH);
            const breakout = closedCandles[index];
            const highestFlagPrice = Math.max(...consolidation.map(candle => candle.high));
            const lowestFlagPrice = Math.min(...consolidation.map(candle => candle.low));
            const bullFlagSetup = isFlagSetup(impulse, consolidation, 'Bullish');
            const bearFlagSetup = isFlagSetup(impulse, consolidation, 'Bearish');

            if (bullFlagSetup && breakout.close > highestFlagPrice * 1.001) {
                addPattern({
                    name: 'Bull Flag',
                    direction: 'Bullish',
                    status: 'confirmed',
                    startTime: impulse[0].time,
                    time: breakout.time,
                    price: breakout.low
                }, index);
            } else if (bearFlagSetup && breakout.close < lowestFlagPrice * 0.999) {
                addPattern({
                    name: 'Bear Flag',
                    direction: 'Bearish',
                    status: 'confirmed',
                    startTime: impulse[0].time,
                    time: breakout.time,
                    price: breakout.high
                }, index);
            }
        }

        if (index !== closedCandles.length - 1) continue;

        const formingLength = FLAG_IMPULSE_LENGTH + FLAG_LENGTH;
        if (index + 1 >= formingLength) {
            const setup = closedCandles.slice(index + 1 - formingLength, index + 1);
            const impulse = setup.slice(0, FLAG_IMPULSE_LENGTH);
            const consolidation = setup.slice(FLAG_IMPULSE_LENGTH);
            if (isFlagSetup(impulse, consolidation, 'Bullish')) {
                addPattern({
                    name: 'Bull Flag',
                    direction: 'Bullish',
                    status: 'forming',
                    startTime: impulse[0].time,
                    time: closedCandles[index].time,
                    price: closedCandles[index].low
                }, index);
            } else if (isFlagSetup(impulse, consolidation, 'Bearish')) {
                addPattern({
                    name: 'Bear Flag',
                    direction: 'Bearish',
                    status: 'forming',
                    startTime: impulse[0].time,
                    time: closedCandles[index].time,
                    price: closedCandles[index].high
                }, index);
            }
        }
    }

    return patterns.slice(-8);
};
