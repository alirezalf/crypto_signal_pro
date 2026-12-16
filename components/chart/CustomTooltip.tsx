
import React from 'react';
import { getCandlePatternLabel } from '../../services/indicators/patternInfo';

export const CustomTooltip = ({ active, payload, label, settings }: any) => {
    if (active && payload && payload.length) {
        const candlePayload = payload.find((item: any) => {
            const candle = item?.payload;
            return candle && [
                candle.candleOpen,
                candle.candleHigh,
                candle.candleLow,
                candle.candleClose
            ].every(Number.isFinite);
        })?.payload;
        if (!candlePayload) return null;

        const d = candlePayload;
        const formatPrice = (price: number) => price < 1 ? price.toFixed(6) : price.toFixed(2);
        return (
            <div className="bg-gray-900/95 border border-gray-700 p-2 rounded shadow-xl text-[10px] font-mono pointer-events-none z-[100]">
                <div className="font-bold text-gray-300 mb-1 border-b border-gray-700 pb-1">{d.time}</div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                    <div className="text-gray-500">O: <span className="text-white">{formatPrice(d.candleOpen)}</span></div>
                    <div className="text-gray-500">H: <span className="text-green-400">{formatPrice(d.candleHigh)}</span></div>
                    <div className="text-gray-500">L: <span className="text-red-400">{formatPrice(d.candleLow)}</span></div>
                    <div className="text-gray-500">C: <span className="text-blue-400">{formatPrice(d.candleClose)}</span></div>
                    {Number.isFinite(d.volume) && <div className="text-gray-500 col-span-2">Vol: <span className="text-yellow-400">{d.volume.toFixed(2)}</span></div>}
                    {settings?.showPatterns && d.candlePattern && (
                        <div className="text-pink-300 col-span-2" dir="rtl">
                            الگو: {getCandlePatternLabel(d.candlePattern)} — {d.patternDirection === 'Bullish'
                                ? 'صعودی'
                                : d.patternDirection === 'Bearish' ? 'نزولی' : 'خنثی'}
                        </div>
                    )}
                </div>
            </div>
        );
    }
    return null;
};
