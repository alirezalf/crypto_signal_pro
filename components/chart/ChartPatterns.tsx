import React from 'react';
import { ReferenceDot } from 'recharts';
import { Candle } from '../../types';
import { CANDLE_PATTERN_INFO, getCandlePatternLabel } from '../../services/indicators/patternInfo';

interface Props {
    data: Candle[];
    visible: boolean;
}

type PatternName = NonNullable<Candle['candlePattern']>;
type PatternDirection = NonNullable<Candle['patternDirection']>;

interface PatternPoint {
    time: string;
    price: number;
    name: PatternName;
    label: string;
    direction: PatternDirection;
    meaning: string;
}

interface PatternMarkerProps {
    cx?: number;
    cy?: number;
    payload?: PatternPoint;
}

export const PatternMarker: React.FC<PatternMarkerProps> = ({ cx, cy, payload }) => {
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !payload) return null;

    const isBullish = payload.direction === 'Bullish';
    const isBearish = payload.direction === 'Bearish';
    const color = isBullish ? '#10B981' : isBearish ? '#EF4444' : '#9CA3AF';
    const yOffset = isBullish ? 15 : -15;

    return (
        <g transform={`translate(${cx},${cy})`} pointerEvents="none">
            <title>{`${getCandlePatternLabel(payload.name)}: ${CANDLE_PATTERN_INFO[payload.name].meaning}`}</title>
            {isBullish ? (
                <path d="M0 -6 L-5 4 L5 4 Z" fill={color} transform="translate(0, 10)" />
            ) : isBearish ? (
                <path d="M0 6 L-5 -4 L5 -4 Z" fill={color} transform="translate(0, -10)" />
            ) : (
                <circle cx="0" cy="0" r="3" fill={color} />
            )}
            <text
                x={0}
                y={yOffset * 1.5}
                textAnchor="middle"
                fill={color}
                fontSize={9}
                fontWeight="bold"
                style={{ textShadow: '0px 1px 2px rgba(0,0,0,0.8)' }}
            >
                {payload.label}
            </text>
        </g>
    );
};

export const buildPatternPoints = (data: Candle[]): PatternPoint[] => data.flatMap(candle => {
    if (!candle.candlePattern || !candle.patternDirection) return [];
    return [{
        time: candle.time,
        price: candle.patternDirection === 'Bullish' ? candle.low : candle.high,
        name: candle.candlePattern,
        label: getCandlePatternLabel(candle.candlePattern),
        direction: candle.patternDirection,
        meaning: CANDLE_PATTERN_INFO[candle.candlePattern].meaning
    }];
});

export const ChartPatterns: React.FC<Props> = ({ data, visible }) => {
    if (!visible || !data || data.length === 0) return null;

    const patternPoints = buildPatternPoints(data);
    if (patternPoints.length === 0) return null;

    return (
        <>
            {patternPoints.map(point => (
                <ReferenceDot
                    key={`${point.time}-${point.name}`}
                    x={point.time}
                    y={point.price}
                    yAxisId="main"
                    shape={shapeProps => (
                        <PatternMarker
                            cx={shapeProps.cx}
                            cy={shapeProps.cy}
                            payload={point}
                        />
                    )}
                />
            ))}
        </>
    );
};
