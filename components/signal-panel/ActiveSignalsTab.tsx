import React from 'react';
import { Layers, Trash2 } from 'lucide-react';
import { SentSignal, Coin } from '../../types';
import type { MarketDataState } from '../../hooks/useMarketAnalysis';

interface Props {
    sentSignals: SentSignal[];
    marketCoins: Coin[];
    marketData: Record<string, MarketDataState>;
    onCloseSignal?: (id: string) => void;
    onOpenChart?: (coinId: string) => void;
    formatCurrency: (val: number) => string;
}

const activeStatuses: SentSignal['status'][] = ['ACTIVE', 'TP1_HIT', 'TP2_HIT'];

const ActiveSignalsTab: React.FC<Props> = ({
    sentSignals, marketCoins, marketData, onCloseSignal, onOpenChart, formatCurrency
}) => {
    const activeSignals = sentSignals.filter(signal => activeStatuses.includes(signal.status));

    if (activeSignals.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-40 text-gray-500 opacity-80">
                <Layers size={32} className="mb-2"/>
                <span className="text-xs">No open signals are being tracked.</span>
            </div>
        );
    }

    return (
        <div className="space-y-3 animate-fade-in p-1">
            {activeSignals.map(signal => {
                const coin = marketCoins.find(item => item.id === signal.coinId);
                const streamed = marketData[signal.coinId];
                const streamIsFresh = streamed?.priceSource === 'websocket' &&
                    Date.now() - streamed.updatedAt <= 30_000 &&
                    Number.isFinite(streamed.lastPrice) && streamed.lastPrice > 0;
                const providerIsFresh = coin?.priceSource === 'live' &&
                    coin.priceUpdatedAt !== undefined &&
                    Date.now() - coin.priceUpdatedAt <= 120_000 &&
                    Number.isFinite(coin.currentPrice) && coin.currentPrice > 0;
                const currentPrice = streamIsFresh
                    ? streamed.lastPrice
                    : providerIsFresh ? coin.currentPrice : null;
                const isLong = signal.type === 'LONG';
                const totalRange = Math.abs(signal.takeProfit3 - signal.stopLoss);
                const entry = signal.entryPrice;
                const priceMove = currentPrice !== null && entry > 0
                    ? (isLong
                        ? (currentPrice - entry) / entry
                        : (entry - currentPrice) / entry) * 100
                    : null;
                const currentPosition = currentPrice !== null
                    ? isLong ? currentPrice - signal.stopLoss : signal.stopLoss - currentPrice
                    : null;
                const progress = currentPosition !== null && totalRange > 0
                    ? Math.max(0, Math.min(100, (currentPosition / totalRange) * 100))
                    : null;

                return (
                    <div
                        key={signal.id}
                        className="rounded-xl p-3 border text-xs relative overflow-hidden group cursor-pointer transition-all hover:shadow-lg bg-gray-800 border-gray-700 hover:bg-gray-750"
                        onClick={() => onOpenChart?.(signal.coinId)}
                        title="Open signal chart"
                    >
                        {onCloseSignal && (
                            <button
                                onClick={event => { event.stopPropagation(); onCloseSignal(signal.id); }}
                                className="absolute top-2 right-2 p-1.5 text-gray-500 hover:text-red-500 rounded bg-gray-900/50 hover:bg-gray-900 transition-all z-10"
                                title="Remove from tracking"
                                aria-label={`Remove ${signal.symbol} signal`}
                            >
                                <Trash2 size={12}/>
                            </button>
                        )}

                        <div className="flex justify-between items-center mb-2 pr-6">
                            <span className="font-black text-sm text-white flex items-center gap-1">
                                {signal.symbol}
                                <span className={`text-[10px] px-1.5 rounded ${isLong ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                    {signal.type}
                                </span>
                            </span>
                            {priceMove === null ? (
                                <span className="text-[10px] text-yellow-400">Live price unavailable</span>
                            ) : (
                                <span className={`font-mono font-bold text-sm ${priceMove >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {priceMove >= 0 ? '+' : ''}{priceMove.toFixed(2)}%
                                    <span className="block text-[8px] text-gray-500 font-normal text-right">price move, before fees/leverage</span>
                                </span>
                            )}
                        </div>

                        <div className="flex justify-between items-center text-[9px] text-gray-500 mb-2">
                            <span>Status: {signal.status.replace('_', ' ')}</span>
                            <span>{streamIsFresh ? 'WebSocket' : providerIsFresh ? 'Market feed' : 'No fresh feed'}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-[10px] mb-2 bg-gray-900/50 p-2 rounded">
                            <div className="flex justify-between text-gray-400">
                                <span>Entry:</span><span className="text-white font-mono">{formatCurrency(signal.entryPrice)}</span>
                            </div>
                            <div className="flex justify-between text-red-400">
                                <span>Stop:</span><span className="font-mono">{formatCurrency(signal.stopLoss)}</span>
                            </div>
                            <div className="col-span-2 h-px bg-gray-700/50 my-0.5"></div>
                            <div className="flex justify-between text-green-300">
                                <span>TP1:</span><span className="font-mono">{formatCurrency(signal.takeProfit1)}</span>
                            </div>
                            <div className="flex justify-between text-green-400">
                                <span>TP2:</span><span className="font-mono">{formatCurrency(signal.takeProfit2)}</span>
                            </div>
                            <div className="flex justify-between text-green-500 col-span-2">
                                <span>TP3:</span><span className="font-mono">{formatCurrency(signal.takeProfit3)}</span>
                            </div>
                        </div>

                        {progress === null ? (
                            <div className="text-[9px] text-gray-500">Progress is hidden until a fresh market price is available.</div>
                        ) : (
                            <div className="relative h-1.5 bg-gray-700 rounded-full mt-1 overflow-hidden" aria-label={`Signal progress ${progress.toFixed(0)} percent`}>
                                <div
                                    className={`absolute h-full transition-all duration-300 ${priceMove !== null && priceMove >= 0 ? 'bg-green-500' : 'bg-red-500'}`}
                                    style={{ width: `${progress}%`, left: 0 }}
                                />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default ActiveSignalsTab;
