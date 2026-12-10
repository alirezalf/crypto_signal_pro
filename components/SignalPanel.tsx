
import React, { useEffect, useState } from 'react';
import { SignalResult, Coin, TelegramConfig, TimeFrame, SentSignal, StrategyType, StrategyWeights, Candle, StrategyConfig, InternalLearningState, ReviewedSignalRecord } from '../types';
import { MarketCandidate } from '../hooks/useMarketAnalysis';
import type { MarketDataState } from '../hooks/useMarketAnalysis';
import { Radar, Zap, Target, History, Layers, X, Check, Loader2, BrainCircuit } from 'lucide-react';
import RiskCalculator from './RiskCalculator';
import { useTelegram } from '../hooks/useTelegram';

// Sub-components
import MonitorTab from './signal-panel/MonitorTab';
import ActiveSignalsTab from './signal-panel/ActiveSignalsTab';
import SignalDetailsTab from './signal-panel/SignalDetailsTab';
import BacktestTab from './signal-panel/BacktestTab';
import InternalLearningTab from './signal-panel/InternalLearningTab';
import { SignalPanelTab } from './signal-panel/types';
import { isValidTradeSetup } from '../services/tradeMath';
import { hasReliableCandleHistory } from '../services/marketDataQuality';

interface Props {
  signal: SignalResult | null;
  coin: Coin | null;
  telegramConfig: TelegramConfig;
  timeFrame: TimeFrame;
  onConfirmSignal: (signal: SentSignal) => void;
  sentSignals: SentSignal[];
  marketCoins: Coin[];
  marketData: Record<string, MarketDataState>;
  strategyType: StrategyType;
  onCloseSignal?: (id: string) => void;
  liveStats?: { totalClosed: number; wins: number; losses: number; winRate: number; activeCount: number; };
  autoSignalEnabled?: boolean;
  autoTrackingReady?: boolean;
  onOpenChart?: (coinId: string) => void;
  scanningCoin?: string | null;
  potentialCandidates?: MarketCandidate[];
  strategyWeights?: StrategyWeights;
  learningState: InternalLearningState;
  onSetLearningEnabled: (enabled: boolean) => void;
  onRecordReviewedSignal: (record: ReviewedSignalRecord) => void;
  onOpenGuide?: (term: string) => void; 
  scanProgress?: number;
  scanTotal?: number;
  scanReady?: number;
  isScanning?: boolean;
  scanError?: string | null;
  // NEW PROPS
  candles?: Candle[];
  onStrategyChange?: (s: StrategyType) => void;
  appConfig: StrategyConfig;
}

