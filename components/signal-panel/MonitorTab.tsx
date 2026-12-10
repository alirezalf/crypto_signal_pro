import React from 'react';
import { Cpu, BrainCircuit, ArrowRight, BarChart2, HelpCircle } from 'lucide-react';
import { MarketCandidate } from '../../hooks/useMarketAnalysis';
import { StrategyConfig } from '../../types';
import EconomicCalendar from '../EconomicCalendar';
import { SignalPanelTab } from './types';

interface Props {
    liveStats: { totalClosed: number; wins: number; losses: number; winRate: number; activeCount: number; };
    autoSignalEnabled: boolean;
    autoTrackingReady: boolean;
    scanningCoin?: string | null;
    potentialCandidates: MarketCandidate[];
    setActiveTab: (tab: SignalPanelTab) => void;
    onOpenChart?: (coinId: string) => void;
    onOpenGuide?: (term: string) => void;
    scanProgress?: number; // Added
    scanTotal?: number;
    scanReady?: number;
    isScanning?: boolean;
    scanError?: string | null;
    calendarApiUrls?: StrategyConfig['calendarApiUrls'];
}

const getScanStatusLabel = (status?: string | null) => {
    if (!status || status === 'Waiting for fresh live market data') return 'در انتظار دادهٔ تازهٔ بازار';
    if (status === 'Waiting for market assets') return 'در انتظار دارایی‌های بازار';
    if (status === 'Waiting for local authentication') return 'در انتظار ورود به حساب';
    if (status === 'Starting background market scan') return 'آماده‌سازی اسکن بازار';
    if (status === 'Background scan failed') return 'اسکن بازار با خطا روبه‌رو شد';
    if (status === 'No scannable market assets are loaded') return 'دارایی قابل اسکن در بازار نیست';

    const completed = status.match(/^Scan complete · (\d+)\/(\d+) reliable histories$/);
    if (completed) return `اسکن کامل شد · ${completed[1]}/${completed[2]} سابقهٔ معتبر`;

    const progress = status.match(/^Scanning market · (\d+)\/(\d+)$/);
    if (progress) return `در حال اسکن بازار · ${progress[1]}/${progress[2]}`;

    return status;
};

