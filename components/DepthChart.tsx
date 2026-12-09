import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import { OrderBookEntry } from '../types';

type DepthPoint = {
    price: number;
    bidVolume: number | null;
    askVolume: number | null;
};

interface Props {
    data: { asks: OrderBookEntry[]; bids: OrderBookEntry[] };
    connectionStatus: 'connecting' | 'live' | 'disconnected';
    connectionError: string | null;
}

export const buildDepthChartData = (data: Props['data']): DepthPoint[] => {
    const points = new Map<number, DepthPoint>();
    const getPoint = (price: number): DepthPoint => {
        const existing = points.get(price);
        if (existing) return existing;
        const point = { price, bidVolume: null, askVolume: null };
        points.set(price, point);
        return point;
    };

    let bidTotal = 0;
    for (const bid of [...data.bids].sort((left, right) => right.price - left.price)) {
        bidTotal += bid.amount;
        getPoint(bid.price).bidVolume = bidTotal;
    }

    let askTotal = 0;
    for (const ask of [...data.asks].sort((left, right) => left.price - right.price)) {
        askTotal += ask.amount;
        getPoint(ask.price).askVolume = askTotal;
    }

    return [...points.values()].sort((left, right) => left.price - right.price);
};

const formatPrice = (value: number) => {
    if (value < 0.0001) return value.toFixed(8);
    if (value < 1) return value.toFixed(5);
    if (value < 1000) return value.toFixed(2);
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const formatVolume = (value: number) => {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toFixed(2);
};

const DepthChart: React.FC<Props> = ({ data, connectionStatus, connectionError }) => {
    const processedData = useMemo(() => buildDepthChartData(data), [data]);
    const bestBid = data.bids[0]?.price;
    const bestAsk = data.asks[0]?.price;
    const midPrice = bestBid && bestAsk ? (bestBid + bestAsk) / 2 : null;

    if (processedData.length === 0) {
        const message = connectionStatus === 'connecting'
            ? 'Connecting to live order book...'
            : connectionStatus === 'disconnected'
                ? 'Live market depth is unavailable'
                : 'No live depth data';
        return (
            <div
                className="flex h-full items-center justify-center bg-gray-900/50 px-3 text-center text-xs text-gray-500"
                title={connectionError ?? undefined}
            >
                {message}
            </div>
        );
    }

    return (
        <div className="relative h-full w-full bg-gray-900/50">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={processedData} margin={{ top: 12, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                        <linearGradient id="depthBidGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0.08} />
                        </linearGradient>
                        <linearGradient id="depthAskGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#EF4444" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#EF4444" stopOpacity={0.08} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
                    <XAxis
                        dataKey="price"
                        type="number"
                        scale="linear"
                        domain={['dataMin', 'dataMax']}
                        tick={{ fontSize: 9, fill: '#9ca3af' }}
                        tickFormatter={formatPrice}
                        interval="preserveStartEnd"
                        minTickGap={30}
                    />
                    <YAxis
                        orientation="right"
                        width={42}
                        tick={{ fontSize: 9, fill: '#9ca3af' }}
                        tickFormatter={formatVolume}
                        domain={[0, 'auto']}
                    />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', fontSize: '10px', borderRadius: '4px' }}
                        itemStyle={{ padding: 0 }}
                        labelStyle={{ color: '#d1d5db', marginBottom: '2px' }}
                        formatter={(value, name) => [
                            `${Number(value).toFixed(4)} base units`,
                            name === 'bidVolume' ? 'Cumulative bids' : 'Cumulative asks'
                        ]}
                        labelFormatter={label => `Price: ${formatPrice(Number(label))}`}
                    />
                    {midPrice !== null && (
                        <ReferenceLine
                            x={midPrice}
                            stroke="#fbbf24"
                            strokeDasharray="3 3"
                            label={{ value: 'Mid', fill: '#fbbf24', fontSize: 9 }}
                        />
                    )}
                    <Area
                        type="step"
                        dataKey="bidVolume"
                        name="Bid depth"
                        stroke="#10B981"
                        fill="url(#depthBidGradient)"
                        strokeWidth={2}
                        connectNulls={false}
                        isAnimationActive={false}
                    />
                    <Area
                        type="step"
                        dataKey="askVolume"
                        name="Ask depth"
                        stroke="#EF4444"
                        fill="url(#depthAskGradient)"
                        strokeWidth={2}
                        connectNulls={false}
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute left-2 top-1 flex gap-3 rounded bg-gray-900/80 px-2 py-1 text-[9px]">
                <span className="text-emerald-400">Bids</span>
                <span className="text-red-400">Asks</span>
            </div>
        </div>
    );
};

export default DepthChart;
