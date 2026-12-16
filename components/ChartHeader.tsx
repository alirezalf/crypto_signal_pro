
import React, { useState, useEffect, useRef } from 'react';
import { TimeFrame, ChartType, ChartSettings, HoverData } from '../types';
import { getCandleDuration } from '../services/mockData';
import { Clock } from 'lucide-react';

// Sub-components
import TimeframeSelector from './chart-header/TimeframeSelector';
import ChartTypeSelector from './chart-header/ChartTypeSelector';
import IndicatorSelector from './chart-header/IndicatorSelector';
import SymbolTicker from './chart-header/SymbolTicker';
import MarketSummaryBar from './chart-header/MarketSummaryBar';

interface Props {
  symbol: string;
  viewMode: 'LIVE' | 'PREDICTION' | 'ANALYSIS';
  onChangeViewMode: (mode: 'LIVE' | 'PREDICTION' | 'ANALYSIS') => void;
  timeFrame: TimeFrame;
  setTimeFrame: (t: TimeFrame) => void;
  onSettings: () => void;
  currentPrice: number;
  open: number;
  high: number;
  low: number;
  onCompare: () => void;
  isComparing: boolean;
  chartType: ChartType;
  setChartType: (t: ChartType) => void;
  chartSettings: ChartSettings;
  onToggleIndicator: (key: keyof ChartSettings) => void;
  onOpenGuide: (term: string) => void;
  hasValidSignal?: boolean;
  hoverData?: HoverData | null;
  chartToolbar?: React.ReactNode;
}

const ChartHeader: React.FC<Props> = ({ 
  symbol, viewMode, onChangeViewMode, timeFrame, setTimeFrame, onSettings,
  currentPrice, open, high, low, onCompare, isComparing,
  chartType, setChartType, chartSettings, onToggleIndicator, onOpenGuide, hasValidSignal,
  hoverData, chartToolbar
}) => {
  const [showIndicators, setShowIndicators] = useState(false);
  const [showChartTypes, setShowChartTypes] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowIndicators(false);
        setShowChartTypes(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
      const updateTimer = () => {
          const now = new Date();
          const nowMs = now.getTime();
          let diff = 0;

          if (timeFrame === TimeFrame.MN1) {
              const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
              diff = nextMonth.getTime() - nowMs;
          } else {
              const duration = getCandleDuration(timeFrame);
              const nextBoundary = Math.ceil(nowMs / duration) * duration;
              diff = nextBoundary - nowMs;
          }
          
          if (timeFrame === TimeFrame.MN1 || timeFrame === TimeFrame.W1) {
              const days = Math.floor(diff / (1000 * 60 * 60 * 24));
              const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
              setTimeLeft(`${days}d ${hours}h`);
              return;
          }

          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);

          let label = "";
          if (hours > 0) label += `${hours}h `;
          if (minutes > 0 || hours > 0) label += `${minutes}m `;
          label += `${seconds}s`;
          
          setTimeLeft(label);
      };

      const timer = setInterval(updateTimer, 1000);
      updateTimer(); 
      return () => clearInterval(timer);
  }, [timeFrame]);

  return (
    <div ref={dropdownRef} className="flex flex-col border-b border-gray-800 bg-gray-900 z-[60] select-none relative" style={{ backgroundColor: '#111827' }}>
      <div className="flex items-center justify-between px-3 py-1.5 h-10 gap-2 overflow-visible">
        <div className="flex items-center gap-3 min-w-max">
          
          <SymbolTicker symbol={symbol} viewMode={viewMode} onChangeViewMode={onChangeViewMode} />
          
          <div className="h-4 w-px bg-gray-700"></div>
          
          <TimeframeSelector timeFrame={timeFrame} setTimeFrame={setTimeFrame} />

          <div className="h-4 w-px bg-gray-700"></div>

          <ChartTypeSelector 
            chartType={chartType} 
            setChartType={setChartType} 
            showChartTypes={showChartTypes} 
            setShowChartTypes={setShowChartTypes}
            setShowIndicators={setShowIndicators}
          />

          <IndicatorSelector 
            showIndicators={showIndicators}
            setShowIndicators={setShowIndicators}
            setShowChartTypes={setShowChartTypes}
            chartSettings={chartSettings}
            onToggleIndicator={onToggleIndicator}
            onOpenGuide={onOpenGuide}
            hasValidSignal={hasValidSignal}
          />
        </div>

        <div className="flex items-center gap-2 text-gray-400 min-w-max ml-auto">
           <div className="hidden md:flex items-center gap-1 text-[10px] font-mono bg-gray-950 px-3 py-1 rounded border border-gray-800 text-gray-400 whitespace-nowrap min-w-[80px] justify-center">
               <Clock size={10} className={parseInt(timeLeft) < 10 ? "text-red-500 animate-pulse" : ""} /> {timeLeft}
           </div>
        </div>
      </div>

      <MarketSummaryBar 
          symbol={symbol}
          chartType={chartType}
          timeFrame={timeFrame}
          currentPrice={currentPrice}
          open={open}
          high={high}
          low={low}
          hoverData={hoverData}
          toolbar={chartToolbar}
      />
    </div>
  );
};

export default ChartHeader;
