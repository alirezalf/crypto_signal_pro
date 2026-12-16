import React from 'react';
import type { ChartPatternName } from '../../services/chartPatternDetection';

interface Ohlc {
    open: number;
    high: number;
    low: number;
    close: number;
}

interface Boundary {
    startIndex: number;
    endIndex: number;
    startPrice: number;
    endPrice: number;
}

interface Example {
    candles: Ohlc[];
    boundaries: Boundary[];
}

const createWedge = (rising: boolean): Example => {
    const length = 14;
    const upperStart = rising ? 9 : 10;
    const upperEnd = rising ? 11 : 5;
    const lowerStart = rising ? 2 : 3;
    const lowerEnd = rising ? 8.5 : 2;
    const candles = Array.from({ length }, (_, index) => {
        const progress = index / (length - 1);
        const upper = upperStart + (upperEnd - upperStart) * progress;
        const lower = lowerStart + (lowerEnd - lowerStart) * progress;
        const range = upper - lower;
        const center = lower + range * (index % 2 === 0 ? 0.32 : 0.68);
        const body = Math.min(0.35, range * 0.12);
        const bullish = index % 2 === 0;
        const open = center + (bullish ? -body / 2 : body / 2);
        const close = center + (bullish ? body / 2 : -body / 2);
        return {
            open,
            close,
            high: Math.max(upper, open, close),
            low: Math.min(lower, open, close)
        };
    });

    return {
        candles,
        boundaries: [
            { startIndex: 0, endIndex: length - 1, startPrice: upperStart, endPrice: upperEnd },
            { startIndex: 0, endIndex: length - 1, startPrice: lowerStart, endPrice: lowerEnd }
        ]
    };
};

const createFlag = (bullish: boolean): Example => {
    const candles: Ohlc[] = [];
    for (let index = 0; index < 12; index++) {
        if (index < 5) {
            const close = bullish ? 2.2 + index * 1.05 : 8.8 - index * 1.05;
            const open = close + (bullish ? -0.35 : 0.35);
            candles.push({
                open,
                close,
                high: close + 0.55,
                low: open - 0.35
            });
        } else if (index < 11) {
            const step = index - 5;
            const upper = bullish ? 7.5 - step * 0.16 : 4.8 + step * 0.16;
            const lower = bullish ? 6.3 - step * 0.16 : 3.6 + step * 0.16;
            const center = (upper + lower) / 2 + (step % 2 === 0 ? 0.12 : -0.12);
            const upCandle = step % 2 === 0;
            const open = center + (upCandle ? -0.12 : 0.12);
            const close = center + (upCandle ? 0.12 : -0.12);
            candles.push({
                open,
                close,
                high: Math.max(upper, open, close),
                low: Math.min(lower, open, close)
            });
        } else if (bullish) {
            candles.push({ open: 6.7, high: 8.8, low: 6.5, close: 8.4 });
        } else {
            candles.push({ open: 5.4, high: 5.6, low: 1.4, close: 1.8 });
        }
    }

    return {
        candles,
        boundaries: [
            {
                startIndex: 5,
                endIndex: 10,
                startPrice: bullish ? 7.5 : 4.8,
                endPrice: bullish ? 6.7 : 5.6
            },
            {
                startIndex: 5,
                endIndex: 10,
                startPrice: bullish ? 6.3 : 3.6,
                endPrice: bullish ? 5.5 : 4.4
            }
        ]
    };
};

const examples: Record<ChartPatternName, Example> = {
    'Rising Wedge': createWedge(true),
    'Falling Wedge': createWedge(false),
    'Bull Flag': createFlag(true),
    'Bear Flag': createFlag(false)
};

interface Props {
    pattern: ChartPatternName;
    label: string;
}

const ChartStructureIllustration: React.FC<Props> = ({ pattern, label }) => {
    const example = examples[pattern];
    const { candles } = example;
    const maxPrice = Math.max(...candles.map(candle => candle.high));
    const minPrice = Math.min(...candles.map(candle => candle.low));
    const priceRange = maxPrice - minPrice || 1;
    const y = (price: number) => 8 + ((maxPrice - price) / priceRange) * 52;
    const x = (index: number) => 14 + (152 / candles.length) * (index + 0.5);
    const step = 152 / candles.length;

    return (
        <svg
            viewBox="0 0 180 72"
            className="h-[72px] w-[180px] shrink-0 rounded-lg border border-gray-800 bg-gray-950"
            role="img"
            aria-label={`شمای شماتیک الگوی ساختاری ${label}`}
        >
            {[18, 35, 52].map(line => (
                <line
                    key={line}
                    x1="10"
                    x2="170"
                    y1={line}
                    y2={line}
                    stroke="#273244"
                    strokeDasharray="3 4"
                />
            ))}
            {example.boundaries.map((boundary, index) => (
                <line
                    key={`boundary-${index}`}
                    x1={x(boundary.startIndex)}
                    x2={x(boundary.endIndex)}
                    y1={y(boundary.startPrice)}
                    y2={y(boundary.endPrice)}
                    stroke="#fbbf24"
                    strokeWidth="1.25"
                    strokeDasharray="4 3"
                    opacity="0.9"
                />
            ))}
            {candles.map((candle, index) => {
                const centerX = x(index);
                const color = candle.close > candle.open
                    ? '#34d399'
                    : candle.close < candle.open
                        ? '#fb7185'
                        : '#9ca3af';
                const bodyY = Math.min(y(candle.open), y(candle.close));
                const bodyHeight = Math.max(2, Math.abs(y(candle.open) - y(candle.close)));

                return (
                    <g key={`${pattern}-${index}`}>
                        <line
                            x1={centerX}
                            x2={centerX}
                            y1={y(candle.high)}
                            y2={y(candle.low)}
                            stroke={color}
                            strokeWidth="1.4"
                        />
                        <rect
                            x={centerX - Math.min(3.5, step * 0.28)}
                            y={bodyY}
                            width={Math.min(7, step * 0.56)}
                            height={bodyHeight}
                            rx="0.5"
                            fill={color}
                        />
                    </g>
                );
            })}
        </svg>
    );
};

export default ChartStructureIllustration;
