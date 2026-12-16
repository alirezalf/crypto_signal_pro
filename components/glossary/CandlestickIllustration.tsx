import React from 'react';
import type { CandlePatternName } from '../../services/indicators/patternInfo';

interface Ohlc {
    open: number;
    high: number;
    low: number;
    close: number;
}

const examples: Record<CandlePatternName, Ohlc[]> = {
    'Bullish Engulfing': [
        { open: 8, high: 9, low: 4, close: 5 },
        { open: 4.7, high: 9, low: 4.5, close: 8.5 }
    ],
    'Bearish Engulfing': [
        { open: 5, high: 9, low: 4, close: 8 },
        { open: 8.3, high: 8.5, low: 4, close: 4.5 }
    ],
    Hammer: [
        { open: 8, high: 8.5, low: 7, close: 7.3 },
        { open: 6, high: 6.5, low: 5, close: 5.3 },
        { open: 4, high: 4.5, low: 3, close: 3.3 },
        { open: 2.7, high: 3.3, low: 0.6, close: 3 }
    ],
    'Hanging Man': [
        { open: 1.5, high: 2.2, low: 1, close: 2 },
        { open: 2.2, high: 3.2, low: 2, close: 3 },
        { open: 3.2, high: 4.2, low: 3, close: 4 },
        { open: 4.2, high: 4.3, low: 1.8, close: 4 }
    ],
    'Inverted Hammer': [
        { open: 8, high: 8.5, low: 7, close: 7.3 },
        { open: 6, high: 6.5, low: 5, close: 5.3 },
        { open: 4, high: 4.5, low: 3, close: 3.3 },
        { open: 2, high: 4.5, low: 1.8, close: 2.3 }
    ],
    'Shooting Star': [
        { open: 1.5, high: 2.2, low: 1, close: 2 },
        { open: 2.2, high: 3.2, low: 2, close: 3 },
        { open: 3.2, high: 4.2, low: 3, close: 4 },
        { open: 4.2, high: 6.5, low: 3.7, close: 4 }
    ],
    Doji: [{ open: 5, high: 8, low: 2, close: 5.1 }],
    'Dragonfly Doji': [{ open: 5, high: 5.3, low: 1, close: 5.05 }],
    'Gravestone Doji': [{ open: 5, high: 9, low: 4.7, close: 5.05 }],
    'Long-legged Doji': [{ open: 5, high: 9, low: 1, close: 5.05 }],
    'Spinning Top': [{ open: 4, high: 8, low: 2, close: 6 }],
    'Morning Star': [
        { open: 8, high: 9, low: 3, close: 4 },
        { open: 3.5, high: 4, low: 3, close: 3.6 },
        { open: 4, high: 9, low: 3.5, close: 8 }
    ],
    'Evening Star': [
        { open: 4, high: 9, low: 3, close: 8 },
        { open: 8.5, high: 9, low: 8, close: 8.4 },
        { open: 8, high: 8.5, low: 3, close: 4 }
    ],
    'Piercing Line': [
        { open: 8, high: 9, low: 3, close: 4 },
        { open: 3.5, high: 7, low: 3, close: 6.5 }
    ],
    'Dark Cloud Cover': [
        { open: 4, high: 9, low: 3, close: 8 },
        { open: 8.5, high: 9, low: 5, close: 5.5 }
    ],
    'Three White Soldiers': [
        { open: 3, high: 5.2, low: 2.7, close: 5 },
        { open: 4.8, high: 7.2, low: 4.6, close: 7 },
        { open: 6.8, high: 9.2, low: 6.6, close: 9 }
    ],
    'Three Black Crows': [
        { open: 9, high: 9.3, low: 6.8, close: 7 },
        { open: 7.2, high: 7.4, low: 4.8, close: 5 },
        { open: 5.2, high: 5.4, low: 2.8, close: 3 }
    ]
};

interface Props {
    pattern: CandlePatternName;
    label: string;
}

const CandlestickIllustration: React.FC<Props> = ({ pattern, label }) => {
    const candles = examples[pattern];
    const maxPrice = Math.max(...candles.map(candle => candle.high));
    const minPrice = Math.min(...candles.map(candle => candle.low));
    const priceRange = maxPrice - minPrice || 1;
    const y = (price: number) => 8 + ((maxPrice - price) / priceRange) * 52;
    const step = 152 / candles.length;

    return (
        <svg
            viewBox="0 0 180 72"
            className="h-[72px] w-[180px] shrink-0 rounded-lg border border-gray-800 bg-gray-950"
            role="img"
            aria-label={`شمای شماتیک الگوی ${label}`}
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
            {candles.map((candle, index) => {
                const centerX = 14 + step * (index + 0.5);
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
                            strokeWidth="1.5"
                        />
                        <rect
                            x={centerX - 4}
                            y={bodyY}
                            width="8"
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

export default CandlestickIllustration;
