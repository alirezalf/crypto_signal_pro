
import React from 'react';
import { Line, Area, ReferenceArea, ReferenceLine, Cell, Bar, ReferenceDot } from 'recharts';
import { ChartSettings, SentSignal, SignalResult } from '../../types';
import { isValidTradeSetup } from '../../services/tradeMath';

interface BacktestTradeMarker {
    time: string;
    type: 'Buy' | 'Sell';
    profit: number;
    price: number;
}

interface Props {
    settings: ChartSettings;
    backtestTrades: BacktestTradeMarker[];
    fibLevels: {
        fib0: number;
        fib23: number;
        fib38: number;
        fib50: number;
        fib61: number;
        fib100: number;
        direction?: 'Bullish' | 'Bearish';
    } | null;
    activeSignal?: SentSignal;
    analysisResult?: SignalResult;
    lastPrice: number;
    chartData: any[]; 
}

export const IndicatorLayers: React.FC<Props> = ({
    settings, backtestTrades, fibLevels, activeSignal, analysisResult, lastPrice, chartData
}) => {
    if (settings.hideAll) return null;
    const formatFibPrice = (price: number) => {
        if (price < 0.0001) return price.toFixed(8);
        if (price < 1) return price.toFixed(5);
        return price.toFixed(2);
    };
    const latestBullishOrderBlock = [...chartData].reverse().find(candle => candle.orderBlock === 'Bullish');
    const latestBearishOrderBlock = [...chartData].reverse().find(candle => candle.orderBlock === 'Bearish');
    const lastVisibleTime = chartData[chartData.length - 1]?.time;
    const analysisSetup = !activeSignal && analysisResult && isValidTradeSetup(analysisResult)
        ? analysisResult
        : null;

    return (
        <>
            {/* --- BACKTEST MARKERS --- */}
            {backtestTrades.map((trade, i) => (
                <ReferenceDot 
                    key={`bt-${i}`}
                    yAxisId="main"
                    x={trade.time}
                    y={trade.price}
                    r={5}
                    shape={({ cx, cy }) => {
                        if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
                        const isBuy = trade.type === 'Buy';
                        return (
                            <g transform={`translate(${cx},${cy})`} pointerEvents="none">
                                <path
                                    d={isBuy ? 'M0 -6 L6 5 L-6 5 Z' : 'M0 6 L6 -5 L-6 -5 Z'}
                                    fill={isBuy ? '#10B981' : '#EF4444'}
                                    stroke="#111827"
                                    strokeWidth={1}
                                />
                            </g>
                        );
                    }}
                    isAnimationActive={false}
                />
            ))}

            {/* --- SMART MONEY ORDER BLOCKS --- */}
            {settings.showSMC && latestBullishOrderBlock && lastVisibleTime && (
                <ReferenceArea
                    yAxisId="main"
                    x1={latestBullishOrderBlock.time}
                    x2={lastVisibleTime}
                    y1={latestBullishOrderBlock.high}
                    y2={latestBullishOrderBlock.low}
                    shape={({ x, y, width, height }) => (
                        <rect
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            fill="#10B981"
                            fillOpacity={0.1}
                            stroke="#10B981"
                            strokeOpacity={0.45}
                            pointerEvents="none"
                        />
                    )}
                />
            )}
            {settings.showSMC && latestBearishOrderBlock && lastVisibleTime && (
                <ReferenceArea
                    yAxisId="main"
                    x1={latestBearishOrderBlock.time}
                    x2={lastVisibleTime}
                    y1={latestBearishOrderBlock.high}
                    y2={latestBearishOrderBlock.low}
                    shape={({ x, y, width, height }) => (
                        <rect
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            fill="#EF4444"
                            fillOpacity={0.1}
                            stroke="#EF4444"
                            strokeOpacity={0.45}
                            pointerEvents="none"
                        />
                    )}
                />
            )}

            {/* --- MOVING AVERAGES --- */}
            {settings.showMA20 && <Line yAxisId="main" type="monotone" dataKey="ma20" stroke="#facc15" strokeWidth={1.5} dot={false} isAnimationActive={false} connectNulls={true} />}
            {settings.showMA50 && <Line yAxisId="main" type="monotone" dataKey="ma50" stroke="#f97316" strokeWidth={1.5} dot={false} isAnimationActive={false} connectNulls={true} />}
            {settings.showMA100 && <Line yAxisId="main" type="monotone" dataKey="ma100" stroke="#ffffff" strokeWidth={1.5} dot={false} isAnimationActive={false} connectNulls={true} />}
            {settings.showEMA200 && <Line yAxisId="main" type="monotone" dataKey="ema200" stroke="#38bdf8" strokeWidth={1.5} dot={false} isAnimationActive={false} connectNulls={true} />}

            {/* --- FIBONACCI --- */}
            {settings.showFib && fibLevels && (
                <>
                    {([
                        { ratio: '0.0%', price: fibLevels.fib0, dash: '4 3' },
                        { ratio: '23.6%', price: fibLevels.fib23 },
                        { ratio: '38.2%', price: fibLevels.fib38 },
                        { ratio: '50.0%', price: fibLevels.fib50, width: 1.5 },
                        { ratio: '61.8%', price: fibLevels.fib61 },
                        { ratio: '100%', price: fibLevels.fib100, dash: '4 3' }
                    ]).map(({ ratio, price, dash, width }) => (
                        <ReferenceLine
                            key={`fib-${ratio}`}
                            yAxisId="main"
                            y={price}
                            stroke="#EAB308"
                            strokeDasharray={dash}
                            strokeWidth={width ?? 1}
                            strokeOpacity={ratio === '50.0%' ? 0.95 : 0.7}
                            label={{
                                value: `FIB ${fibLevels.direction === 'Bullish' ? '↑' : '↓'} ${ratio}  $${formatFibPrice(price)}`,
                                fill: '#FDE68A',
                                fontSize: 9,
                                position: 'insideLeft'
                            }}
                        />
                    ))}
                </>
            )}

            {/* --- ICHIMOKU --- */}
            {settings.showIchimoku && (
                <>
                    <Line yAxisId="main" type="monotone" dataKey="kumoA" stroke="#10b981" strokeWidth={1} dot={false} isAnimationActive={false} connectNulls={true} />
                    <Line yAxisId="main" type="monotone" dataKey="kumoB" stroke="#ef4444" strokeWidth={1} dot={false} isAnimationActive={false} connectNulls={true} />
                </>
            )}

            {/* --- BOLLINGER BANDS --- */}
            {settings.showBollinger && (
                <>
                     <Area yAxisId="main" type="monotone" dataKey="upperBand" stroke="#f97316" strokeWidth={1} fill="transparent" strokeDasharray="3 3" isAnimationActive={false} dot={false} connectNulls={true}/>
                     <Area yAxisId="main" type="monotone" dataKey="lowerBand" stroke="#f97316" strokeWidth={1} fill="#f97316" fillOpacity={0.05} strokeDasharray="3 3" isAnimationActive={false} dot={false} connectNulls={true}/>
                     <Line yAxisId="main" type="monotone" dataKey="middleBand" stroke="#f97316" strokeWidth={1} strokeOpacity={0.8} dot={false} isAnimationActive={false} connectNulls={true}/>
                </>
            )}

            {/* --- SUPERTREND --- */}
            {settings.showSuperTrend && (
                <Line yAxisId="main" type="step" dataKey="superTrend" stroke="#8b5cf6" strokeWidth={2} dot={false} isAnimationActive={false} connectNulls={true} />
            )}

            {/* --- VOLUME OVERLAY --- */}
            {settings.showVolume && (
                <Bar yAxisId="vol" dataKey="volume" barSize={4} opacity={0.25}>
                     {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.candleClose >= entry.candleOpen ? '#10b981' : '#ef4444'} />
                     ))}
                </Bar>
            )}

            {/* --- ACTIVE SIGNAL LINES --- */}
            {settings.showTradeLines && activeSignal && (
                <>
                    <ReferenceLine yAxisId="main" y={activeSignal.entryPrice} stroke="#3b82f6" strokeWidth={1} label={{ value: 'ENTRY', fill: '#3b82f6', fontSize: 9, position: 'insideRight' }} />
                    <ReferenceLine yAxisId="main" y={activeSignal.stopLoss} stroke="#ef4444" strokeWidth={1} strokeDasharray="3 3" label={{ value: 'SL', fill: '#ef4444', fontSize: 9, position: 'insideRight' }} />
                    <ReferenceLine yAxisId="main" y={activeSignal.takeProfit3} stroke="#10b981" strokeWidth={1} strokeDasharray="3 3" label={{ value: 'TP3', fill: '#10b981', fontSize: 9, position: 'insideRight' }} />
                </>
            )}
            {settings.showTradeLines && analysisSetup && (
                <>
                    <ReferenceLine
                        yAxisId="main"
                        y={analysisSetup.entryPrice}
                        stroke="#60A5FA"
                        strokeWidth={1.5}
                        label={{ value: 'STRATEGY ENTRY', fill: '#93C5FD', fontSize: 9, position: 'insideRight' }}
                    />
                    <ReferenceLine
                        yAxisId="main"
                        y={analysisSetup.stopLoss}
                        stroke="#F87171"
                        strokeDasharray="4 3"
                        label={{ value: 'STRATEGY SL', fill: '#FCA5A5', fontSize: 9, position: 'insideRight' }}
                    />
                    <ReferenceLine
                        yAxisId="main"
                        y={analysisSetup.takeProfit3}
                        stroke="#34D399"
                        strokeDasharray="4 3"
                        label={{ value: 'STRATEGY TP3', fill: '#6EE7B7', fontSize: 9, position: 'insideRight' }}
                    />
                </>
            )}
        </>
    );
};
