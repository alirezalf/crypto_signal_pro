import React, { useMemo, useState } from 'react';
import { Calculator, Layers } from 'lucide-react';
import SimpleRiskTab from './risk-calculator/SimpleRiskTab';
import DcaRiskTab from './risk-calculator/DcaRiskTab';
import StrategicInsight from './risk-calculator/StrategicInsight';
import TradingPlan from './risk-calculator/TradingPlan';
import { StrategyConfig, TimeFrame, BacktestResult, SignalType } from '../types';
import { calculateNetTargetProfit, calculateRiskPlan } from '../services/riskCalculator';
import { isValidTradeSetup } from '../services/tradeMath';

interface Props {
    config: StrategyConfig;
    signalIsFresh: boolean;
    entryPrice: number;
    stopLoss: number;
    takeProfit1: number;
    takeProfit2: number;
    takeProfit3?: number;
    symbol: string;
    timeFrame?: TimeFrame;
    signalType: SignalType;
    technicalScore?: number;
    backtest?: BacktestResult;
}

const RiskCalculator: React.FC<Props> = ({
    config, signalIsFresh, entryPrice, stopLoss, takeProfit1, takeProfit2, takeProfit3, symbol, timeFrame, signalType, technicalScore, backtest
}) => {
    const [activeTab, setActiveTab] = useState<'SIMPLE' | 'DCA'>('SIMPLE');
    const isLong = signalType.includes('BUY');
    const isShort = signalType.includes('SELL');
    const direction = isLong ? 'LONG' : isShort ? 'SHORT' : null;
    const balance = config.investmentAmount;
    const riskPercent = config.riskPerTradePercent ?? 1;
    const leverage = config.leverage;
    const configuredRiskBudget = Number.isFinite(balance) && balance > 0 &&
        Number.isFinite(riskPercent) && riskPercent > 0
        ? balance * riskPercent / 100
        : null;
    const hasValidTradeSetup = Boolean(
        direction &&
        takeProfit3 !== undefined &&
        isValidTradeSetup({
            type: signalType,
            entryPrice,
            stopLoss,
            takeProfit1,
            takeProfit2,
            takeProfit3
        })
    );
    const formatPrice = (value: number) => {
        if (!Number.isFinite(value) || value <= 0) return '—';
        if (value < 0.0001) return value.toFixed(8);
        if (value < 1) return value.toFixed(5);
        return value.toFixed(2);
    };
    const formatAmount = (value: number | null) =>
        value !== null && Number.isFinite(value) && value > 0
            ? `$${value.toFixed(2)}`
            : 'تنظیم نشده';

    const plan = useMemo(() => {
        if (!direction || !hasValidTradeSetup || takeProfit3 === undefined) return null;
        return calculateRiskPlan({
            balance,
            riskPercent,
            leverage,
            feePercent: config.tradingFees,
            slippagePercent: config.slippage,
            entryPrice,
            stopLoss,
            takeProfit: takeProfit3,
            direction
        });
    }, [
        balance, config.slippage, config.tradingFees, direction, entryPrice, leverage,
        hasValidTradeSetup, riskPercent, stopLoss, takeProfit1, takeProfit2,
        takeProfit3
    ]);

    const spotTargetOutcomes = useMemo(() => {
        if (!plan || direction !== 'LONG' || takeProfit3 === undefined) return [];
        return [
            { label: 'هدف ۱', price: takeProfit1 },
            { label: 'هدف ۲', price: takeProfit2 },
            { label: 'هدف ۳', price: takeProfit3 }
        ].map(target => ({
            ...target,
            netProfit: calculateNetTargetProfit(
                plan.spotUnits,
                entryPrice,
                target.price,
                config.tradingFees,
                config.slippage,
                'LONG'
            )
        }));
    }, [config.slippage, config.tradingFees, direction, entryPrice, plan, takeProfit1, takeProfit2, takeProfit3]);

    if (!plan || !direction || takeProfit3 === undefined) {
        const unavailableReason = !direction
                ? 'سیگنال فعلی جهت خرید یا فروش ندارد. برای محاسبهٔ حجم، ورود، استاپ و اهداف باید یک سیگنال جهت‌دار معتبر وجود داشته باشد. این پیام به موجودی حساب مربوط نیست.'
                : !hasValidTradeSetup
                    ? 'قیمت ورود، استاپ یا اهداف سیگنال معتبر و به‌ترتیب نیستند؛ پلن ریسک تا اصلاح سطوح محاسبه نمی‌شود.'
                    : 'سیگنال معتبر است، اما تنظیمات سرمایه، درصد ریسک، اهرم یا هزینه‌ها اجازهٔ محاسبهٔ پلن را نمی‌دهند؛ تنظیمات ریسک را بررسی کنید.';
        return (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 shadow-lg animate-fade-in">
                <div className="flex items-center gap-2 mb-3 text-gray-300 border-b border-gray-800 pb-2">
                    <Calculator size={18} className="text-blue-500" />
                    <h4 className="font-bold text-sm">Risk scenarios</h4>
                </div>
                <div className="space-y-3 rounded-xl border border-gray-800 bg-gray-800/50 p-4 text-xs text-gray-300" dir="rtl">
                    <p className="leading-relaxed">{unavailableReason}</p>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-gray-700 bg-gray-900/60 p-2">
                            <div className="text-[10px] text-gray-500">موجودی حساب از تنظیمات</div>
                            <div className="mt-1 font-mono font-bold text-white" dir="ltr">
                                {formatAmount(balance)}
                            </div>
                        </div>
                        <div className="rounded-lg border border-gray-700 bg-gray-900/60 p-2">
                            <div className="text-[10px] text-gray-500">بودجهٔ ریسک ({riskPercent}٪)</div>
                            <div className="mt-1 font-mono font-bold text-red-300" dir="ltr">
                                {formatAmount(configuredRiskBudget)}
                            </div>
                        </div>
                    </div>
                    <p className="text-[10px] leading-relaxed text-gray-500">
                        موجودی و درصد ریسک از بخش «مدیریت ریسک و سرمایه» در تنظیمات خوانده می‌شوند. بودجهٔ ریسک سقف زیان هدف‌گذاری‌شده است، نه مبلغی که خودکار وارد معامله شود.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 shadow-lg animate-fade-in flex flex-col h-full">
            <div className="flex items-center justify-between mb-4 text-gray-300 border-b border-gray-800 pb-2">
                <div className="flex items-center gap-2">
                    <Calculator size={18} className="text-blue-500" />
                    <h4 className="font-bold text-sm">Risk scenarios</h4>
                </div>
                <div className="flex gap-1">
                        <button onClick={() => setActiveTab('SIMPLE')} className={`p-1.5 rounded transition-colors ${activeTab === 'SIMPLE' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:bg-gray-800'}`} title="Position sizing">
                            <Calculator size={14}/>
                        </button>
                        <button onClick={() => setActiveTab('DCA')} className={`p-1.5 rounded transition-colors ${activeTab === 'DCA' ? 'bg-purple-600 text-white shadow' : 'text-gray-500 hover:bg-gray-800'}`} title="Hypothetical DCA scenario">
                            <Layers size={14}/>
                        </button>
                </div>
            </div>

            {!signalIsFresh && (
                <div role="status" dir="rtl" className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] leading-relaxed text-amber-200">
                    محاسبه بر اساس سطوح سیگنال موجود انجام شده است، اما دادهٔ نمودار تازه نیست. پیش از هر تصمیم، قیمت و سطوح را دوباره بررسی کنید.
                </div>
            )}

            <div className="flex-1 overflow-y-auto hide-scrollbar space-y-4">
                    {activeTab === 'SIMPLE' ? (
                        <SimpleRiskTab
                            entryPrice={entryPrice}
                            balance={balance}
                            leverage={leverage}
                            riskPercent={riskPercent}
                            feesPercent={config.tradingFees}
                            slippagePercent={config.slippage}
                            plan={plan}
                            formatPrice={formatPrice}
                        />
                    ) : (
                        <DcaRiskTab plan={plan} formatPrice={formatPrice}/>
                    )}

                    <StrategicInsight technicalScore={technicalScore} backtest={backtest}/>

                    <TradingPlan
                        balance={balance}
                        symbol={symbol}
                        timeFrame={timeFrame}
                        isSpotLong={isLong}
                        riskBudget={plan.riskBudget}
                        spotUnits={plan.spotUnits}
                        spotTotalCashRequired={plan.spotInvestment * (1 + (config.tradingFees + config.slippage) / 100)}
                        spotRemainingCash={Math.max(
                            0,
                            balance - plan.spotInvestment * (1 + (config.tradingFees + config.slippage) / 100)
                        )}
                        spotTargetOutcomes={spotTargetOutcomes}
                        leverage={leverage}
                        entryPrice={entryPrice}
                        marginRequired={plan.marginRequired}
                        stopLoss={stopLoss}
                        riskAtStop={plan.riskAtStop}
                        riskPercent={riskPercent}
                        takeProfit={takeProfit3}
                        targetProfit={plan.targetProfit}
                        rewardRiskRatio={plan.rewardRiskRatio}
                        spotInvested={plan.spotInvestment}
                        spotRiskAtStop={plan.spotRiskAtStop}
                        formatPrice={formatPrice}
                    />

                    <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3 text-[10px] text-gray-400 leading-relaxed">
                        These are position-sizing scenarios, not trade recommendations. Capital, leverage, risk, fees, and slippage are read from Settings. No liquidation price is shown because maintenance margin and contract tiers depend on the exchange and market.
                    </div>
            </div>
        </div>
    );
};

export default RiskCalculator;
