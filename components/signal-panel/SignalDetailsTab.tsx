
import React from 'react';
import { Search, ArrowRight, Send, HelpCircle, CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { SignalResult, SignalType, StrategyType } from '../../types';
import { isValidTradeSetup } from '../../services/tradeMath';
import { analyzeReasonType } from '../../services/analysisReasons';
import { MarketCandidate } from '../../hooks/useMarketAnalysis';

interface Props {
    signal: SignalResult;
    currentCoinId: string;
    updatedAt: number;
    priceSource: 'history' | 'websocket';
    hasReliableData: boolean;
    strategyType: StrategyType;
    potentialCandidates: MarketCandidate[];
    onOpenChart?: (coinId: string) => void;
    formatCurrency: (val: number) => string;
    setShowPreview: (val: boolean) => void;
    onOpenGuide?: (term: string) => void;
}

const SignalDetailsTab: React.FC<Props> = ({ 
    signal, currentCoinId, updatedAt, priceSource, hasReliableData, strategyType, potentialCandidates, onOpenChart, formatCurrency, setShowPreview, onOpenGuide 
}) => {
    const isBullish = signal.type.includes('BUY');
    const isBearish = signal.type.includes('SELL');
    const directionLabel = isBullish
        ? signal.type === SignalType.STRONG_BUY ? 'خرید قوی' : 'خرید'
        : isBearish
            ? signal.type === SignalType.STRONG_SELL ? 'فروش قوی' : 'فروش'
            : 'خنثی';
    const alignmentLabel = isBullish ? 'همسو با خرید' : isBearish ? 'همسو با فروش' : 'همسو';
    const oppositionLabel = isBullish ? 'مخالف خرید' : isBearish ? 'مخالف فروش' : 'مخالف جهت';
    const alignmentTextClass = isBearish ? 'text-rose-400' : isBullish ? 'text-emerald-400' : 'text-blue-300';
    const alignmentBackgroundClass = isBearish ? 'bg-rose-500/10' : isBullish ? 'bg-green-500/10' : 'bg-blue-500/10';
    const hasValidSetup = isValidTradeSetup(signal);
    const hasFreshData = hasReliableData && updatedAt > 0 && Date.now() - updatedAt <= 120_000;
    const canPublish = hasValidSetup && hasFreshData;
    const otherCandidates = potentialCandidates.filter(candidate => candidate.coinId !== currentCoinId);

    const processedReasons = signal.reason
        .filter((reason, index, reasons) => reasons.indexOf(reason) === index)
        .map(reason => ({ source: reason, ...analyzeReasonType(reason, signal.type) }));
    const confirmations = processedReasons.filter(reason => reason.category === 'confirmation');
    const oppositions = processedReasons.filter(reason => reason.category === 'opposition');
    const warnings = processedReasons.filter(reason => reason.category === 'warning');
    const information = processedReasons.filter(reason => reason.category === 'info');
    const hasConflictingEvidence = (isBullish || isBearish) && oppositions.length > 0;

    return (
        <div className="space-y-3 animate-fade-in p-2">
            
            {/* Scanner Suggestions List */}
            {otherCandidates.length > 0 && (
                <div className="bg-gray-800/50 rounded-lg p-2 border border-gray-700 mb-3">
                    <div className="text-[10px] font-bold text-gray-400 mb-2 flex items-center gap-1">
                        <Search size={10}/> فرصت‌های دیگر (پیشنهاد اسکنر)
                    </div>
                    <div className="space-y-1">
                        {otherCandidates.map(cand => (
                            <div 
                              key={cand.coinId} 
                              onClick={() => onOpenChart && onOpenChart(cand.coinId)}
                              className="flex justify-between items-center bg-gray-900 p-1.5 rounded cursor-pointer hover:bg-gray-800 transition-colors border border-gray-800 hover:border-gray-600"
                            >
                                <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-bold ${cand.type === 'Buy' ? 'text-green-400' : 'text-red-400'}`}>{cand.symbol}</span>
                                    <span className="text-[9px] text-gray-500">
                                        {analyzeReasonType(cand.reason, cand.type === 'Buy' ? SignalType.BUY : SignalType.SELL).fa}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[9px] font-mono bg-gray-800 px-1 rounded text-white">{cand.score}</span>
                                    <ArrowRight size={10} className="text-gray-500"/>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Signal Header */}
            <div className={`p-4 rounded-lg border flex flex-col items-center justify-center text-center ${isBullish ? 'bg-green-500/10 border-green-500/30' : isBearish ? 'bg-red-500/10 border-red-500/30' : 'bg-gray-800 border-gray-700'}`}>
                <div className={`text-lg font-black tracking-wider ${isBullish ? 'text-green-500' : isBearish ? 'text-red-500' : 'text-gray-400'}`}>
                    {signal.type.replace('_', ' ')}
                </div>
                <div className="text-xs text-gray-400 mt-1">استراتژی فعال: {strategyType}</div>
                <div className={`text-[9px] mt-1 ${hasFreshData ? 'text-gray-500' : 'text-yellow-400'}`}>
                    {hasFreshData
                        ? `Data ${priceSource === 'websocket' ? 'stream' : 'snapshot'} updated ${new Date(updatedAt).toLocaleTimeString()}`
                        : hasReliableData
                            ? 'Market data is stale or unavailable'
                            : 'Reliable market data unavailable; signal publishing disabled'}
                </div>
            </div>

            {/* Entry/Exit Info */}
            {hasValidSetup ? (
            <div className="bg-gray-800 rounded border border-gray-700 p-3 space-y-2 text-xs" dir="ltr">
                <div className="flex justify-between">
                    <span className="text-gray-400">Entry Price</span>
                    <span className="font-mono font-bold text-white">${formatCurrency(signal.entryPrice)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Stop Loss</span>
                    <span className="font-mono font-bold text-red-400">${formatCurrency(signal.stopLoss)}</span>
                </div>
                <div className="h-px bg-gray-700 my-2"></div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Take Profit 1</span>
                    <span className="font-mono font-bold text-green-400">${formatCurrency(signal.takeProfit1)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Take Profit 2</span>
                    <span className="font-mono font-bold text-green-400">${formatCurrency(signal.takeProfit2)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Take Profit 3</span>
                    <span className="font-mono font-bold text-green-400">${formatCurrency(signal.takeProfit3)}</span>
                </div>
            </div>
            ) : (
                <div className="bg-gray-800/70 rounded-lg border border-gray-700 p-3 text-xs text-gray-400">
                    No valid entry, stop, and target levels are available. Wait for a directional signal based on verified candle data.
                </div>
            )}

            {/* COMPLETE ANALYSIS REASONS (PROS & CONS) */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-3 relative group overflow-hidden">
                <button 
                    onClick={() => onOpenGuide && onOpenGuide('Analysis Reasons')}
                    className="absolute top-3 left-3 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <HelpCircle size={14} />
                </button>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-700/50">
                    <CheckCircle2 size={16} className="text-blue-500"/>
                    <span className="text-xs font-bold text-gray-200">شواهد و دلایل تحلیل ({processedReasons.length})</span>
                </div>
                <div className={`mb-2 rounded border px-2 py-1.5 text-[10px] ${isBearish ? 'border-rose-500/30 bg-rose-500/10 text-rose-300' : isBullish ? 'border-green-500/30 bg-green-500/10 text-green-300' : 'border-gray-700 bg-gray-900/60 text-gray-300'}`}>
                    خروجی استراتژی فعال ({strategyType}): <strong>{directionLabel}</strong>
                </div>
                <div className="grid grid-cols-2 gap-1.5 mb-3 text-[9px] font-semibold">
                    <span className={`rounded px-2 py-1 ${alignmentBackgroundClass} ${alignmentTextClass}`}>{alignmentLabel}: {confirmations.length}</span>
                    <span className="rounded bg-orange-500/10 px-2 py-1 text-orange-300">{oppositionLabel}: {oppositions.length}</span>
                    <span className="rounded bg-red-500/10 px-2 py-1 text-red-300">هشدار/عدم‌تأیید: {warnings.length}</span>
                    <span className="rounded bg-blue-500/10 px-2 py-1 text-blue-300">خنثی/اطلاعات: {information.length}</span>
                </div>

                {hasConflictingEvidence && (
                    <div role="status" className="mb-3 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] leading-5 text-amber-200">
                        شواهد متعارض‌اند: {oppositions.length} مورد {oppositionLabel} در برابر {confirmations.length} مورد {alignmentLabel}.
                        این موارد مخالف، سیگنال خرید/فروش جداگانه نیستند؛ خروجی همچنان متعلق به استراتژی فعال است و شمارش شواهد احتمال موفقیت را نشان نمی‌دهد.
                    </div>
                )}

                <div className="space-y-1.5 mb-3">
                    <div className={`text-[10px] font-bold ${alignmentTextClass}`}>شواهد همسو با جهت فعلی ({confirmations.length})</div>
                    {confirmations.map((reason, index) => (
                        <div key={`${reason.source}-${index}`} className="flex items-start gap-2 p-1 rounded">
                            <CheckCircle2 size={12} className={`${alignmentTextClass} mt-0.5 shrink-0`}/>
                            <span className="text-[11px] text-gray-300 leading-tight">{reason.fa}</span>
                        </div>
                    ))}
                    {confirmations.length === 0 && <span className="text-[10px] text-gray-500">شاهد هم‌جهت مشخصی ثبت نشده است.</span>}
                </div>

                {oppositions.length > 0 && (
                    <div className="bg-orange-900/10 border border-orange-500/20 rounded p-2 mt-2">
                        <div className="text-[10px] font-bold text-orange-300 mb-1">شواهد مغایر با جهت {isBullish ? 'خرید' : isBearish ? 'فروش' : 'فعلی'} ({oppositions.length})</div>
                        <div className="space-y-1">
                            {oppositions.map((reason, index) => (
                                <div key={`${reason.source}-${index}`} className="flex items-start gap-2">
                                    <XCircle size={10} className="text-orange-400 mt-0.5 shrink-0"/>
                                    <span className="text-[10px] text-gray-400 leading-tight">{reason.fa}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {warnings.length > 0 && (
                    <div className="bg-yellow-900/10 border border-yellow-500/20 rounded p-2 mt-2">
                        <div className="text-[10px] font-bold text-yellow-500 mb-1 flex items-center gap-1">
                            <AlertTriangle size={10}/> هشدارها و عدم‌تأییدها ({warnings.length}):
                        </div>
                        <div className="space-y-1">
                            {warnings.map((reason, index) => (
                                <div key={`${reason.source}-${index}`} className="flex items-start gap-2">
                                    <XCircle size={10} className="text-red-400 mt-0.5 shrink-0"/>
                                    <span className="text-[10px] text-gray-400 leading-tight">{reason.fa}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {information.length > 0 && (
                    <div className="space-y-1 mt-2">
                        <div className="text-[10px] font-bold text-blue-300">اطلاعات و شواهد خنثی ({information.length})</div>
                        {information.map((reason, index) => (
                            <div key={`${reason.source}-${index}`} className="flex items-start gap-2">
                                <Info size={11} className="text-blue-400 mt-0.5 shrink-0"/>
                                <span className="text-[10px] text-gray-400 leading-tight">{reason.fa}</span>
                            </div>
                        ))}
                    </div>
                )}
                <div className="mt-3 border-t border-gray-700/50 pt-2 text-[9px] leading-relaxed text-gray-500">
                    جهت سیگنال از امتیاز استراتژی فعال ({strategyType}) می‌آید؛ دلایل، شواهد اندیکاتورهای مختلف را هم نشان می‌دهند.
                    تعداد شواهد همسو و مخالف، امتیاز مستقل یا احتمال موفقیت نیست.
                </div>
            </div>

            <button 
                onClick={() => setShowPreview(true)}
                disabled={!canPublish}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:shadow-none text-white rounded-lg font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all hover:translate-y-[-1px]"
            >
                <Send size={16}/> {canPublish ? 'انتشار سیگنال' : 'سیگنال معتبر یا دادهٔ تازه موجود نیست'}
            </button>
        </div>
    );
};

export default SignalDetailsTab;
