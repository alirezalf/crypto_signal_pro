import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SignalResult, Candle, StrategyType, StrategyConfig, StrategyWeights, BacktestResult } from '../../types';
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

export const getHoldoutSampleWarning = (tradeCount: number): string | null => {
    if (tradeCount >= MIN_SAMPLE_TRADES) return null;
    if (tradeCount === 0) {
        return 'در ۳۰٪ پایانی تاریخچه معامله‌ای ثبت نشده است؛ برای این بازه نمی‌توان عملکرد خارج از نمونه را ارزیابی کرد.';
    }
    return `این بخش فقط ${tradeCount} معامله از حداقل ${MIN_SAMPLE_TRADES} معاملهٔ لازم برای نتیجه‌گیری آماری دارد؛ اعداد زیر صرفاً خلاصهٔ همین نمونهٔ کوچک‌اند، نه نشانهٔ قطع بودن API.`;
};

export const getBacktestRevision = (
    coinId: string,
    candles: Candle[],
    config?: StrategyConfig,
    strategy?: StrategyType,
    weights?: StrategyWeights
): string => JSON.stringify({
    coinId,
    closedCandles: candles.slice(0, -1).map(candle => [
        candle.time,
        candle.timestamp,
        candle.open,
        candle.high,
        candle.low,
        candle.close,
        candle.volume,
        candle.dataQuality
    ]),
    config,
    strategy,
    weights: weights ?? null
});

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
    const [holdoutResult, setHoldoutResult] = useState<BacktestResult | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const selectedCandles = useMemo(
        () => candles && config ? getBacktestCandles(candles, config) : [],
        [candles, config]
    );
    const selectedCandlesRef = useRef(selectedCandles);
    selectedCandlesRef.current = selectedCandles;
    const hasUnreliableCandles = selectedCandles.length > 0 && !hasReliableCandleHistory(selectedCandles);
    const backtestRevision = getBacktestRevision(
        coinId,
        selectedCandles,
        config,
        currentStrategy,
        strategyWeights
    );
    const scanInputsRef = useRef({
        config,
        currentStrategy,
        strategyWeights,
        onStrategyChange,
        hasUnreliableCandles,
        totalTrades,
        winRate,
        netProfit
    });
    scanInputsRef.current = {
        config,
        currentStrategy,
        strategyWeights,
        onStrategyChange,
        hasUnreliableCandles,
        totalTrades,
        winRate,
        netProfit
    };

    useEffect(() => {
        const initialInputs = scanInputsRef.current;
        if (
            selectedCandlesRef.current.length < 220 ||
            initialInputs.hasUnreliableCandles ||
            !initialInputs.config ||
            !initialInputs.currentStrategy
        ) {
            setHoldoutResult(null);
            setBestAlternative(null);
            setIsScanning(false);
            return;
        }
        setIsScanning(true);

        const timer = setTimeout(() => {
            const {
                config: currentConfig,
                currentStrategy: activeStrategy,
                strategyWeights: currentWeights,
                onStrategyChange: applyStrategy,
                hasUnreliableCandles: hasInvalidData,
                totalTrades: currentTotalTrades,
                winRate: currentWinRate,
                netProfit: currentNetProfit
            } = scanInputsRef.current;
            const candlesToTest = selectedCandlesRef.current;
            if (
                candlesToTest.length < 220 ||
                hasInvalidData ||
                !currentConfig ||
                !activeStrategy
            ) {
                setHoldoutResult(null);
                setBestAlternative(null);
                setIsScanning(false);
                return;
            }
            const validationStartIndex = Math.floor(candlesToTest.length * 0.7);
            const validation = runBacktest(
                candlesToTest,
                activeStrategy,
                currentConfig,
                currentWeights,
                validationStartIndex
            );
            setHoldoutResult(validation);
            if (
                currentTotalTrades < MIN_SAMPLE_TRADES ||
                (currentWinRate >= 50 && currentNetProfit >= 0) ||
                !applyStrategy
            ) {
                setBestAlternative(null);
                setIsScanning(false);
                return;
            }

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
            const trainingCandles = candlesToTest.slice(0, validationStartIndex);

            for (const strategy of strategies) {
                if (strategy === activeStrategy) continue;
                const trainingResult = runBacktest(
                    trainingCandles,
                    strategy,
                    currentConfig,
                    currentWeights
                );
                if (
                    trainingResult.totalTrades < MIN_SAMPLE_TRADES ||
                    trainingResult.netProfit <= 0 ||
                    trainingResult.profitFactor <= 1
                ) continue;

                const validationResult = runBacktest(
                    candlesToTest,
                    strategy,
                    currentConfig,
                    currentWeights,
                    validationStartIndex
                );
                if (
                    validationResult.totalTrades < MIN_SAMPLE_TRADES ||
                    validationResult.netProfit <= 0 ||
                    validationResult.profitFactor <= 1
                ) continue;

                const score = trainingResult.netProfit / Math.max(trainingResult.maxDrawdown, 1);
                if (score > bestScore) {
                    bestScore = score;
                    best = {
                        name: strategy,
                        winRate: validationResult.winRate,
                        profit: validationResult.netProfit
                    };
                }
            }

            setBestAlternative(best);
            setIsScanning(false);
        }, 100);

        return () => clearTimeout(timer);
    }, [backtestRevision]);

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
        if (selectedCandles.length < 150) {
            return {
                title: 'تاریخچهٔ کافی برای بک‌تست موجود نیست',
                desc: `از منبع داده ${selectedCandles.length} کندل معتبر در بازهٔ انتخاب‌شده دریافت شده است؛ برای اجرای بک‌تست حداقل ۱۵۰ کندل لازم است.`,
                color: 'text-yellow-400',
                borderColor: 'border-yellow-500/40',
                status: 'INSUFFICIENT'
            };
        }
        if (totalTrades < MIN_SAMPLE_TRADES) {
            const requestedCandles = config?.backtestCandles ?? selectedCandles.length;
            const historyAdvice = selectedCandles.length < requestedCandles
                ? `با درخواست ${requestedCandles} کندل، منبع ${selectedCandles.length} کندل برگردانده است؛ محدودیت تاریخچهٔ آن منبع یا جفت‌ارز را بررسی کنید.`
                : selectedCandles.length < 1000
                    ? 'برای بررسی بازهٔ طولانی‌تر، تعداد کندل بک‌تست را در تنظیمات افزایش دهید (حداکثر ۱۰۰۰).'
                    : 'با وجود استفاده از سقف ۱۰۰۰ کندل، تعداد معاملات این استراتژی کم است؛ سیگنال‌های بیشتری نباید به‌صورت مصنوعی ساخته شوند.';
            return {
                title: totalTrades === 0 ? 'در این بازه معامله‌ای پیدا نشد' : 'تعداد معاملات برای نتیجه‌گیری آماری کم است',
                desc: `دادهٔ تاریخی موجود است (${selectedCandles.length} کندل)، اما این استراتژی فقط ${totalTrades} معامله از حداقل ${MIN_SAMPLE_TRADES} معاملهٔ لازم برای ارزیابی آماری ساخته است. این کمبود به معنی قطع بودن API نیست؛ آمار بالا نتیجهٔ همین نمونهٔ محدود است. ${historyAdvice} نتیجه پیش‌بینی آینده نیست.`,
                color: 'text-yellow-400',
                borderColor: 'border-yellow-500/40',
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
    const holdoutSampleWarning = holdoutResult
        ? getHoldoutSampleWarning(holdoutResult.totalTrades)
        : null;

    return (
        <div className="space-y-3 animate-fade-in p-2 flex flex-col h-full overflow-y-auto">
            <div className="text-[9px] text-gray-500 px-1">
                Full-window replay uses the latest {selectedCandles.length} candles; unleveraged notional, next-candle-open entry, conservative stop-first checks, 48-bar maximum hold, and configured fees/slippage. The holdout below uses the later 30%.
            </div>

            {(isScanning || holdoutResult) && (
                <div className="shrink-0 rounded border border-violet-500/30 bg-violet-500/5 p-2">
                    <div className="mb-1 text-[10px] font-bold text-violet-300">
                        Walk-forward holdout · final 30% of candles
                    </div>
                    {isScanning && !holdoutResult ? (
                        <div className="text-[10px] text-gray-400">Evaluating closed-candle signals…</div>
                    ) : holdoutResult ? (
                        <>
                            <div className="grid grid-cols-4 gap-2 text-[9px] text-gray-400">
                                <span>{holdoutResult.totalTrades} trades</span>
                                <span>{holdoutResult.winRate.toFixed(1)}% wins</span>
                                <span className={holdoutResult.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                    {holdoutResult.netProfit >= 0 ? '+' : ''}{holdoutResult.netProfit.toFixed(2)}% net
                                </span>
                                <span>{holdoutResult.maxDrawdown.toFixed(2)}% drawdown</span>
                            </div>
                            {holdoutSampleWarning && (
                                <div role="status" className="mt-2 border-t border-violet-500/20 pt-2 text-[10px] leading-relaxed text-amber-200">
                                    {holdoutSampleWarning}
                                </div>
                            )}
                        </>
                    ) : null}
                </div>
            )}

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
                            {isScanning ? 'Running walk-forward strategy validation…' : 'Walk-forward holdout (out-of-sample)'}
                        </span>
                    </div>
                    {!isScanning && bestAlternative && (
                        <div className="space-y-2">
                            <p className="text-[10px] text-gray-400 leading-relaxed text-justify">
                                Strategy selection uses the first 70% of candles; these results use the later 30%. A small holdout can still be noisy and is not a forecast.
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
