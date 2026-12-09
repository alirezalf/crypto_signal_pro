
import React from 'react';
import { ChartType } from '../../types';
import { CandlestickChart, LineChart, BarChart2 } from 'lucide-react';

interface Props {
    chartType: ChartType;
    setChartType: (t: ChartType) => void;
    showChartTypes: boolean;
    setShowChartTypes: (show: boolean) => void;
    setShowIndicators: (show: boolean) => void;
}

const ChartTypeSelector: React.FC<Props> = ({ chartType, setChartType, showChartTypes, setShowChartTypes, setShowIndicators }) => {
    const dropdownStyle = { backgroundColor: '#111827', borderColor: '#374151', color: 'white' };

    return (
        <div className="relative">
             <button 
                onClick={(e) => { e.stopPropagation(); setShowChartTypes(!showChartTypes); setShowIndicators(false); }}
                className={`p-1.5 rounded flex items-center gap-1 transition-colors ${showChartTypes ? 'text-blue-400 bg-gray-800' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                title="Chart Style"
             >
                {chartType === ChartType.CANDLE ? <CandlestickChart size={18} /> : chartType === ChartType.LINE ? <LineChart size={18} /> : <BarChart2 size={18} className="rotate-90"/>}
             </button>
             
             {showChartTypes && (
                 <div className="absolute top-full left-0 mt-2 rounded-lg shadow-2xl py-1 z-[100] min-w-[160px] flex flex-col animate-fade-in border" style={dropdownStyle}>
                    <button onClick={(e) => { e.stopPropagation(); setChartType(ChartType.CANDLE); setShowChartTypes(false); }} className={`flex items-center gap-2 text-xs text-left px-4 py-2 hover:bg-gray-700 ${chartType === ChartType.CANDLE ? 'text-blue-400' : 'text-white'}`}>
                        <CandlestickChart size={14}/> Candles
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); setChartType(ChartType.HEIKIN_ASHI); setShowChartTypes(false); }} className={`flex items-center gap-2 text-xs text-left px-4 py-2 hover:bg-gray-700 ${chartType === ChartType.HEIKIN_ASHI ? 'text-blue-400' : 'text-white'}`}>
                        <BarChart2 size={14} className="rotate-90"/> Heikin Ashi
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); setChartType(ChartType.LINE); setShowChartTypes(false); }} className={`flex items-center gap-2 text-xs text-left px-4 py-2 hover:bg-gray-700 ${chartType === ChartType.LINE ? 'text-blue-400' : 'text-white'}`}>
                        <LineChart size={14}/> Area Line
                    </button>
                 </div>
             )}
        </div>
    );
};

export default ChartTypeSelector;
