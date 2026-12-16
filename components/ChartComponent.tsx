import React, { useMemo, useState, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Bar, Cell, ReferenceLine, ReferenceDot } from 'recharts';
import { Candle, ChartSettings, ChartType, Drawing, StrategyType, SentSignal, SignalResult, HoverData } from '../types';
import { CustomCandle } from './chart/CustomCandle';
import { ChartCursor } from './chart/ChartCursor';
import { ChartPatterns } from './chart/ChartPatterns'; 
import { ChartStructurePatterns } from './chart/ChartStructurePatterns';
import { LivePriceLabel } from './chart/LivePriceLabel'; 
import ChartLegend from './chart/ChartLegend';
import SignalInfoBox from './chart/SignalInfoBox';
import { IndicatorLayers } from './chart/IndicatorLayers';
import { prepareChartData, calculateChartDomain } from '../services/chartUtils';
import { useChartInteraction } from '../hooks/useChartInteraction';
import { useChartCursor } from '../hooks/useChartCursor';
import { Loader2 } from 'lucide-react';

export interface ChartHandle {
    resetZoom: () => void;
}

interface Props {
  data: Candle[];
  symbol: string;
  settings: ChartSettings;
  drawings: Drawing[];
  activeTool: string;
  onChartClick: (e: any) => void;
  activeStrategy?: StrategyType; 
  activeSignal?: SentSignal; 
  analysisResult?: SignalResult;
  onHover?: (data: HoverData | null) => void; 
}

