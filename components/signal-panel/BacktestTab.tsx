import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SignalResult, Candle, StrategyType, StrategyConfig, StrategyWeights } from '../../types';
import { BarChart2, CheckCircle2, XCircle, AlertTriangle, ArrowRight, RefreshCw, Layers } from 'lucide-react';
import { getBacktestCandles, runBacktest } from '../../services/backtester';
import { hasReliableCandleHistory } from '../../services/marketDataQuality';

interface Props {
    signal: SignalResult;
    candles?: Candle[];
    coinId: string;
    currentStrategy?: StrategyType;
    onStrategyChange?: (s: StrategyType) => void;
    config?: StrategyConfig;
    strategyWeights?: StrategyWeights;
}

interface Alternative {
    name: StrategyType;
    winRate: number;
    profit: number;
}

const MIN_SAMPLE_TRADES = 30;

const formatEntryPrice = (price: number) => {
    if (price < 0.0001) return price.toFixed(8);
    if (price < 1) return price.toFixed(5);
    return price.toFixed(2);
};

const BacktestTab: React.FC<Props> = ({
    signal, candles, coinId, currentStrategy, onStrategyChange, config, strategyWeights
}) => {
    const { winRate, netProfit, totalTrades, profitFactor, maxDrawdown } = signal.backtest;
    const [bestAlternative, setBestAlternative] = useState<Alternative | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const selectedCandles = useMemo(
        () => candles && config ? getBacktestCandles(candles, config) : [],
        [candles, config]
    );
    const selectedCandlesRef = useRef(selectedCandles);
    selectedCandlesRef.current = selectedCandles;
    const hasUnreliableCandles = selectedCandles.length > 0 && !hasReliableCandleHistory(selectedCandles);
    const backtestRevision = [
        coinId,
        selectedCandles.length,
        selectedCandles[selectedCandles.length - 2]?.timestamp ?? '',
        config?.backtestCandles ?? ''
    ].join(':');

    useEffect(() => {
        setBestAlternative(null);
        setIsScanning(false);

        if (
            totalTrades < MIN_SAMPLE_TRADES ||
            (winRate >= 50 && netProfit >= 0) ||
            selectedCandles.length < 150 ||
            hasUnreliableCandles ||
            !config ||
            !currentStrategy ||
            !onStrategyChange
        ) return;

        const timer = setTimeout(() => {
            setIsScanning(true);
            const candlesToTest = selectedCandlesRef.current;
            const strategies = [
                StrategyType.SUPERTREND,
                StrategyType.RSI,
                StrategyType.MACD,
                StrategyType.BOLLINGER,
                StrategyType.ICHIMOKU,
                StrategyType.SMC,
                StrategyType.PRICE_ACTION,
                StrategyType.HYBRID
            ];
            let best: Alternative | null = null;
            let bestScore = -Infinity;

            for (const strategy of strategies) {
                if (strategy === currentStrategy) continue;
                const result = runBacktest(candlesToTest, strategy, config, strategyWeights);
                if (
                    result.totalTrades < MIN_SAMPLE_TRADES ||
                    result.netProfit <= 0 ||
                    result.profitFactor <= 1
                ) continue;

                const score = result.netProfit / Math.max(result.maxDrawdown, 1);
                if (score > bestScore) {
                    bestScore = score;
                    best = { name: strategy, winRate: result.winRate, profit: result.netProfit };
                }
            }

            setBestAlternative(best);
            setIsScanning(false);
        }, 100);

        return () => clearTimeout(timer);
    }, [
        backtestRevision, config, currentStrategy, hasUnreliableCandles, netProfit,
        onStrategyChange, selectedCandles.length, strategyWeights, totalTrades, winRate
    ]);

    const getAnalysis = () => {
        if (selectedCandles.length > 0 && !hasReliableCandleHistory(selectedCandles)) {
            return {
                title: 'دادهٔ OHLC معتبر نیست',
                desc: 'در پنجرهٔ انتخاب‌شده کندل تخمینی یا شبیه‌سازی‌شده وجود دارد؛ بک‌تست غیرفعال است.',
                color: 'text-yellow-400',
                borderColor: 'border-yellow-500/50',
                status: 'UNAVAILABLE'
            };
        }
        if (selectedCandles.length < 150 || totalTrades < MIN_SAMPLE_TRADES) {
            return {
                title: 'نمونهٔ آماری ناکافی',
                desc: `برای نتیجه‌گیری حداقل ${MIN_SAMPLE_TRADES} معاملهٔ تاریخی لازم است؛ نتیجهٔ فعلی پیش‌بینی آینده نیست.`,
                color: 'text-gray-400',
                borderColor: 'border-gray-700',
                status: 'INSUFFICIENT'
            };
        }
        if (netProfit > 0) {
            return {
                title: 'نتیجهٔ تاریخی مثبت',
                desc: `بازده خالص ${netProfit.toFixed(2)}٪ روی ${totalTrades} معامله، با کارمزد و لغزش تنظیم‌شده. این نتیجه تضمین یا پیش‌بینی نیست.`,
                color: 'text-green-400',
                borderColor: 'border-green-500/50',
                status: 'POSITIVE'
            };
        }
        return {
            title: 'نتیجهٔ تاریخی غیرمثبت',
            desc: `بازده خالص ${netProfit.toFixed(2)}٪ روی ${totalTrades} معامله. نتیجه فقط مربوط به پنجرهٔ همین بک‌تست است.`,
            color: 'text-red-400',
            borderColor: 'border-red-500/50',
            status: 'NEGATIVE'
        };
    };

    const analysis = getAnalysis();
    const hasTrades = totalTrades > 0;
    const formattedProfitFactor = profitFactor === Number.POSITIVE_INFINITY
        ? '∞'
        : Number.isFinite(profitFactor) ? profitFactor.toFixed(2) : '—';

    return (
        <div className="space-y-3 animate-fade-in p-2 flex flex-col h-full overflow-y-auto">
            <div className="text-[9px] text-gray-500 px-1">
                Uses the latest {selectedCandles.length} candles in Settings; return is unleveraged on notional, entry is next candle open, stop is checked before TP2, maximum hold is 48 bars, and configured fees/slippage are included.
            </div>

            <div className="grid grid-cols-2 gap-2 shrink-0">
                <div className="bg-gray-800 p-2 rounded border border-gray-700 text-center">
                    <div className="text-[10px] text-gray-400">Historical win rate</div>
                    <div className={`text-xl font-bold ${!hasTrades ? 'text-gray-500' : winRate > 50 ? 'text-green-500' : 'text-yellow-500'}`}>
                        {hasTrades ? `${winRate.toFixed(1)}%` : '—'}
                    </div>
                </div>
                <div className="bg-gray-800 p-2 rounded border border-gray-700 text-center">
                    <div className="text-[10px] text-gray-400">Trades</div>
                    <div className="text-xl font-bold text-white">{totalTrades}</div>
                </div>
                <div className="bg-gray-800 p-2 rounded border border-gray-700 text-center col-span-2 flex justify-around items-center">
                    <div>
                        <div className="text-[10px] text-gray-400">Net return</div>
                        <div className={`text-sm font-bold font-mono ${!hasTrades ? 'text-gray-500' : netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {hasTrades ? `${netProfit >= 0 ? '+' : ''}${netProfit.toFixed(2)}%` : '—'}
                        </div>
                    </div>
                    <div>
                        <div className="text-[10px] text-gray-400">Profit factor</div>
                        <div className="text-sm font-bold text-blue-400">{hasTrades ? formattedProfitFactor : '—'}</div>
                    </div>
                    <div>
                        <div className="text-[10px] text-gray-400">Max drawdown</div>
                        <div className="text-sm font-bold text-red-300">{hasTrades ? `${maxDrawdown.toFixed(2)}%` : '—'}</div>
                    </div>
                </div>
            </div>

            <div className="bg-gray-800 rounded border border-gray-700 overflow-hidden flex flex-col h-32 shrink-0">
                <div className="bg-gray-850 px-3 py-2 text-xs font-bold border-b border-gray-700 flex justify-between items-center">
                    <span>Simulated trade log</span>
                    <span className="text-[9px] text-gray-500 bg-gray-900 px-2 py-0.5 rounded">Within selected history</span>
                </div>
                <div className="overflow-y-auto custom-scrollbar flex-1">
                    {signal.backtest.trades.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-xs text-gray-500">No simulated trades in this window.</div>
                    ) : (
                        <div className="divide-y divide-gray-700/50">
                            <div className="grid grid-cols-[1fr_auto_1fr_1fr] gap-2 px-2 py-1 text-[8px] text-gray-500">
                                <span>Time</span>
                                <span>Side</span>
                                <span className="text-right">Entry</span>
                                <span className="text-right">P/L</span>
                            </div>
                            {signal.backtest.trades.slice().reverse().map((trade, index) => (
                                <div key={`${trade.time}-${index}`} className="grid grid-cols-[1fr_auto_1fr_1fr] items-center gap-2 text-[10px] p-2 hover:bg-gray-750 transition-colors">
                                    <div className="text-gray-400 font-mono truncate">{trade.time}</div>
                                    <div className={`font-bold flex items-center ${trade.type === 'Buy' ? 'text-green-400' : 'text-red-400'}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${trade.type === 'Buy' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                        {trade.type.toUpperCase()}
                                    </div>
                                    <div className="text-right font-mono text-gray-300">{formatEntryPrice(trade.entryPrice)}</div>
                                    <div className={`text-right font-mono font-bold ${trade.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        {trade.profit >= 0 ? '+' : ''}{trade.profit.toFixed(2)}%
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {(isScanning || bestAlternative) && (
                <div className="bg-gray-800 border border-blue-500/30 rounded-xl p-3 relative overflow-hidden animate-fade-in">
                    <div className="flex items-center gap-2 mb-2">
                        {isScanning ? <RefreshCw size={14} className="animate-spin text-blue-400"/> : <Layers size={14} className="text-blue-400"/>}
                        <span className="text-xs font-bold text-gray-300">
                            {isScanning ? 'Comparing historical strategies…' : 'Historical comparison (in-sample)'}
                        </span>
                    </div>
                    {!isScanning && bestAlternative && (
                        <div className="space-y-2">
                            <p className="text-[10px] text-gray-400 leading-relaxed text-justify">
                                This alternative had a better measured result on the same historical window; the comparison can be overfit and is not a forecast.
                            </p>
                            <div className="flex justify-between items-center bg-gray-900 p-2 rounded border border-gray-700">
                                <div>
                                    <div className="text-[9px] text-gray-500">{bestAlternative.name} win rate</div>
                                    <div className="text-sm font-bold text-white">{bestAlternative.winRate.toFixed(1)}%</div>
                                </div>
                                <div>
                                    <div className="text-[9px] text-gray-500">Net return</div>
                                    <div className="text-sm font-bold text-green-400">{bestAlternative.profit.toFixed(2)}%</div>
                                </div>
                                <ArrowRight size={16} className="text-gray-600"/>
                                <button
                                    onClick={() => onStrategyChange?.(bestAlternative.name)}
                                    className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold py-1.5 px-3 rounded shadow transition-colors flex items-center gap-1"
                                >
                                    <RefreshCw size={10}/> Apply
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {!bestAlternative && !isScanning && (
                <div className={`mt-auto rounded-xl border p-3 bg-gray-900/50 relative overflow-hidden ${analysis.borderColor}`}>
                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-700/50">
                        <BarChart2 size={16} className={analysis.color}/>
                        <span className={`text-xs font-bold ${analysis.color}`}>{analysis.title}</span>
                    </div>
                    <div className="text-[11px] text-gray-300 leading-relaxed text-right dir-rtl mb-2">
                        {analysis.desc}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-bold bg-gray-800 p-2 rounded text-right justify-end">
                        <span className={analysis.color}>{analysis.status === 'POSITIVE' ? 'Historical only' : analysis.status === 'NEGATIVE' ? 'Review losses' : 'No conclusion'}</span>
                        {analysis.status === 'POSITIVE' ? <CheckCircle2 size={14} className="text-green-500"/> :
                            analysis.status === 'NEGATIVE' ? <XCircle size={14} className="text-red-500"/> :
                                <AlertTriangle size={14} className="text-yellow-500"/>}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BacktestTab;
