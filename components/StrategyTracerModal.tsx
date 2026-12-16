import React, { useMemo } from 'react';
import { AlertTriangle, BrainCircuit, CheckCircle2, Database, Send, X } from 'lucide-react';
import {
    Candle,
    Coin,
    SignalResult,
    SignalType,
    StrategyConfig,
    StrategyType,
    StrategyWeights,
    TimeFrame
} from '../types';
import { analyzeReasonType } from '../services/analysisReasons';
import { getSignalTypeFromScore } from '../services/marketAnalyzer';
import { evaluateStrategy } from '../services/strategyAnalysis';
import { STRATEGY_MODULES } from '../services/strategies';
import { StrategyTraceModule } from '../services/strategies/types';
import { isValidTradeSetup } from '../services/tradeMath';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    coin: Coin | null;
    activeSignal: SignalResult | undefined;
    strategyType: StrategyType;
    timeFrame: TimeFrame;
    candles: Candle[];
    config: StrategyConfig;
    strategyWeights: StrategyWeights;
    apiName?: string;
    onPublishSignal?: (signal: SignalResult) => void;
}

const moduleLabels: Record<StrategyTraceModule, string> = {
    trend: 'روند (SuperTrend)',
    momentum: 'مومنتوم (RSI)',
    macro: 'شتاب (MACD)',
    action: 'رفتار قیمت',
    smc: 'ساختار پول هوشمند (SMC)',
    volatility: 'نوسان (Bollinger)',
    strategy: 'استراتژی انتخاب‌شده'
};

const regimeLabels = {
    'strong-trend': 'روند قوی (ADX ≥ 30)',
    'weak-trend': 'روند ضعیف (20 ≤ ADX < 30)',
    range: 'بازار رنج (ADX < 20)'
} as const;

const excludedModuleText = (module: StrategyTraceModule): string => {
    if (module === 'macro') return 'در این رژیم، MACD فقط وقتی وارد امتیاز می‌شود که با SuperTrend هم‌جهت باشد.';
    if (module === 'momentum') return 'RSI در این رژیم به‌دلیل مخالفت با روند و نداشتن واگرایی وارد امتیاز نشده است.';
    if (module === 'smc') return 'در این رژیم، SMC فقط وقتی وارد امتیاز می‌شود که با SuperTrend هم‌جهت باشد.';
    return 'این مؤلفه در محاسبهٔ این سیگنال وارد نشده است.';
};

const formatScore = (value: number): string =>
    `${value > 0 ? '+' : ''}${Number.isFinite(value) ? value.toFixed(2) : '—'}`;

const formatPrice = (value: number): string =>
    value < 1 ? value.toPrecision(6) : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

