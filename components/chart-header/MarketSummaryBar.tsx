
import React from 'react';
import { Activity } from 'lucide-react';
import { HoverData, ChartType, TimeFrame } from '../../types';

interface Props {
    symbol: string;
    chartType: ChartType;
    timeFrame: TimeFrame;
    currentPrice: number;
    open: number;
    high: number;
    low: number;
    hoverData?: HoverData | null;
    toolbar?: React.ReactNode;
}

const MarketSummaryBar: React.FC<Props> = ({ 
    symbol, chartType, timeFrame, currentPrice, open, high, low, hoverData, toolbar
}) => {
    const displayPrice = hoverData ? hoverData.close : currentPrice;
    const displayOpen = hoverData ? hoverData.open : open;
    const displayHigh = hoverData ? hoverData.high : high;
    const displayLow = hoverData ? hoverData.low : low;
    
    const percentChange = displayOpen !== 0 ? ((displayPrice - displayOpen) / displayOpen) * 100 : 0;
    const isUp = displayPrice >= displayOpen;

    const formatPrice = (val: number) => {
        if (!val) return '0.00';
        if (val < 0.0001) return val.toFixed(8);
        if (val < 1) return val.toFixed(5);
        return val.toFixed(2);
    };

    return (
        <div className="flex items-center justify-between gap-2 px-3 py-0.5 text-[10px] font-mono border-t border-gray-800 bg-gray-950/50 text-gray-400">
            <div className="flex min-w-0 items-center gap-3 overflow-x-auto hide-scrollbar whitespace-nowrap">
                <span className="text-gray-300 font-sans font-bold flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${isUp ? 'bg-green-500' : 'bg-red-500'}`}></span>
                    {symbol}
                    {chartType === ChartType.HEIKIN_ASHI && <span className="text-[9px] bg-purple-500/20 text-purple-400 px-1 rounded font-normal border border-purple-500/20">Heikin Ashi</span>}
                    <span className="text-gray-500">|</span> {timeFrame}
                </span>
                <span>O:<span className={isUp?'text-green-400':'text-red-400'}>{formatPrice(displayOpen)}</span></span>
                <span>H:<span className={isUp?'text-green-400':'text-red-400'}>{formatPrice(displayHigh)}</span></span>
                <span>L:<span className={isUp?'text-green-400':'text-red-400'}>{formatPrice(displayLow)}</span></span>
                <span>C:<span className={isUp?'text-green-400':'text-red-400'}>{formatPrice(displayPrice)}</span></span>
                <span className={`flex items-center gap-1 ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                    {isUp ? <Activity size={10}/> : <Activity size={10} className="rotate-180"/>}
                    {percentChange > 0 ? '+' : ''}{percentChange.toFixed(2)}%
                </span>
            </div>
            {toolbar && <div className="flex shrink-0 items-center border-l border-gray-800 pl-1.5">{toolbar}</div>}
        </div>
    );
};

export default MarketSummaryBar;
