
import React from 'react';
import { ChartSettings } from '../../types';
import { PlusCircle, BarChart2, Eye, EyeOff, Cloud, Activity, Zap, TrendingUp, Search, Target } from 'lucide-react';

interface Props {
    showIndicators: boolean;
    setShowIndicators: (show: boolean) => void;
    setShowChartTypes: (show: boolean) => void;
    chartSettings: ChartSettings;
    onToggleIndicator: (key: keyof ChartSettings) => void;
    hasValidSignal?: boolean;
}

const IndicatorSelector: React.FC<Props> = ({
    showIndicators, setShowIndicators, setShowChartTypes,
    chartSettings, onToggleIndicator, hasValidSignal = false
}) => {
    const dropdownStyle = { backgroundColor: '#111827', borderColor: '#374151', color: 'white' };

    return (
        <div className="relative">
             <button 
                onClick={(e) => { e.stopPropagation(); setShowIndicators(!showIndicators); setShowChartTypes(false); }}
                className={`flex items-center gap-1 text-xs px-2 py-1.5 rounded font-medium transition-colors ${showIndicators ? 'text-blue-400 bg-gray-800' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
             >
                <PlusCircle size={15} /> <span className="hidden sm:inline">Indicators</span>
             </button>
             
             {showIndicators && (
                 <div className="absolute top-full right-0 md:right-auto md:left-0 mt-2 rounded-lg shadow-2xl p-1 z-[100] min-w-[280px] max-h-[min(70vh,560px)] overflow-y-auto flex flex-col gap-0.5 animate-fade-in border" style={dropdownStyle}>
                    <div className="text-[10px] text-gray-400 font-bold px-3 py-1.5 uppercase tracking-wider border-b border-gray-700 mb-1">Overlays</div>
                    
                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showPatterns'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><Search size={14} className="text-pink-400"/> الگوهای کندلی</span>
                        {chartSettings.showPatterns ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button
                        onClick={(e) => { e.stopPropagation(); onToggleIndicator('showChartPatterns2'); }}
                        className="flex items-center justify-between rounded px-3 py-2 text-xs transition-colors hover:bg-gray-700"
                        title="نمایش الگوهای ساختاری کنج و پرچم؛ جدا از الگوهای کندلی"
                    >
                        <span className="flex items-center gap-2">
                            <Search size={14} className="text-amber-400"/>
                            <span>
                                الگوهای ساختاری
                                <span className="block text-[9px] text-gray-500">کنج‌ها و پرچم‌ها · مستقل از الگوهای کندلی</span>
                            </span>
                        </span>
                        {chartSettings.showChartPatterns2
                            ? <Eye size={14} className="text-blue-400"/>
                            : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button
                        onClick={(e) => { e.stopPropagation(); onToggleIndicator('showTradeLines'); }}
                        className="flex items-center justify-between rounded px-3 py-2 text-xs transition-colors hover:bg-gray-700"
                        title="نمایش یا پنهان‌کردن خطوط Entry، Stop و TP3 سیگنال معتبر"
                    >
                        <span className="flex items-center gap-2">
                            <Target size={14} className="text-cyan-400"/>
                            <span>
                                Signal Lines
                                <span className={`block text-[9px] ${hasValidSignal ? 'text-gray-500' : 'text-amber-400'}`}>
                                    {hasValidSignal ? 'Entry · Stop · TP3' : 'منتظر سیگنال معتبر'}
                                </span>
                            </span>
                        </span>
                        {chartSettings.showTradeLines
                            ? <Eye size={14} className="text-blue-400"/>
                            : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showVolume'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><BarChart2 size={14} className="text-purple-400"/> Volume Bars</span>
                        {chartSettings.showVolume ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showIchimoku'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><Cloud size={14} className="text-blue-400"/> Ichimoku Cloud</span>
                        {chartSettings.showIchimoku ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>
                    
                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showBollinger'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><Activity size={14} className="text-orange-400"/> Bollinger Bands</span>
                        {chartSettings.showBollinger ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showSuperTrend'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><Zap size={14} className="text-yellow-400"/> SuperTrend</span>
                        {chartSettings.showSuperTrend ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button
                        onClick={(e) => { e.stopPropagation(); onToggleIndicator('showMACD'); }}
                        className="flex items-center justify-between rounded px-3 py-2 text-xs transition-colors hover:bg-gray-700"
                        title="نمایش خط MACD، خط سیگنال و هیستوگرام در پنل پایین نمودار"
                    >
                        <span className="flex items-center gap-2">
                            <Activity size={14} className="text-blue-400"/>
                            <span>
                                MACD (12, 26, 9)
                                <span className="block text-[9px] text-gray-500">خط MACD · خط سیگنال · هیستوگرام</span>
                            </span>
                        </span>
                        {chartSettings.showMACD
                            ? <Eye size={14} className="text-blue-400"/>
                            : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <div className="h-px bg-gray-700 my-1 mx-2"></div>
                    
                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showMA20'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><TrendingUp size={14} className="text-yellow-400"/> MA 20 (Yellow)</span>
                        {chartSettings.showMA20 ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>
                    
                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showMA50'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><TrendingUp size={14} className="text-orange-500"/> MA 50 (Orange)</span>
                        {chartSettings.showMA50 ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showMA100'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><TrendingUp size={14} className="text-white"/> MA 100 (White)</span>
                        {chartSettings.showMA100 ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showEMA200'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span className="flex items-center gap-2"><TrendingUp size={14} className="text-sky-400"/> EMA 200 (Sky)</span>
                        {chartSettings.showEMA200 ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>

                    <div className="h-px bg-gray-700 my-1 mx-2"></div>

                    <button onClick={(e) => { e.stopPropagation(); onToggleIndicator('showFib'); }} className="flex items-center justify-between text-xs px-3 py-2 hover:bg-gray-700 rounded transition-colors">
                        <span>Auto Fibonacci</span>
                        {chartSettings.showFib ? <Eye size={14} className="text-blue-400"/> : <EyeOff size={14} className="text-gray-500"/>}
                    </button>
                 </div>
             )}
        </div>
    );
};

export default IndicatorSelector;
