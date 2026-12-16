import React from 'react';
import { ReferenceDot } from 'recharts';
import { Candle } from '../../types';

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

const patternInfo: Record<PatternName, { label: string; meaning: string }> = {
    'Bullish Engulfing': { label: 'پوشا ↑', meaning: 'پوشای صعودی؛ غلبهٔ خریداران و احتمال برگشت صعودی.' },
    'Bearish Engulfing': { label: 'پوشا ↓', meaning: 'پوشای نزولی؛ غلبهٔ فروشندگان و احتمال برگشت نزولی.' },
    Hammer: { label: 'چکش', meaning: 'چکش؛ رد قیمت‌های پایین و احتمال برگشت صعودی.' },
    'Hanging Man': { label: 'مرد آویزان', meaning: 'مرد آویزان پس از رشد؛ هشدار احتمالی تضعیف خریداران، نیازمند تأیید.' },
    'Inverted Hammer': { label: 'چکش وارونه', meaning: 'چکش وارونه پس از افت؛ تلاش خریداران برای برگشت که نیازمند تأیید است.' },
    'Shooting Star': { label: 'ستاره', meaning: 'ستارهٔ ثاقب؛ رد قیمت‌های بالا و احتمال برگشت نزولی.' },
    Doji: { label: 'دوجی', meaning: 'دوجی؛ تردید بازار و نبود جهت قطعی.' },
    'Morning Star': { label: 'صبحگاهی', meaning: 'ستارهٔ صبحگاهی؛ احتمال برگشت صعودی پس از افت.' },
    'Evening Star': { label: 'شامگاهی', meaning: 'ستارهٔ شامگاهی؛ احتمال برگشت نزولی پس از رشد.' },
    'Piercing Line': { label: 'خط نفوذی ↑', meaning: 'خط نفوذی؛ بازگشت بخشی از فشار فروش توسط خریداران، نیازمند تأیید.' },
    'Dark Cloud Cover': { label: 'ابر تیره ↓', meaning: 'ابر تیره؛ برگشت بخشی از رشد توسط فروشندگان، نیازمند تأیید.' },
    'Three White Soldiers': { label: 'سه سرباز ↑', meaning: 'سه کندل صعودی متوالی؛ مومنتوم خرید که بهتر است با حجم و مقاومت سنجیده شود.' },
    'Three Black Crows': { label: 'سه کلاغ ↓', meaning: 'سه کندل نزولی متوالی؛ مومنتوم فروش که بهتر است با حجم و حمایت سنجیده شود.' }
};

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
            <title>{`${payload.name}: ${patternInfo[payload.name].meaning}`}</title>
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
        label: patternInfo[candle.candlePattern].label,
        direction: candle.patternDirection,
        meaning: patternInfo[candle.candlePattern].meaning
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
