import React from 'react';
import { ChartSettings } from '../../types';
import {
    PlusCircle,
    BarChart2,
    Eye,
    EyeOff,
    Cloud,
    Activity,
    Zap,
    TrendingUp,
    Search,
    Target,
    CircleHelp
} from 'lucide-react';

interface Props {
    showIndicators: boolean;
    setShowIndicators: (show: boolean) => void;
    setShowChartTypes: (show: boolean) => void;
    chartSettings: ChartSettings;
    onToggleIndicator: (key: keyof ChartSettings) => void;
    onOpenGuide: (term: string) => void;
    hasValidSignal?: boolean;
}

interface IndicatorOptionProps {
    label: string;
    glossaryTerm: string;
    setting: keyof ChartSettings;
    enabled: boolean;
    onToggle: (key: keyof ChartSettings) => void;
    onOpenGuide: (term: string) => void;
    children: React.ReactNode;
}

const IndicatorOption: React.FC<IndicatorOptionProps> = ({
    label,
    glossaryTerm,
    setting,
    enabled,
    onToggle,
    onOpenGuide,
    children
}) => (
    <div className="flex items-center gap-1">
        <button
            type="button"
            aria-label={`نمایش یا پنهان‌کردن ${label}`}
            onClick={event => {
                event.stopPropagation();
                onToggle(setting);
            }}
            className="flex min-w-0 flex-1 items-center justify-between rounded px-3 py-2 text-xs transition-colors hover:bg-gray-700"
        >
            <span className="flex min-w-0 items-center gap-2 text-right">{children}</span>
            {enabled
                ? <Eye size={14} className="shrink-0 text-blue-400"/>
                : <EyeOff size={14} className="shrink-0 text-gray-500"/>}
        </button>
        <button
            type="button"
            aria-label={`راهنمای ${glossaryTerm}`}
            title={`راهنمای ${label}`}
            onClick={event => {
                event.stopPropagation();
                onOpenGuide(glossaryTerm);
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-gray-500 transition-colors hover:bg-gray-700 hover:text-blue-300 focus-visible:outline focus-visible:outline-1 focus-visible:outline-blue-400"
        >
            <CircleHelp size={14}/>
        </button>
    </div>
);

const IndicatorSelector: React.FC<Props> = ({
    showIndicators,
    setShowIndicators,
    setShowChartTypes,
    chartSettings,
    onToggleIndicator,
    onOpenGuide,
    hasValidSignal = false
}) => {
    const dropdownStyle = { backgroundColor: '#111827', borderColor: '#374151', color: 'white' };
    const renderOption = (
        setting: keyof ChartSettings,
        label: string,
        glossaryTerm: string,
        icon: React.ReactNode,
        detail?: React.ReactNode
    ) => (
        <IndicatorOption
            key={setting}
            label={label}
            glossaryTerm={glossaryTerm}
            setting={setting}
            enabled={Boolean(chartSettings[setting])}
            onToggle={onToggleIndicator}
            onOpenGuide={onOpenGuide}
        >
            {icon}
            <span className="min-w-0">
                <span className="block">{label}</span>
                {detail && <span className="block text-[9px] text-gray-500">{detail}</span>}
            </span>
        </IndicatorOption>
    );

    return (
        <div className="relative">
            <button
                type="button"
                onClick={event => {
                    event.stopPropagation();
                    setShowIndicators(!showIndicators);
                    setShowChartTypes(false);
                }}
                aria-expanded={showIndicators}
                aria-label="بازکردن فهرست اندیکاتورها"
                className={`flex items-center gap-1 rounded px-2 py-1.5 text-xs font-medium transition-colors ${showIndicators ? 'bg-gray-800 text-blue-400' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
            >
                <PlusCircle size={15}/> <span className="hidden sm:inline">اندیکاتورها</span>
            </button>

            {showIndicators && (
                <div
                    className="absolute right-0 top-full z-[100] mt-2 flex max-h-[min(70vh,560px)] min-w-[300px] flex-col gap-0.5 overflow-y-auto rounded-lg border p-1 shadow-2xl animate-fade-in md:left-0 md:right-auto"
                    style={dropdownStyle}
                    role="group"
                    aria-label="فهرست اندیکاتورها"
                >
                    <div className="mb-1 border-b border-gray-700 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        پوشش‌های نمودار
                    </div>

                    {renderOption(
                        'showPatterns',
                        'الگوهای کندلی',
                        'الگوهای کندلی',
                        <Search size={14} className="shrink-0 text-pink-400"/>
                    )}
                    {renderOption(
                        'showChartPatterns2',
                        'الگوهای ساختاری',
                        'الگوهای ساختاری',
                        <Search size={14} className="shrink-0 text-amber-400"/>,
                        'کنج‌ها و پرچم‌ها · جدا از الگوهای کندلی'
                    )}
                    {renderOption(
                        'showTradeLines',
                        'خطوط معامله',
                        'Signal Lines',
                        <Target size={14} className="shrink-0 text-cyan-400"/>,
                        hasValidSignal ? 'ورود · حد ضرر · هدف سوم' : 'منتظر سیگنال معتبر'
                    )}
                    {renderOption(
                        'showVolume',
                        'میله‌های حجم',
                        'Volume Bars',
                        <BarChart2 size={14} className="shrink-0 text-purple-400"/>
                    )}
                    {renderOption(
                        'showIchimoku',
                        'ابر ایچیموکو',
                        'Ichimoku Cloud',
                        <Cloud size={14} className="shrink-0 text-blue-400"/>
                    )}
                    {renderOption(
                        'showBollinger',
                        'باندهای بولینگر',
                        'Bollinger Bands',
                        <Activity size={14} className="shrink-0 text-orange-400"/>
                    )}
                    {renderOption(
                        'showSuperTrend',
                        'سوپرترند',
                        'SuperTrend',
                        <Zap size={14} className="shrink-0 text-yellow-400"/>
                    )}
                    {renderOption(
                        'showMACD',
                        'MACD (۱۲، ۲۶، ۹)',
                        'MACD',
                        <Activity size={14} className="shrink-0 text-blue-400"/>,
                        'خط MACD · خط سیگنال · میلهٔ واگرایی'
                    )}

                    <div className="mx-2 my-1 h-px bg-gray-700"/>
                    <div className="mb-1 border-b border-gray-700 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        میانگین‌ها
                    </div>
                    {renderOption(
                        'showMA20',
                        'میانگین ۲۰ (MA 20)',
                        'MA 20',
                        <TrendingUp size={14} className="shrink-0 text-yellow-400"/>
                    )}
                    {renderOption(
                        'showMA50',
                        'میانگین ۵۰ (MA 50)',
                        'MA 50',
                        <TrendingUp size={14} className="shrink-0 text-orange-500"/>
                    )}
                    {renderOption(
                        'showMA100',
                        'میانگین ۱۰۰ (MA 100)',
                        'MA 100',
                        <TrendingUp size={14} className="shrink-0 text-white"/>
                    )}
                    {renderOption(
                        'showEMA200',
                        'میانگین نمایی ۲۰۰ (EMA 200)',
                        'EMA 200',
                        <TrendingUp size={14} className="shrink-0 text-sky-400"/>
                    )}

                    <div className="mx-2 my-1 h-px bg-gray-700"/>
                    {renderOption(
                        'showFib',
                        'فیبوناچی خودکار',
                        'Auto Fibonacci',
                        <span className="w-[14px] shrink-0 text-center text-xs text-gray-300">٪</span>
                    )}
                </div>
            )}
        </div>
    );
};

export default IndicatorSelector;
