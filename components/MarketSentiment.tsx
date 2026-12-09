
import React, { useMemo } from 'react';
import { Droplets, Activity, Zap, HelpCircle } from 'lucide-react';
import { Coin, SignalResult } from '../types';
import { generateSentimentMetrics } from '../services/sentimentAnalysis';

interface Props {
    coin: Coin;
    signal: SignalResult;
    onOpenGuide?: (term: string) => void;
}

const MarketSentiment: React.FC<Props> = ({ coin, signal, onOpenGuide }) => {
    
    // Use the extracted service to calculate metrics
    const sentimentData = useMemo(() => {
        return generateSentimentMetrics(coin, signal);
    }, [coin, signal]);

    return (
        <div className="grid grid-cols-2 gap-2 text-[10px]">
            {/* Funding rate proxy */}
            <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center transition-all hover:bg-gray-750 relative group">
                <button 
                    onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Funding Rate')}}
                    className="absolute top-1 right-1 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <HelpCircle size={10} />
                </button>
                <span className="text-gray-400 flex items-center gap-1"><Activity size={10}/> Funding proxy</span>
                <span className={`font-bold font-mono ${Number(sentimentData.estimatedFundingRate) > 0 ? 'text-yellow-400' : Number(sentimentData.estimatedFundingRate) < 0 ? 'text-green-400' : 'text-gray-400'}`}>
                    {Number(sentimentData.estimatedFundingRate) > 0 ? '+' : ''}{sentimentData.estimatedFundingRate}%
                </span>
                <span className="text-gray-500 text-[9px]">Model estimate, not live</span>
            </div>

            {/* Liquidation feed is not connected */}
            <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center transition-all hover:bg-gray-750 relative group">
                <button 
                    onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Liq. Heatmap')}}
                    className="absolute top-1 right-1 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <HelpCircle size={10} />
                </button>
                <span className="text-gray-400 flex items-center gap-1"><Droplets size={10}/> Liquidations</span>
                <span className="text-gray-400 font-bold font-mono">Unavailable</span>
                <span className="text-gray-500 text-[9px]">No live exchange feed</span>
            </div>

            {/* Price movement is not wallet-flow data */}
            <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center col-span-2 relative overflow-hidden group">
                 <button 
                    onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Large Price Move')}}
                    className="absolute top-1 right-1 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                >
                    <HelpCircle size={10} />
                </button>
                 <div className={`absolute top-0 left-0 w-1 h-full transition-colors ${coin.change24h >= 0 ? 'bg-green-500' : 'bg-red-500'}`}></div>
                 <div className="flex items-center gap-2 w-full justify-center">
                    <Activity size={12} className="text-blue-400"/>
                    <span className="text-blue-300 font-bold">Large 24h Price Move</span>
                 </div>
                 <span className="text-white font-mono mt-1 text-[9px]">
                     {sentimentData.change24h > 0 ? '+' : ''}{sentimentData.change24h.toFixed(2)}%
                 </span>
                 <span className="text-gray-500 text-[9px]">Price-only proxy; no wallet-flow data</span>
            </div>

            {/* No gas-price source is configured */}
            <div className="bg-gray-800 p-2 rounded border border-gray-700 flex justify-between items-center col-span-2 relative group">
                 <button 
                    onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Gas (Gwei)')}}
                    className="absolute top-1 right-1 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <HelpCircle size={10} />
                </button>
                 <span className="text-gray-400 flex items-center gap-1"><Zap size={10} className="text-yellow-500"/> Network Gas (Gwei)</span>
                 <span className="font-mono font-bold text-gray-500">Unavailable</span>
            </div>

            {/* Social Sentiment */}
            <div className="bg-gray-800 p-2 rounded border border-gray-700 col-span-2 relative group">
                 <button 
                    onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Technical Sentiment Estimate')}}
                    className="absolute top-1 right-1 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <HelpCircle size={10} />
                </button>
                 <div className="flex justify-between mb-1">
                     <span className="text-gray-400 flex items-center gap-1"><Activity size={10}/> Price-based Sentiment</span>
                     <span className={`${sentimentData.priceSentimentScore > 50 ? 'text-green-400' : 'text-red-400'}`}>
                         {sentimentData.priceSentimentLabel} ({sentimentData.priceSentimentScore}%)
                     </span>
                 </div>
                 <div className="w-full h-1 bg-gray-700 rounded overflow-hidden">
                     <div 
                        className={`h-full transition-all duration-1000 ${sentimentData.priceSentimentScore > 50 ? 'bg-green-500' : 'bg-red-500'}`} 
                        style={{width: `${sentimentData.priceSentimentScore}%`}}
                     ></div>
                 </div>
                 <span className="mt-1 text-[9px] text-gray-500">Derived from RSI and 24h price change</span>
            </div>
        </div>
    );
};

export default MarketSentiment;
