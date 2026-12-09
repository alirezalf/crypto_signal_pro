import React from 'react';
import { Coins, Shield, TrendingUp } from 'lucide-react';

interface SpotTargetOutcome {
    label: string;
    price: number;
    netProfit: number | null;
}

interface Props {
    balance: number;
    symbol: string;
    timeFrame?: string;
    isSpotLong: boolean;
    riskBudget: number;
    spotInvested: number;
    spotUnits: number;
    spotTotalCashRequired: number;
    spotRemainingCash: number;
    spotRiskAtStop: number;
    spotTargetOutcomes: SpotTargetOutcome[];
    leverage: number;
    entryPrice: number;
    marginRequired: number;
    stopLoss: number;
    riskAtStop: number;
    riskPercent: number;
    takeProfit: number;
    targetProfit: number;
    rewardRiskRatio: number;
    formatPrice: (val: number) => string;
}

const TradingPlan: React.FC<Props> = ({
    balance, symbol, timeFrame, isSpotLong, riskBudget, spotInvested, spotUnits,
    spotTotalCashRequired, spotRemainingCash, spotRiskAtStop, spotTargetOutcomes,
    leverage, entryPrice, marginRequired, stopLoss, riskAtStop, riskPercent,
    takeProfit, targetProfit, rewardRiskRatio, formatPrice
}) => {
    const asset = symbol.replace(/USDT$/, '');
    const thirdTargetProfit = spotTargetOutcomes[2]?.netProfit;
    const spotRewardRiskRatio = thirdTargetProfit !== null && thirdTargetProfit !== undefined && spotRiskAtStop > 0
        ? thirdTargetProfit / spotRiskAtStop
        : null;

    const formatResult = (value: number | null) => {
        if (value === null || !Number.isFinite(value)) return '—';
        const sign = value > 0 ? '+' : value < 0 ? '−' : '';
        return `${sign}$${Math.abs(value).toFixed(2)}`;
    };

    return (
        <div className="space-y-3">
            <section className="overflow-hidden rounded-xl border border-emerald-500/25 bg-gray-900 shadow-sm">
                <header className="flex items-center justify-between border-b border-emerald-500/15 bg-emerald-500/5 px-3 py-2">
                    <div className="flex items-center gap-2">
                        <Coins size={15} className="text-emerald-400" />
                        <div>
                            <h4 className="text-xs font-bold text-white">پلن محاسباتی اسپات</h4>
                            <p className="mt-0.5 text-[9px] text-gray-400">{asset} · تایم‌فریم تحلیل: {timeFrame ?? '—'}</p>
                        </div>
                    </div>
                    <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-300">
                        بدون اهرم
                    </span>
                </header>

                {isSpotLong ? (
                    <div className="space-y-3 p-3" dir="rtl">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-lg border border-gray-700/70 bg-gray-800/60 p-2">
                                <div className="text-[9px] text-gray-400">ارزش سفارش خرید</div>
                                <div className="mt-1 font-mono text-sm font-bold text-white" dir="ltr">${spotInvested.toFixed(2)}</div>
                            </div>
                            <div className="rounded-lg border border-gray-700/70 bg-gray-800/60 p-2">
                                <div className="text-[9px] text-gray-400">مقدار تقریبی دارایی</div>
                                <div className="mt-1 font-mono text-sm font-bold text-white" dir="ltr">
                                    {spotUnits.toLocaleString('en-US', { maximumFractionDigits: 6 })} {asset}
                                </div>
                            </div>
                            <div className="rounded-lg border border-blue-500/15 bg-blue-500/5 p-2">
                                <div className="text-[9px] text-gray-400">قیمت ورودِ مبنای محاسبه</div>
                                <div className="mt-1 font-mono font-bold text-blue-200" dir="ltr">${formatPrice(entryPrice)}</div>
                            </div>
                            <div className="rounded-lg border border-red-500/15 bg-red-500/5 p-2">
                                <div className="text-[9px] text-gray-400">حداکثر زیان برآوردی در استاپ</div>
                                <div className="mt-1 font-mono font-bold text-red-300" dir="ltr">−${spotRiskAtStop.toFixed(2)}</div>
                            </div>
                        </div>

                        <div className="rounded-lg border border-gray-700/70">
                            <div className="grid grid-cols-[0.8fr_1fr_1fr] gap-1 border-b border-gray-700 bg-gray-800/70 px-2 py-1.5 text-[9px] text-gray-400">
                                <span>مرحله</span>
                                <span className="text-center">قیمت</span>
                                <span className="text-left">نتیجهٔ خالص*</span>
                            </div>
                            <div className="divide-y divide-gray-800">
                                <div className="grid grid-cols-[0.8fr_1fr_1fr] items-center gap-1 px-2 py-2 text-[10px]">
                                    <span className="font-semibold text-red-300">استاپ</span>
                                    <span className="text-center font-mono text-gray-200" dir="ltr">${formatPrice(stopLoss)}</span>
                                    <span className="text-left font-mono text-red-300" dir="ltr">{formatResult(-spotRiskAtStop)}</span>
                                </div>
                                {spotTargetOutcomes.map(target => (
                                    <div key={target.label} className="grid grid-cols-[0.8fr_1fr_1fr] items-center gap-1 px-2 py-2 text-[10px]">
                                        <span className="font-semibold text-emerald-300">{target.label}</span>
                                        <span className="text-center font-mono text-gray-200" dir="ltr">${formatPrice(target.price)}</span>
                                        <span className={`text-left font-mono ${target.netProfit !== null && target.netProfit < 0 ? 'text-red-300' : 'text-emerald-300'}`} dir="ltr">
                                            {formatResult(target.netProfit)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-between gap-2 text-[9px] text-gray-400">
                            <span>موجودی مبنا: <b className="font-mono text-gray-200" dir="ltr">${balance.toFixed(2)}</b></span>
                            <span>بودجهٔ ریسک ({riskPercent}%): <b className="font-mono text-red-300" dir="ltr">${riskBudget.toFixed(2)}</b></span>
                            {spotRewardRiskRatio !== null && (
                                <span>ریسک به بازده تا هدف ۳: <b className="font-mono text-gray-200" dir="ltr">1:{spotRewardRiskRatio.toFixed(2)}</b></span>
                            )}
                        </div>
                        <div className="rounded-md bg-gray-800/70 px-2 py-1.5 text-[9px] leading-relaxed text-gray-400">
                            کل وجه لازم با برآورد هزینهٔ ورود: <b className="font-mono text-gray-200" dir="ltr">${spotTotalCashRequired.toFixed(2)}</b>
                            <span className="mx-1">·</span>
                            ماندهٔ تقریبی: <b className="font-mono text-gray-200" dir="ltr">${spotRemainingCash.toFixed(2)}</b>
                        </div>
                        <p className="text-[9px] leading-relaxed text-gray-500">
                            * نتیجهٔ هر هدف با فرض فروش کامل مقدار خریداری‌شده در همان قیمت است؛ هدف‌ها خروج‌های جایگزین‌اند، نه فروش پله‌ای. کارمزد و لغزشِ تنظیم‌شده لحاظ شده‌اند. تایم‌فریم، مبنای تحلیل است و مدت نگهداری را تضمین نمی‌کند.
                        </p>
                    </div>
                ) : (
                    <div className="m-3 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3 text-[10px] leading-relaxed text-yellow-200" dir="rtl">
                        سیگنال فعلی فروش است؛ این بخش برای خرید نقدی اسپات، مقدار ورود یا سود هدف محاسبه نمی‌کند. برای اسپات، منتظر سیگنال خرید معتبر بمانید.
                    </div>
                )}
            </section>

            <details className="group rounded-xl border border-gray-700 bg-gray-800/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-[10px] text-gray-300">
                    <span className="flex items-center gap-1.5 font-semibold">
                        <TrendingUp size={12} className="text-purple-300" />
                        مقایسهٔ سناریوی اهرمی ({leverage}x)
                    </span>
                    <span className="text-gray-500 transition-transform group-open:rotate-180">⌄</span>
                </summary>
                <div className="space-y-2 border-t border-gray-700 px-3 py-2 text-[10px]" dir="rtl">
                    <div className="flex justify-between"><span className="text-gray-400">ورود</span><b className="font-mono text-gray-200" dir="ltr">${formatPrice(entryPrice)}</b></div>
                    <div className="flex justify-between"><span className="text-gray-400">استاپ</span><b className="font-mono text-red-300" dir="ltr">${formatPrice(stopLoss)}</b></div>
                    <div className="flex justify-between"><span className="text-gray-400">هدف نهایی (TP3)</span><b className="font-mono text-emerald-300" dir="ltr">${formatPrice(takeProfit)}</b></div>
                    <div className="flex justify-between"><span className="text-gray-400">وجه تضمین تخمینی</span><b className="font-mono text-gray-200" dir="ltr">${marginRequired.toFixed(2)}</b></div>
                    <div className="flex justify-between"><span className="text-gray-400">زیان برآوردی در استاپ</span><b className="font-mono text-red-300" dir="ltr">−${riskAtStop.toFixed(2)} ({riskPercent}%)</b></div>
                    <div className="flex justify-between"><span className="text-gray-400">سود خالص در TP3</span><b className="font-mono text-emerald-300" dir="ltr">+${targetProfit.toFixed(2)} · R/R {rewardRiskRatio.toFixed(2)}</b></div>
                    <p className="text-[9px] leading-relaxed text-gray-500">
                        این مقایسه برای معاملات اهرمی است و با پلن اسپاتِ بالا فرق دارد؛ هزینه‌های تأمین مالی و الزامات صرافی در آن محاسبه نشده‌اند.
                    </p>
                </div>
            </details>

            <div className="flex items-start gap-2 rounded-lg border border-gray-700/70 bg-gray-800/40 p-2 text-[9px] leading-relaxed text-gray-500" dir="rtl">
                <Shield size={12} className="mt-0.5 shrink-0 text-gray-400" />
                این اعداد سناریوی محاسباتی بر اساس سیگنال، موجودی و تنظیمات فعلی‌اند؛ تضمین یا توصیهٔ خرید نیستند. قیمت واقعی اجرا، لغزش و کارمزد صرافی می‌تواند نتیجه را تغییر دهد.
            </div>
        </div>
    );
};

export default TradingPlan;