const StrategyTracerModal: React.FC<Props> = ({
    isOpen,
    onClose,
    coin,
    activeSignal,
    strategyType,
    timeFrame,
    candles,
    config,
    strategyWeights,
    apiName,
    onPublishSignal
}) => {
    const requiredCandles = Math.max(50, STRATEGY_MODULES[strategyType]?.minimumCandles ?? 50);
    const hasUnreliableCandles = candles.some(candle => candle.dataQuality);
    const analysisReady = candles.length >= requiredCandles && !hasUnreliableCandles;
    const evaluation = useMemo(
        () => isOpen && analysisReady
            ? evaluateStrategy(candles, config, strategyType, strategyWeights)
            : null,
        [isOpen, analysisReady, candles, config, strategyType, strategyWeights]
    );

    if (!isOpen || !coin) return null;

    const lastCandle = candles.at(-1);
    const computedSignalType = evaluation ? getSignalTypeFromScore(evaluation.score) : null;
    const signalMismatch = !!activeSignal && !!computedSignalType && activeSignal.type !== computedSignalType;
    const publishableSignal = activeSignal && isValidTradeSetup(activeSignal) ? activeSignal : null;
    const reasons = activeSignal?.reason ?? [];

    return (
        <div
            className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 p-3 backdrop-blur-md"
            dir="rtl"
            onClick={onClose}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="strategy-tracer-title"
                className="flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-gray-800 bg-gray-950 shadow-2xl"
                onClick={event => event.stopPropagation()}
            >
                <header className="flex shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900/90 p-4">
                    <div className="flex items-center gap-3">
                        <BrainCircuit size={22} className="text-blue-400" />
                        <div>
                            <h2 id="strategy-tracer-title" className="text-lg font-extrabold text-red-400 md:text-xl">
                                ردیاب دقیق منطق استراتژی
                            </h2>
                            <p className="text-[10px] text-gray-400">
                                {coin.symbol} · {strategyType} · {timeFrame} · محاسبه از همان کندل‌ها و تنظیمات سیگنال
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="بستن ردیاب"
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-800 hover:text-white"
                    >
                        <X size={18} />
                    </button>
                </header>

                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 md:p-5">
                    <section className="rounded-xl border border-gray-800 bg-gray-900/70 p-3">
                        <div className="mb-2 flex items-center gap-2 text-xs font-bold text-gray-200">
                            <Database size={14} className="text-blue-400" />
                            ورودی محاسبه
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-400 md:grid-cols-4">
                            <div>منبع: <span className="text-gray-200">{apiName || 'ثبت نشده'}</span></div>
                            <div>تعداد کندل: <span className="font-mono text-gray-200">{candles.length} / {requiredCandles} حداقل</span></div>
                            <div>زمان آخرین کندل: <span className="text-gray-200">
                                {lastCandle ? new Date(lastCandle.timestamp).toLocaleString() : 'در دسترس نیست'}
                            </span></div>
                            <div>قیمت بسته‌شدن آخرین کندل: <span className="font-mono text-gray-200">
                                {lastCandle && Number.isFinite(lastCandle.close) ? `$${formatPrice(lastCandle.close)}` : '—'}
                            </span></div>
                        </div>
                    </section>

                    {!analysisReady && (
                        <div role="alert" className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-5 text-amber-200">
                            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                            {hasUnreliableCandles
                                ? 'حداقل یک کندل تخمینی یا شبیه‌سازی‌شده است؛ موتور اصلی تحلیل را غیرفعال می‌کند و ردیاب هم امتیاز جایگزین نمی‌سازد.'
                                : `برای اجرای ${strategyType} دست‌کم ${requiredCandles} کندل لازم است؛ با ${candles.length} کندل، امتیاز قابل بازسازی نیست.`}
                        </div>
                    )}

                    {evaluation && (
                        <>
                            <section className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <div className="text-[10px] text-gray-400">سیگنال ثبت‌شده</div>
                                        <div className={`mt-1 text-sm font-black ${
                                            activeSignal?.type.includes('SELL') ? 'text-rose-400'
                                                : activeSignal?.type.includes('BUY') ? 'text-emerald-400' : 'text-gray-300'
                                        }`}>
                                            {activeSignal?.type ?? 'ناموجود'}
                                            {activeSignal && <span className="mr-2 text-[10px] font-normal text-gray-400">
                                                امتیاز نمایشی: {activeSignal.technicalScore} (قدر مطلق)
                                            </span>}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-[10px] text-gray-400">امتیاز علامت‌دار بازسازی‌شده</div>
                                        <div className={`mt-1 font-mono text-lg font-black ${
                                            evaluation.score < 0 ? 'text-rose-400'
                                                : evaluation.score > 0 ? 'text-emerald-400' : 'text-gray-300'
                                        }`}>
                                            {formatScore(evaluation.score)} <span className="text-xs">→ {computedSignalType}</span>
                                        </div>
                                    </div>
                                    {evaluation.trace.regime && (
                                        <div className="rounded bg-gray-950 px-2 py-1 text-[10px] text-amber-200">
                                            رژیم HYBRID: {regimeLabels[evaluation.trace.regime]}
                                        </div>
                                    )}
                                </div>
                                <div className="mt-3 border-t border-gray-800 pt-2 text-[10px] leading-5 text-gray-400">
                                    آستانه‌ها: امتیاز ≥ 80 خرید قوی؛ ≥ 30 خرید؛ ≤ −30 فروش؛ ≤ −80 فروش قوی؛ بین −30 و 30 خنثی.
                                    بنابراین شمارش شواهد، رأی‌گیری نیست؛ نوع سیگنال از امتیاز نهایی تعیین می‌شود.
                                </div>
                            </section>

                            {signalMismatch && (
                                <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-[11px] leading-5 text-rose-200">
                                    نتیجهٔ بازسازی‌شده ({computedSignalType}) با سیگنال ثبت‌شده ({activeSignal?.type}) تفاوت دارد.
                                    ورودی‌ها یا زمان به‌روزرسانی تغییر کرده‌اند؛ به همین دلیل ردیاب نتیجهٔ مستقل را پنهان نمی‌کند.
                                </div>
                            )}

                            <section className="overflow-hidden rounded-xl border border-gray-800">
                                <div className="border-b border-gray-800 bg-gray-900 px-3 py-2 text-xs font-bold text-gray-200">
                                    سهم واقعی مؤلفه‌ها در امتیاز استراتژی
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[620px] text-right text-[10px]">
                                        <thead className="bg-gray-900/70 text-gray-500">
                                            <tr>
                                                <th className="px-3 py-2">ماژول</th>
                                                <th className="px-3 py-2">امتیاز خام</th>
                                                <th className="px-3 py-2">وزن × رژیم</th>
                                                <th className="px-3 py-2">سهم در جمع</th>
                                                <th className="px-3 py-2">وضعیت / توضیح</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {evaluation.trace.components.map((component, index) => {
                                                const reasonText = component.included && component.explanation
                                                    ? analyzeReasonType(component.explanation, activeSignal?.type ?? SignalType.NEUTRAL).fa
                                                    : null;
                                                return (
                                                    <tr key={`${component.module}-${index}`} className="border-t border-gray-800 text-gray-300">
                                                        <td className="whitespace-nowrap px-3 py-2 font-semibold">{moduleLabels[component.module]}</td>
                                                        <td className="whitespace-nowrap px-3 py-2 font-mono">{formatScore(component.score)}</td>
                                                        <td className="whitespace-nowrap px-3 py-2 font-mono">
                                                            {component.configuredWeight.toFixed(2)} × {component.regimeMultiplier.toFixed(2)}
                                                        </td>
                                                        <td className={`whitespace-nowrap px-3 py-2 font-mono font-bold ${
                                                            component.contribution < 0 ? 'text-rose-400'
                                                                : component.contribution > 0 ? 'text-emerald-400' : 'text-gray-500'
                                                        }`}>{formatScore(component.contribution)}</td>
                                                        <td className="px-3 py-2 leading-5">
                                                            {component.included
                                                                ? reasonText || 'در محاسبه وارد شده است.'
                                                                : excludedModuleText(component.module)}
                                                            {!component.included && <span className="mr-1 text-gray-500">(سهم صفر)</span>}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="border-t border-gray-800 bg-gray-900/50 px-3 py-2 text-[10px] text-gray-400">
                                    جمع پایهٔ مؤلفه‌ها: <span className="font-mono text-gray-200">{formatScore(evaluation.trace.baseScore)}</span>
                                </div>
                            </section>

                            {evaluation.trace.adjustments.length > 0 && (
                                <section className="rounded-xl border border-gray-800 bg-gray-900/50 p-3">
                                    <h3 className="mb-2 text-[11px] font-bold text-gray-200">تعدیل‌های بعد از جمع مؤلفه‌ها</h3>
                                    <div className="space-y-1.5">
                                        {evaluation.trace.adjustments.map((adjustment, index) => (
                                            <div key={`${adjustment.label}-${index}`} className="flex flex-wrap justify-between gap-2 text-[10px]">
                                                <span className="text-gray-400">{adjustment.label}</span>
                                                <span className="font-mono text-gray-200">
                                                    {formatScore(adjustment.scoreBefore)} → {formatScore(adjustment.scoreAfter)}
                                                    {adjustment.factor !== undefined && ` · ضریب ${adjustment.factor.toFixed(2)}`}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </>
                    )}

                    {reasons.length > 0 && (
                        <details className="rounded-xl border border-gray-800 bg-gray-900/50 p-3">
                            <summary className="cursor-pointer text-[11px] font-bold text-gray-300">
                                شواهد توضیحی همهٔ اندیکاتورها ({reasons.length}) — این فهرست رأی یا سهم وزنی نیست
                            </summary>
                            <ul className="mt-2 space-y-1.5">
                                {reasons.map((reason, index) => (
                                    <li key={`${reason}-${index}`} className="text-[10px] leading-5 text-gray-400">
                                        {analyzeReasonType(reason, activeSignal?.type ?? SignalType.NEUTRAL).fa}
                                    </li>
                                ))}
                            </ul>
                        </details>
                    )}

                    {activeSignal && isValidTradeSetup(activeSignal) && (
                        <section className="grid grid-cols-2 gap-2 rounded-xl border border-gray-800 bg-gray-900/50 p-3 text-[10px] md:grid-cols-4">
                            <div className="text-gray-400">ورود <strong className="font-mono text-gray-100">${formatPrice(activeSignal.entryPrice)}</strong></div>
                            <div className="text-gray-400">حد ضرر <strong className="font-mono text-rose-300">${formatPrice(activeSignal.stopLoss)}</strong></div>
                            <div className="text-gray-400">هدف ۱ <strong className="font-mono text-emerald-300">${formatPrice(activeSignal.takeProfit1)}</strong></div>
                            <div className="text-gray-400">وین‌ریت بک‌تست <strong className="font-mono text-gray-100">{activeSignal.backtest.winRate.toFixed(1)}%</strong></div>
                        </section>
                    )}
                </div>

                <footer className="flex shrink-0 justify-end gap-2 border-t border-gray-800 bg-gray-900/80 p-3">
                    {publishableSignal && onPublishSignal && (
                        <button
                            type="button"
                            onClick={() => onPublishSignal(publishableSignal)}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
                        >
                            <Send size={14} /> انتشار سیگنال معتبر
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-700 px-4 py-2 text-xs text-gray-300 hover:bg-gray-800"
                    >
                        بستن
                    </button>
                </footer>
            </section>
        </div>
    );
};

export default StrategyTracerModal;
