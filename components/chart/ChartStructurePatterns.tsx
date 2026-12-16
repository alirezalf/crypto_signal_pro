import React, { useMemo } from 'react';
import { ReferenceDot } from 'recharts';
import { Candle } from '../../types';
import {
    ChartPattern,
    ChartPatternName,
    detectChartPatterns
} from '../../services/chartPatternDetection';

interface Props {
    data: Candle[];
    visibleTimes: Set<string>;
    visible: boolean;
}

const patternLabels: Record<ChartPatternName, string> = {
    'Rising Wedge': 'کنج صعودی',
    'Falling Wedge': 'کنج نزولی',
    'Bull Flag': 'پرچم صعودی',
    'Bear Flag': 'پرچم نزولی'
};

const directionLabels = {
    Bullish: 'گرایش صعودی',
    Bearish: 'گرایش نزولی'
} as const;

const statusLabels = {
    forming: 'در حال شکل‌گیری',
    confirmed: 'شکست کندلی تأییدشده'
} as const;

interface PatternMarkerProps {
    cx?: number;
    cy?: number;
    payload?: ChartPattern;
}

export const ChartStructureMarker: React.FC<PatternMarkerProps> = ({ cx, cy, payload }) => {
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !payload) return null;

    const color = payload.direction === 'Bullish' ? '#10B981' : '#EF4444';
    const label = `${patternLabels[payload.name]} ${payload.direction === 'Bullish' ? '↑' : '↓'}`;
    const details = `${label} · ${directionLabels[payload.direction]} · ${statusLabels[payload.status]}`;
    const badgeY = payload.direction === 'Bullish' ? 10 : -24;

    return (
        <g transform={`translate(${cx},${cy})`} pointerEvents="none">
            <title>{`${details}. تأیید شکست ادامهٔ حرکت را تضمین نمی‌کند.`}</title>
            <circle cx="0" cy="0" r="3" fill={color} />
            <rect
                x="6"
                y={badgeY}
                width="91"
                height="17"
                rx="4"
                fill="#111827"
                fillOpacity="0.94"
                stroke={color}
                strokeOpacity="0.7"
            />
            <text
                x="10"
                y={badgeY + 12}
                fill={color}
                fontSize={8}
                fontWeight="bold"
            >
                {label}
            </text>
        </g>
    );
};

export const buildChartPatternPoints = (
    data: Candle[],
    visibleTimes: Set<string>
): ChartPattern[] => detectChartPatterns(data).filter(pattern => visibleTimes.has(pattern.time));

export const ChartStructurePatterns: React.FC<Props> = ({ data, visibleTimes, visible }) => {
    const patterns = useMemo(
        () => visible ? buildChartPatternPoints(data, visibleTimes) : [],
        [data, visible, visibleTimes]
    );

    if (patterns.length === 0) return null;

    return (
        <>
            {patterns.map(pattern => (
                <ReferenceDot
                    key={`${pattern.time}-${pattern.name}`}
                    x={pattern.time}
                    y={pattern.price}
                    yAxisId="main"
                    shape={shapeProps => (
                        <ChartStructureMarker
                            cx={shapeProps.cx}
                            cy={shapeProps.cy}
                            payload={pattern}
                        />
                    )}
                />
            ))}
        </>
    );
};
