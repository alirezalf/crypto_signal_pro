import React, { useMemo } from 'react';
import { AlertTriangle, BrainCircuit, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react';
import { Candle, InternalLearningState, SignalResult, StoredForecast, StrategyType, TimeFrame } from '../types';
import { buildMarketBrief } from '../services/marketBrief';

interface Props {
    symbol: string;
    timeFrame: TimeFrame;
    strategy: StrategyType;
    candles: Candle[];
    signal: SignalResult;
    forecast: StoredForecast | null;
    forecastLoading: boolean;
    learningState: InternalLearningState;
}

const toneClasses = {
    bullish: 'border-emerald-500/20 bg-emerald-500/5',
    bearish: 'border-rose-500/20 bg-rose-500/5',
    neutral: 'border-gray-700 bg-gray-900/60',
    warning: 'border-amber-500/20 bg-amber-500/5'
} as const;

const MarketAnalysisView: React.FC<Props> = ({
    symbol, timeFrame, strategy, candles, signal, forecast, forecastLoading, learningState
}) => {
    const brief = useMemo(
        () => buildMarketBrief(symbol, strategy, timeFrame, candles, signal, forecast, learningState),
        [symbol, timeFrame, strategy, candles, signal, forecast, learningState]
    );
    const tone = brief.bias === 'صعودی'
        ? 'text-emerald-300'
        : brief.bias === 'نزولی'
            ? 'text-rose-300'
            : 'text-amber-200';
    const BiasIcon = brief.bias === 'صعودی'
        ? TrendingUp
        : brief.bias === 'نزولی'
            ? TrendingDown
            : AlertTriangle;

    return (
        <div className="h-full overflow-y-auto bg-[#131722] p-3 text-gray-200" dir="rtl">
            <div className="mx-auto max-w-5xl space-y-3">
                <section className="rounded-xl border border-gray-800 bg-gray-900/80 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <div className="flex items-center gap-2 text-sm font-bold text-white">
                                <BrainCircuit size={17} className="text-violet-400" />
                                تحلیل {symbol} · {timeFrame}
                            </div>
                            <p className="mt-1 text-[10px] text-gray-500">
                                استراتژی {strategy} · بر پایهٔ کندل‌های بسته‌شده و اندیکاتورهای محاسبه‌شده
                            </p>
                        </div>
                        <div className={`flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-xs font-bold ${tone}`}>
                            <BiasIcon size={15} />
                            گرایش {brief.bias} · ریسک {brief.risk}
                        </div>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-gray-300">
                        {brief.primaryScenario}
                    </p>
                    {forecastLoading && (
                        <p className="mt-2 text-[10px] text-gray-500">در حال به‌روزرسانی سناریوی مدل…</p>
                    )}
                </section>

                <section className="rounded-xl border border-gray-800 bg-gray-900/60 p-3">
                    <h2 className="mb-2 text-xs font-bold text-gray-100">شواهد تکنیکال</h2>
                    <div className="grid gap-2 md:grid-cols-2">
                        {brief.evidence.map((item, index) => (
                            <article
                                key={`${item.title}-${index}`}
                                className={`rounded-lg border p-3 ${toneClasses[item.tone]}`}
                            >
                                <h3 className="text-[11px] font-bold text-gray-100">{item.title}</h3>
                                <p className="mt-1 text-[10px] leading-5 text-gray-400">{item.detail}</p>
                            </article>
                        ))}
                    </div>
                    {brief.evidence.length === 0 && (
                        <p className="text-[10px] text-gray-500">برای تحلیل شواهد بیشتری از کندل‌های معتبر لازم است.</p>
                    )}
                </section>

                <section className="grid gap-2 md:grid-cols-3">
                    <div className="rounded-lg border border-gray-800 bg-gray-900/70 p-3">
                        <div className="text-[10px] text-gray-500">حمایت محاسبه‌شده از ۸۰ کندل</div>
                        <div className="mt-1 font-mono text-sm text-emerald-300">
                            {brief.support === null ? '—' : brief.support.toLocaleString(undefined, { maximumFractionDigits: 5 })}
                        </div>
                    </div>
                    <div className="rounded-lg border border-gray-800 bg-gray-900/70 p-3">
                        <div className="text-[10px] text-gray-500">مقاومت محاسبه‌شده از ۸۰ کندل</div>
                        <div className="mt-1 font-mono text-sm text-rose-300">
                            {brief.resistance === null ? '—' : brief.resistance.toLocaleString(undefined, { maximumFractionDigits: 5 })}
                        </div>
                    </div>
                    <div className="rounded-lg border border-gray-800 bg-gray-900/70 p-3">
                        <div className="text-[10px] text-gray-500">یادگیری داخلی · همین ارز/استراتژی/تایم‌فریم</div>
                        <div className="mt-1 text-xs text-gray-200">
                            {brief.learningSampleCount > 0
                                ? `${brief.learningSampleCount} نتیجه · برد ${brief.learningWinRate?.toFixed(1)}٪`
                                : 'هنوز نتیجهٔ ثبت‌شده‌ای نیست'}
                        </div>
                    </div>
                </section>

                <section className="rounded-xl border border-gray-800 bg-gray-900/60 p-3">
                    <h2 className="mb-2 text-xs font-bold text-gray-100">سناریوهای جایگزین</h2>
                    <div className="space-y-2">
                        <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-5 text-emerald-100">
                            {brief.bullishScenario}
                        </p>
                        <p className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[10px] leading-5 text-rose-100">
                            {brief.bearishScenario}
                        </p>
                    </div>
                </section>

                <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[9px] leading-5 text-amber-200/80">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
                    <span>
                        این خلاصه از دادهٔ همین نمودار و مدل محلی ساخته می‌شود؛ پیش‌بینی قطعی یا توصیهٔ خریدوفروش نیست.
                        اگر داده یا اندیکاتوری در دسترس نباشد، به‌جای ساختن مقدار، ناموجود گزارش می‌شود.
                    </span>
                </div>
            </div>
        </div>
    );
};

export default MarketAnalysisView;
