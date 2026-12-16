
import React from 'react';
import { ChartSettings, SignalResult, SignalType, StrategyType } from '../../types';

interface Props {
    settings: ChartSettings;
    backtestTradeCount?: number;
    activeStrategy?: StrategyType;
    analysisResult?: SignalResult;
}

const strategyLabels: Record<StrategyType, string> = {
    [StrategyType.RSI]: 'RSI Momentum',
    [StrategyType.MACD]: 'MACD Trend',
    [StrategyType.BOLLINGER]: 'Bollinger Bands',
    [StrategyType.ICHIMOKU]: 'Ichimoku Cloud',
    [StrategyType.HYBRID]: 'Hybrid Strategy',
    [StrategyType.SUPERTREND]: 'SuperTrend',
    [StrategyType.PRICE_ACTION]: 'Price Action',
    [StrategyType.SMC]: 'Smart Money (SMC)'
};

const ChartLegend: React.FC<Props> = ({
    settings, backtestTradeCount = 0, activeStrategy, analysisResult
}) => {
    const statusColor = analysisResult?.type.includes('BUY')
        ? 'text-emerald-300'
        : analysisResult?.type.includes('SELL')
            ? 'text-red-300'
            : 'text-gray-300';
    const showIndicatorLegend = !settings.hideAll;
    if (!activeStrategy && (!showIndicatorLegend || backtestTradeCount === 0)) return null;

    return (
        <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 pointer-events-none">
            {activeStrategy && (
                <div className="flex items-center gap-2 rounded border border-gray-700/80 bg-gray-950/85 px-2 py-1 text-[9px] shadow-sm">
                    <span className="font-semibold text-blue-200">{strategyLabels[activeStrategy]}</span>
                    <span className="text-gray-600">·</span>
                    <span className={statusColor}>
                        {analysisResult?.type ?? SignalType.NEUTRAL}
                        {analysisResult && analysisResult.type !== SignalType.NEUTRAL
                            ? ` ${analysisResult.technicalScore}/100`
                            : ''}
                    </span>
                </div>
            )}
            {showIndicatorLegend && settings.showIchimoku && <div className="flex items-center gap-1 text-[9px] text-gray-400"><span className="w-2 h-2 rounded-full bg-blue-500/50"></span> Ichimoku</div>}
            {showIndicatorLegend && settings.showBollinger && <div className="flex items-center gap-1 text-[9px] text-gray-400"><span className="w-2 h-2 rounded-full bg-orange-500/50"></span> Bollinger</div>}
            {showIndicatorLegend && settings.showSMC && <div className="flex items-center gap-1 text-[9px] text-gray-400"><span className="w-2 h-2 rounded border border-green-500/50"></span> Order Blocks</div>}
            {showIndicatorLegend && settings.showFib && <div className="flex items-center gap-1 text-[9px] text-gray-400"><span className="w-2 h-0.5 bg-yellow-500"></span> Fibonacci</div>}
            {showIndicatorLegend && settings.showSuperTrend && <div className="flex items-center gap-1 text-[9px] text-gray-400"><span className="w-2 h-0.5 bg-purple-500"></span> SuperTrend</div>}
            {showIndicatorLegend && settings.showEMA200 && <div className="flex items-center gap-1 text-[9px] text-gray-400"><span className="w-2 h-0.5 bg-sky-400"></span> EMA 200</div>}
            {showIndicatorLegend && backtestTradeCount > 0 && (
                <div
                    className="flex items-center gap-1 text-[9px] text-gray-400"
                    title="این تعداد، معاملات فرضیِ حاصل از اجرای استراتژی روی کندل‌های تاریخی است؛ قیمت کندل‌ها از منبع بازار دریافت می‌شود اما سفارش واقعی ثبت نشده است."
                >
                    <span className="text-green-400">▲</span>
                    <span className="text-red-400">▼</span>
                    معاملات فرضی بک‌تست روی داده‌های تاریخی ({backtestTradeCount})
                </div>
            )}
        </div>
    );
};

export default ChartLegend;