const MonitorTab: React.FC<Props> = ({ 
    liveStats, autoSignalEnabled, autoTrackingReady, scanningCoin,
    potentialCandidates, setActiveTab, onOpenChart, onOpenGuide, scanProgress, scanTotal,
    scanReady, isScanning, scanError,
    calendarApiUrls
}) => {
    const stats = liveStats || { totalClosed: 0, wins: 0, losses: 0, winRate: 0, activeCount: 0 };

    return (
        <div className="flex flex-col h-full space-y-3 animate-fade-in p-2 overflow-y-auto">
            
            {/* Background Scanner Status */}
            <div className="rounded-xl border border-gray-700 bg-gray-800 p-3 shadow-lg">
                <div className="flex items-center justify-between gap-2" dir="rtl">
                    <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                            <Cpu size={18} className="text-blue-400" />
                        </div>
                        <h3 className="truncate text-[11px] font-bold text-gray-100">پویشگر کل بازار</h3>
                    </div>
                    <span className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-1 text-[8px] font-semibold ${
                        autoSignalEnabled && autoTrackingReady
                            ? 'border-purple-500/30 bg-purple-500/10 text-purple-300'
                            : autoSignalEnabled
                                ? 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300'
                                : 'border-gray-600 bg-gray-700/60 text-gray-300'
                    }`}>
                        {autoSignalEnabled
                            ? autoTrackingReady ? 'ردیابی خودکار فعال' : 'در انتظار آماده‌سازی'
                            : 'بازبینی دستی'}
                    </span>
                </div>

                <div className="mt-2 flex items-center gap-2 border-t border-gray-700/70 pt-2" dir="rtl">
                    <span className={`relative h-1.5 w-1.5 shrink-0 rounded-full ${isScanning ? 'bg-green-400' : 'bg-gray-500'}`}>
                        {isScanning && <span className="absolute inset-0 animate-ping rounded-full bg-green-400/70" />}
                    </span>
                    <span className="shrink-0 text-[9px] text-gray-500">وضعیت اسکن</span>
                    <span className="min-w-0 truncate text-[9px] font-mono text-blue-200" dir="ltr" title={getScanStatusLabel(scanningCoin)}>
                        {getScanStatusLabel(scanningCoin)}
                    </span>
                </div>

                <div className="mt-2 space-y-1 text-right text-[9px] leading-4 text-gray-400" dir="rtl">
                    <p>دارایی‌های زنده در پس‌زمینه بررسی می‌شوند؛ فاصلهٔ هر اسکن ۵ دقیقه است.</p>
                    <p className="text-gray-500">فقط کندل‌های تازه، واقعی و هم‌تایم‌فریم معتبرند.</p>
                    <p className="text-gray-500">
                        {autoSignalEnabled && autoTrackingReady
                            ? 'سیگنال کندل بسته‌شده در اسکن بعدی پیگیری می‌شود؛ سفارشی در صرافی ثبت نمی‌شود.'
                            : autoSignalEnabled
                                ? 'ردیابی خودکار تا آماده‌شدن داده‌های سیگنال منتظر است.'
                                : 'سیگنال‌ها فقط برای بازبینی نمایش داده می‌شوند؛ ردیابی خودکار خاموش است.'}
                    </p>
                </div>
            </div>

            <button
                type="button"
                onClick={() => setActiveTab('LEARNING')}
                className="flex items-center justify-between rounded-lg border border-purple-500/20 bg-purple-500/5 p-3 text-right hover:border-purple-400/40"
            >
                <span className="flex items-center gap-2 text-[10px] text-purple-200">
                    <BrainCircuit size={14} className="text-purple-400" />
                    سابقه و سناریوهای آزمایشی یادگیری داخلی
                </span>
                <ArrowRight size={13} className="text-purple-400" />
            </button>

            {/* Potential Candidates Notification Area */}
            {potentialCandidates.length > 0 && (
                <div className="bg-blue-600/10 border border-blue-500/30 p-2 rounded-lg cursor-pointer hover:bg-blue-600/20 transition-all" onClick={() => setActiveTab('SIGNAL')}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                            </span>
                            <span className="text-xs font-bold text-blue-200">
                                {potentialCandidates.length} Signals to Review
                            </span>
                        </div>
                        <ArrowRight size={14} className="text-blue-400"/>
                    </div>
                    <div className="text-[9px] text-blue-300/70 mt-1 pl-4">
                        Check Signal tab for manual review.
                    </div>
                </div>
            )}

            {/* Session Stats Dashboard */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 relative group">
                <button 
                    onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Session Performance')}}
                    className="absolute top-3 right-3 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <HelpCircle size={12} />
                </button>
                <div className="flex items-center gap-2 mb-3 text-gray-400 text-xs font-bold uppercase tracking-wider">
                    <BarChart2 size={12}/> Session Performance
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center cursor-help hover:border-gray-600 transition-colors" onClick={() => onOpenGuide && onOpenGuide('Active Trades')}>
                        <span className="flex items-center gap-1 text-[10px] text-gray-500">Active Trades <HelpCircle size={10} /></span>
                        <span className="text-lg font-bold text-blue-400">{stats.activeCount}</span>
                    </div>
                    <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center cursor-help hover:border-gray-600 transition-colors" onClick={() => onOpenGuide && onOpenGuide('Win Rate')}>
                        <span className="flex items-center gap-1 text-[10px] text-gray-500">Win Rate ({stats.totalClosed}) <HelpCircle size={10} /></span>
                        <span className={`text-lg font-bold ${stats.totalClosed === 0 ? 'text-gray-500' : stats.winRate >= 50 ? 'text-green-400' : 'text-yellow-400'}`}>
                            {stats.totalClosed > 0 ? `${stats.winRate.toFixed(0)}%` : '—'}
                        </span>
                    </div>
                    <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center border-b-2 border-b-green-500/50 cursor-help hover:border-gray-600 transition-colors" onClick={() => onOpenGuide && onOpenGuide('Targets Hit')}>
                        <span className="flex items-center gap-1 text-[10px] text-gray-500">TP3 Completed <HelpCircle size={10} /></span>
                        <span className="text-lg font-bold text-green-400">{stats.wins}</span>
                    </div>
                    <div className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col items-center border-b-2 border-b-red-500/50 cursor-help hover:border-gray-600 transition-colors" onClick={() => onOpenGuide && onOpenGuide('Stopped Out')}>
                        <span className="flex items-center gap-1 text-[10px] text-gray-500">Stopped Out <HelpCircle size={10} /></span>
                        <span className="text-lg font-bold text-red-400">{stats.losses}</span>
                    </div>
                </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-3">
                    <div className="flex justify-between text-[10px] text-gray-500 mb-2">
                        <span>Reliable market histories</span>
                        <span>{scanReady ?? 0}/{scanTotal ?? 0}</span>
                    </div>
                    <div className="flex justify-between text-[9px] text-gray-600 mb-1">
                        <span>Scan progress</span>
                        <span>{scanProgress ?? 0}/{scanTotal ?? 0}</span>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-blue-500 transition-all"
                            style={{ width: `${scanTotal ? Math.min(100, ((scanProgress ?? 0) / scanTotal) * 100) : 0}%` }}
                        />
                    </div>
            </div>
            {scanError && (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-3 py-2 text-[10px] text-yellow-300">
                    {scanError}
                </div>
            )}
            <EconomicCalendar apiUrls={calendarApiUrls} onOpenGuide={onOpenGuide} />
        </div>
    );
};

export default MonitorTab;