const SignalPanel: React.FC<Props> = ({ 
    signal, coin, telegramConfig, timeFrame, 
    onConfirmSignal, sentSignals, marketCoins, marketData, strategyType, onCloseSignal,
    liveStats, autoSignalEnabled, autoTrackingReady, onOpenChart, scanningCoin, potentialCandidates = [],
    strategyWeights, onOpenGuide, scanProgress, scanTotal, scanReady, isScanning, scanError,
    candles, onStrategyChange, appConfig, learningState, onSetLearningEnabled, onRecordReviewedSignal
}) => {
  const [activeTab, setActiveTab] = useState<SignalPanelTab>('MONITOR');
  const [showPreview, setShowPreview] = useState(false);
  
  const { sendSignal, generateMessage, sending } = useTelegram(telegramConfig);
  
  const formatCurrency = (val: number) => {
      if (!val) return '0.00';
      if (val < 0.0001) return val.toFixed(8);
      if (val < 1) return val.toFixed(5);
      return val.toFixed(2);
  }

  // Generate Message via Hook
  const previewMessage = coin && signal ? generateMessage(coin, signal, timeFrame, strategyType) : '';
  const signalMarketData = coin ? marketData[coin.id] : undefined;
  const hasReliableSignalData = hasReliableCandleHistory(signalMarketData?.candles ?? []);
  const hasFreshSignalData = Boolean(
      signalMarketData &&
      hasReliableSignalData &&
      Date.now() - signalMarketData.updatedAt <= 120_000
  );
  const canPublishSignal = Boolean(signal && isValidTradeSetup(signal) && hasFreshSignalData);

  useEffect(() => {
      if (!coin || !signal) setShowPreview(false);
  }, [coin, signal]);

  useEffect(() => {
      if (!coin || !signal || activeTab !== 'SIGNAL' || !candles || candles.length < 2 || !isValidTradeSetup(signal)) return;
      const candleTimestamp = candles[candles.length - 1].timestamp;
      const direction = signal.type.includes('BUY') ? 'LONG' : 'SHORT';
      onRecordReviewedSignal({
          id: `${coin.id}::${strategyType}::${timeFrame}::${candleTimestamp}`,
          coinId: coin.id,
          symbol: coin.symbol,
          strategy: strategyType,
          timeFrame,
          direction,
          entryPrice: signal.entryPrice,
          stopLoss: signal.stopLoss,
          takeProfit3: signal.takeProfit3,
          score: signal.technicalScore,
          candleTimestamp,
          reviewedAt: Date.now(),
          outcome: 'PENDING'
      });
  }, [
      activeTab, candles?.length, candles?.[candles.length - 1]?.timestamp,
      signal?.type, signal?.entryPrice, signal?.stopLoss, signal?.takeProfit3, signal?.technicalScore,
      coin?.id, coin?.symbol, strategyType, timeFrame, onRecordReviewedSignal
  ]);

  const handleSend = async () => {
      if (!coin || !signal || !canPublishSignal) return;
      const newSignal = await sendSignal(previewMessage, coin, signal, strategyType, timeFrame);
      if (newSignal) {
          onConfirmSignal(newSignal);
          alert('Signal Sent & Tracking Started!');
          setShowPreview(false);
          setActiveTab('ACTIVE');
      }
  };

  const renderContent = () => {
      switch (activeTab) {
          case 'MONITOR': 
              return <MonitorTab 
                  liveStats={liveStats || { totalClosed: 0, wins: 0, losses: 0, winRate: 0, activeCount: 0 }}
                  autoSignalEnabled={!!autoSignalEnabled}
                  autoTrackingReady={!!autoTrackingReady}
                  scanningCoin={scanningCoin}
                  potentialCandidates={potentialCandidates}
                  setActiveTab={setActiveTab}
                  onOpenChart={onOpenChart}
                  onOpenGuide={onOpenGuide}
                  scanProgress={scanProgress}
                  scanTotal={scanTotal}
                  scanReady={scanReady}
                  isScanning={isScanning}
                  scanError={scanError}
                  calendarApiUrls={appConfig.calendarApiUrls ?? (appConfig.calendarApiUrl ? [appConfig.calendarApiUrl] : [])}
              />;
          case 'ACTIVE': 
              return <ActiveSignalsTab 
                  sentSignals={sentSignals}
                  marketCoins={marketCoins}
                  marketData={marketData}
                  onCloseSignal={onCloseSignal}
                  onOpenChart={onOpenChart}
                  formatCurrency={formatCurrency}
              />;
          case 'SIGNAL':
                  if (!coin || !signal) {
                      return (
                          <div role="status" dir="rtl" className="rounded-lg border border-gray-700 bg-gray-900 p-4 text-right text-xs text-gray-400">
                              <div className="font-bold text-gray-200">{coin ? 'تحلیل هنوز آماده نیست' : 'ارزی انتخاب نشده است'}</div>
                              <p className="mt-2 leading-5">
                                  {coin ? 'برای این ارز هنوز تحلیل قابل نمایش در دسترس نیست.' : 'برای مشاهدهٔ جزئیات سیگنال، یک ارز را از فهرست بازار انتخاب کنید.'}
                              </p>
                          </div>
                      );
                  }
              return <SignalDetailsTab 
                  signal={signal}
                  currentCoinId={coin.id}
                  updatedAt={signalMarketData?.updatedAt ?? 0}
                  priceSource={signalMarketData?.priceSource ?? 'history'}
                  hasReliableData={hasReliableSignalData}
                  strategyType={strategyType}
                  potentialCandidates={potentialCandidates}
                  onOpenChart={onOpenChart}
                  formatCurrency={formatCurrency}
                  setShowPreview={setShowPreview}
                  onOpenGuide={onOpenGuide}
              />;
          case 'BACKTEST':
              if (!coin || !signal) {
                  return (
                      <div role="status" dir="rtl" className="rounded-lg border border-gray-700 bg-gray-900 p-4 text-right text-xs text-gray-400">
                          <div className="font-bold text-gray-200">{coin ? 'تحلیل هنوز آماده نیست' : 'ارزی انتخاب نشده است'}</div>
                          <p className="mt-2 leading-5">
                              {coin ? 'برای اجرای بازآزمایی، ابتدا دادهٔ تحلیل این ارز باید آماده شود.' : 'برای اجرای بازآزمایی، یک ارز را از فهرست بازار انتخاب کنید.'}
                          </p>
                      </div>
                  );
              }
              return <BacktestTab
                  signal={signal} 
                  candles={candles}
                  coinId={coin.id}
                  currentStrategy={strategyType}
                  onStrategyChange={onStrategyChange}
                  config={appConfig}
                  strategyWeights={strategyWeights}
              />;
          case 'RISK':
              if (!coin || !signal) {
                  return (
                      <div role="status" dir="rtl" className="rounded-lg border border-gray-700 bg-gray-900 p-4 text-right text-xs text-gray-400">
                          <div className="font-bold text-gray-200">{coin ? 'تحلیل هنوز آماده نیست' : 'ارزی انتخاب نشده است'}</div>
                          <p className="mt-2 leading-5">
                              {coin ? 'برای محاسبهٔ ریسک، ابتدا دادهٔ تحلیل این ارز باید آماده شود.' : 'برای محاسبهٔ ریسک، یک ارز را از فهرست بازار انتخاب کنید.'}
                          </p>
                      </div>
                  );
              }
              return (
                  <div className="p-2 h-full">
                       <RiskCalculator 
                          config={appConfig}
                          signalIsFresh={hasFreshSignalData}
                          entryPrice={signal.entryPrice} 
                          stopLoss={signal.stopLoss} 
                          takeProfit1={signal.takeProfit1}
                          takeProfit2={signal.takeProfit2}
                          takeProfit3={signal.takeProfit3}
                          symbol={coin.symbol} 
                          timeFrame={timeFrame}
                          signalType={signal.type}
                          technicalScore={signal.technicalScore}
                          backtest={signal.backtest}
                       />
                  </div>
              );
          case 'LEARNING':
              return <InternalLearningTab state={learningState} onSetEnabled={onSetLearningEnabled} />;
          default:
              return null;
      }
  };

  return (
    <div className="flex flex-col gap-3 h-full relative">
        <div className="flex bg-gray-900 rounded-lg p-1 border border-gray-800 shrink-0 overflow-x-auto hide-scrollbar">
            {(['MONITOR', 'SIGNAL', 'ACTIVE', 'BACKTEST', 'RISK', 'LEARNING'] as SignalPanelTab[]).map(tab => (
                <button 
                    key={tab} 
                    onClick={() => setActiveTab(tab)} 
                    className={`flex-1 py-1.5 px-2 text-[9px] font-bold rounded transition-colors whitespace-nowrap relative ${activeTab === tab ? 'bg-gray-700 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    {tab === 'MONITOR' ? <Radar size={12} className="mx-auto"/> : 
                     tab === 'SIGNAL' ? <Zap size={12} className="mx-auto"/> : 
                     tab === 'ACTIVE' ? <Target size={12} className="mx-auto"/> : 
                     tab === 'BACKTEST' ? <History size={12} className="mx-auto"/> : 
                     tab === 'RISK' ? <Layers size={12} className="mx-auto"/> :
                     <BrainCircuit size={12} className="mx-auto text-purple-400"/>}
                    
                    {tab === 'SIGNAL' && potentialCandidates.length > 0 && (
                        <span className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                    )}
                    
                    <span className="mt-0.5 block opacity-80">{tab === 'LEARNING' ? 'هوشمندی' : tab}</span>
                </button>
            ))}
        </div>
        
        <div className="flex-1 overflow-y-auto hide-scrollbar space-y-3">
            {renderContent()}
        </div>

        {showPreview && (
            <div className="absolute inset-0 z-20 bg-gray-950/95 backdrop-blur-sm flex items-center justify-center p-4 rounded-xl animate-fade-in">
                <div className="w-full h-full flex flex-col max-w-sm mx-auto my-auto max-h-[90%]">
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-800">
                        <span className="text-xs font-bold text-gray-300">Message Preview</span>
                        <button onClick={() => setShowPreview(false)} className="text-gray-500 hover:text-white"><X size={14}/></button>
                    </div>
                    <div className="flex-1 bg-gray-900 rounded p-3 text-[10px] text-gray-300 font-mono whitespace-pre-wrap overflow-y-auto border border-gray-800 shadow-inner">
                        {previewMessage}
                    </div>
                    <div className="mt-3 flex gap-2">
                        <button onClick={() => setShowPreview(false)} className="flex-1 py-2 bg-gray-800 text-gray-400 rounded-lg text-xs font-bold hover:bg-gray-700">Cancel</button>
                        <button onClick={handleSend} disabled={sending || !canPublishSignal} className="flex-1 py-2 bg-blue-600 disabled:bg-gray-700 text-white rounded-lg text-xs font-bold hover:bg-blue-500 flex items-center justify-center gap-1">
                           {sending ? <Loader2 size={14} className="animate-spin"/> : <><Check size={14} /> Confirm Send</>}
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default SignalPanel;