const ChartComponent = forwardRef<ChartHandle, Props>(({ data, symbol, settings, drawings, activeTool, onChartClick, activeStrategy, activeSignal, analysisResult, onHover }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // 1. Prepare Data
  const fullChartData = useMemo(() => prepareChartData(data, settings.chartType), [data, settings.chartType]);
  const strategyChartSettings = useMemo(() => ({
      ...settings,
      showBollinger: settings.showBollinger || activeStrategy === StrategyType.BOLLINGER,
      showIchimoku: settings.showIchimoku || activeStrategy === StrategyType.ICHIMOKU,
      showSuperTrend: settings.showSuperTrend || activeStrategy === StrategyType.SUPERTREND,
      showSMC: settings.showSMC || activeStrategy === StrategyType.SMC,
      showPatterns: settings.showPatterns || activeStrategy === StrategyType.PRICE_ACTION,
      showMACD: settings.showMACD || activeStrategy === StrategyType.MACD
  }), [activeStrategy, settings]);
  const showOscillatorPane = !settings.hideAll && (
      !activeStrategy ||
      activeStrategy === StrategyType.RSI ||
      activeStrategy === StrategyType.HYBRID ||
      strategyChartSettings.showMACD
  );

  // 2. Interaction Hook
  const { viewState, handlers: panHandlers, controls } = useChartInteraction(
      fullChartData.length, 
      containerRef, 
      activeTool === 'cursor'
  );

  // Expose resetZoom to parent
  useImperativeHandle(ref, () => ({
      resetZoom: controls.resetZoom
  }));

  // 3. Cursor Hook
  const { crosshair, handleCursorMove, handleCursorLeave } = useChartCursor(onHover);

  // 4. Slice Data
  const visibleData = useMemo(() => {
      if (!viewState.initialized || fullChartData.length === 0) return [];
      const safeStart = Math.max(0, Math.min(viewState.start, fullChartData.length - 1));
      const safeEnd = Math.min(fullChartData.length, Math.max(safeStart + 1, viewState.end));
      return fullChartData.slice(Math.floor(safeStart), Math.ceil(safeEnd));
  }, [fullChartData, viewState.start, viewState.end, viewState.initialized]);
  const visibleTimes = useMemo(
      () => new Set(visibleData.map(candle => candle.time)),
      [visibleData]
  );

  // 5. Domain
  const { minPrice, maxPrice } = useMemo(
      () => calculateChartDomain(visibleData, strategyChartSettings),
      [visibleData, strategyChartSettings]
  );

  // 6. Live Price (Always use the RAW data last candle, ignoring HA or Slice)
  const realLastCandle = data && data.length > 0 ? data[data.length - 1] : null;
  const livePrice = realLastCandle ? realLastCandle.close : 0;
  
  // Determine color (Up/Down) based on previous close
  const prevPrice = data && data.length > 1 ? data[data.length - 2].close : livePrice;
  const isPriceUp = livePrice >= prevPrice;

  // 7. Helpers
  const fibLevels = useMemo(() => {
      const last = data[data.length - 1];
      if (!last || !Number.isFinite(last.fib0) || !Number.isFinite(last.fib23) ||
          !Number.isFinite(last.fib38) || !Number.isFinite(last.fib50) ||
          !Number.isFinite(last.fib61) || !Number.isFinite(last.fib100)) return null;
      return {
          fib0: last.fib0!,
          fib23: last.fib23!,
          fib38: last.fib38!,
          fib50: last.fib50!,
          fib61: last.fib61!,
          fib100: last.fib100!,
          direction: last.fibDirection
      };
  }, [data]);

  const backtestTrades = useMemo(() => {
      if (!analysisResult?.backtest.trades) return [];
      const candleTimes = new Set(data.map(candle => candle.time));
      return analysisResult.backtest.trades
          .filter(trade => candleTimes.has(trade.time))
          .map(trade => ({ ...trade, price: trade.entryPrice }));
  }, [analysisResult, data]);
  const visibleBacktestTrades = useMemo(() => {
      const visibleTimes = new Set(visibleData.map(candle => candle.time));
      return backtestTrades.filter(trade => visibleTimes.has(trade.time));
  }, [backtestTrades, visibleData]);

  const onMouseMove = useCallback((e: any) => {
      panHandlers.onMouseMove(e);
      handleCursorMove(e);
  }, [panHandlers, handleCursorMove]);

  const onMouseLeave = useCallback(() => {
      panHandlers.onMouseLeave();
      handleCursorLeave();
  }, [panHandlers, handleCursorLeave]);

  const formatYAxis = (val: number) => val < 10 ? val.toFixed(4) : (val > 1000 ? (val).toLocaleString() : val.toFixed(2));

  if (!data || data.length === 0) return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#131722] relative overflow-hidden">
          <Loader2 size={32} className="animate-spin text-[#2962FF]"/>
      </div>
  );

  return (
    <div 
        id="chart-container" 
        ref={containerRef}
        className={`w-full h-full flex flex-col relative group select-none overflow-hidden touch-none ${activeTool !== 'cursor' ? 'cursor-crosshair' : 'cursor-default'}`}
        style={{ backgroundColor: '#131722' }}
        {...panHandlers}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
    >
      <ChartLegend
          settings={strategyChartSettings}
          backtestTradeCount={visibleBacktestTrades.length}
          activeStrategy={activeStrategy}
          analysisResult={analysisResult}
      />
      <SignalInfoBox
          activeSignal={activeSignal}
          isHidden={settings.hideAll || !settings.showTradeLines}
      />

      {/* CHART AREA */}
      <div className="flex-1 w-full min-h-0 relative z-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={visibleData} margin={{ top: 10, right: 60, left: 0, bottom: 0 }}>
            <defs>
               <linearGradient id="tvGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2962FF" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#2962FF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            
            {/* GRID: Ensure vertical lines are OFF by default unless enabled */}
            <CartesianGrid 
                strokeDasharray="3 3" 
                stroke="#2A2E39" 
                vertical={settings.showSessionBreaks} 
                horizontal={true}
            />
            
            <XAxis dataKey="time" hide />
            
            <YAxis 
                yAxisId="main" 
                domain={[minPrice, maxPrice]} 
                scale={settings.logScale ? 'log' : 'auto'} 
                orientation="right" 
                tick={{fontSize: 10, fill: '#B2B5BE', fontFamily: 'monospace'}} 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={formatYAxis} 
                width={60}
                allowDataOverflow={true} 
            />
            {/* Volume Axis Hidden */}
            <YAxis yAxisId="vol" orientation="left" hide domain={[0, 'dataMax * 4']} />

            <ChartCursor settings={settings} crosshair={crosshair} />

            <IndicatorLayers 
                settings={strategyChartSettings}
                backtestTrades={visibleBacktestTrades}
                fibLevels={fibLevels}
                activeSignal={activeSignal}
                analysisResult={analysisResult}
                lastPrice={livePrice}
                chartData={visibleData}
            />

            <ChartPatterns data={visibleData} visible={!settings.hideAll && strategyChartSettings.showPatterns} />
            <ChartStructurePatterns
                data={data}
                visibleTimes={visibleTimes}
                visible={!settings.hideAll && settings.showChartPatterns2 === true}
            />

            {(settings.chartType === ChartType.CANDLE || settings.chartType === ChartType.HEIKIN_ASHI) && (
                <Bar 
                    yAxisId="main" 
                    dataKey="candleBody" 
                    shape={<CustomCandle />} 
                    isAnimationActive={false} 
                />
            )}

            {settings.chartType === ChartType.LINE && (
                <Area 
                    yAxisId="main" 
                    type="monotone" 
                    dataKey="close" 
                    stroke="#2962FF" 
                    fill="url(#tvGradient)" 
                    strokeWidth={2} 
                    isAnimationActive={false} 
                />
            )}
            
            {/* Live Price Component (Always Visible, clamped) */}
            <LivePriceLabel price={livePrice} isUp={isPriceUp} domain={[minPrice, maxPrice]} />

        </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* SUB-CHART (RSI/MACD) */}
      {showOscillatorPane && <div className="relative h-[18%] w-full flex-none border-t border-[#2A2E39] bg-[#131722]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={visibleData} margin={{ top: 5, right: 60, left: 0, bottom: 0 }}>
             <CartesianGrid strokeDasharray="3 3" stroke="#2A2E39" vertical={false} />
             
             {strategyChartSettings.showMACD ? (
                 <>
                    <YAxis yAxisId="macd" orientation="right" hide domain={['auto', 'auto']}/>
                    <Bar yAxisId="macd" dataKey="histogram" fillOpacity={0.5} isAnimationActive={false}>
                        {visibleData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.histogram && entry.histogram > 0 ? '#089981' : '#F23645'} />
                        ))}
                    </Bar>
                    <Line yAxisId="macd" type="monotone" dataKey="macd" stroke="#2962FF" strokeWidth={1} dot={false} isAnimationActive={false} />
                    <Line yAxisId="macd" type="monotone" dataKey="signal" stroke="#FF9800" strokeWidth={1} dot={false} isAnimationActive={false} />
                 </>
             ) : (
                 <>
                    <YAxis yAxisId="rsi" orientation="right" domain={[0, 100]} tick={{fontSize: 9, fill: '#787B86'}} width={40} />
                    <Line yAxisId="rsi" type="monotone" dataKey="rsi" stroke="#7E57C2" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                    <ReferenceLine yAxisId="rsi" y={70} stroke="#787B86" strokeDasharray="3 3" strokeOpacity={0.5} />
                    <ReferenceLine yAxisId="rsi" y={30} stroke="#787B86" strokeDasharray="3 3" strokeOpacity={0.5} />
                    <Area yAxisId="rsi" type="monotone" dataKey="rsi" fill="#7E57C2" fillOpacity={0.1} stroke="none"/>
                 </>
             )}
          </ComposedChart>
        </ResponsiveContainer>
        {strategyChartSettings.showMACD && !visibleData.some(candle => Number.isFinite(candle.signal)) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#131722]/80 text-[10px] text-amber-300">
                MACD signal line needs at least 34 candles
            </div>
        )}
        <div className="absolute bottom-1 left-2 text-[10px] text-[#787B86] font-bold uppercase tracking-wider">
            {strategyChartSettings.showMACD
                ? 'MACD (12, 26, 9)'
                : activeStrategy === StrategyType.HYBRID
                    ? 'RSI (14) · Hybrid input'
                    : 'RSI (14)'}
        </div>
      </div>}
    </div>
  );
});

export default React.memo(ChartComponent);
