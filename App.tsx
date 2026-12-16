import React from 'react';
import { useAppController } from './hooks/useAppController';

// Components
import MarketSidebar from './components/MarketSidebar';
import StrategyToolbar from './components/StrategyToolbar';
import ChartComponent from './components/ChartComponent';
import ChartHeader from './components/ChartHeader';
import SignalPanel from './components/SignalPanel';
import SettingsModal from './components/SettingsModal';
import DashboardHeader from './components/DashboardHeader';
import NewsTicker from './components/NewsTicker'; 
import { AlertsSystem } from './components/AlertsSystem'; 
import DataSourceSelector from './components/DataSourceSelector'; 
import MarketOverview from './components/MarketOverview';
import ChartToolbar from './components/ChartToolbar';
import BottomPanel from './components/BottomPanel';
import GlossaryModal from './components/GlossaryModal';
import StrategyTracerModal from './components/StrategyTracerModal';
import LoadingScreen from './components/ui/LoadingScreen';
import LoginScreen from './components/auth/LoginScreen';
import AppLayout from './components/layout/AppLayout';
import { Loader2 } from 'lucide-react'; 
import { StrategyType } from './types';
import { useChartPrediction } from './hooks/useChartPrediction';
import PredictionView from './components/PredictionView';
import StrategyMethodsModal from './components/StrategyMethodsModal';
import DashboardViewModal from './components/DashboardViewModal';
import MarketAnalysisView from './components/MarketAnalysisView';
import { isValidTradeSetup } from './services/tradeMath';

const App: React.FC = () => {
  const ctrl = useAppController();
  const [marketOverviewView, setMarketOverviewView] = React.useState<'MARKET' | 'PORTFOLIO'>('MARKET');
  const prediction = useChartPrediction(
      ctrl.chartMode !== 'LIVE' && !ctrl.isOverview,
      ctrl.isOverview ? null : ctrl.activeCoin,
      ctrl.strategy,
      ctrl.timeFrame,
      ctrl.chartData?.candles ?? [],
      ctrl.chartData?.signal ?? null
  );
  const closedCandles = (ctrl.chartData?.candles ?? []).slice(0, -1);
  const closedCandleTimestamp = closedCandles.at(-1)?.timestamp;

  React.useEffect(() => {
      if (!ctrl.isAuthenticated || !closedCandleTimestamp) return;
      ctrl.reconcileReviewedSignals(closedCandles);
  }, [
      ctrl.isAuthenticated,
      closedCandleTimestamp,
      ctrl.learningState.reviewedSignals,
      ctrl.reconcileReviewedSignals
  ]);
  const handleStrategyChange = (strategy: StrategyType) => {
      ctrl.setStrategy(strategy);
      ctrl.setChartSettings(settings => settings.hideAll
          ? { ...settings, hideAll: false }
          : settings);
  };

  // --- 1. INITIAL LOADER ---
  if (!ctrl.authChecked || (ctrl.isAuthenticated && !ctrl.isReady)) {
      return <LoadingScreen message={!ctrl.authChecked ? 'Checking local session...' : 'Loading local SQLite data...'} />;
  }

  // --- 2. SECURITY CHECK (LOGIN) ---
  if (!ctrl.isAuthenticated) {
      return <LoginScreen onLogin={ctrl.handleLogin} />;
  }

  // --- 3. MAIN APP DASHBOARD ---
  return (
    <>
        {ctrl.persistenceError && (
            <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[250] max-w-lg rounded-lg border border-red-500/30 bg-red-950/90 px-4 py-2 text-xs text-red-200 shadow-xl">
                خطای ذخیره‌سازی محلی: {ctrl.persistenceError}
            </div>
        )}
        {ctrl.alertsEnabled && (
            <div className="relative z-[100]">
                <AlertsSystem activeCoinId={ctrl.activeTab} activeCoinData={ctrl.chartData} marketCoins={ctrl.marketCoins}/>
            </div>
        )}

        <AppLayout
            isMobile={ctrl.isMobile}
            leftSidebarOpen={ctrl.leftSidebarOpen}
            setLeftSidebarOpen={ctrl.setLeftSidebarOpen}
            rightSidebarOpen={ctrl.rightSidebarOpen}
            setRightSidebarOpen={ctrl.setRightSidebarOpen}
            showSidebarLeft={ctrl.dashboardVisibility.marketSidebar}
            showSidebarRight={ctrl.dashboardVisibility.signalPanel}
            
            newsTicker={ctrl.dashboardVisibility.newsTicker ? (
                <NewsTicker
                    primaryProvider={ctrl.config.newsPrimaryProvider}
                    fallbackProviders={ctrl.config.newsFallbackProviders}
                />
            ) : null}
            header={
                <DashboardHeader 
                    coins={ctrl.marketCoins} openTabs={ctrl.openTabs} activeTab={ctrl.activeTab} 
                    onTabSelect={ctrl.setActiveTab} onTabClose={ctrl.handleCloseTab} 
                    marketOverviewView={marketOverviewView}
                    onMarketViewChange={view => {
                        setMarketOverviewView(view);
                        ctrl.setActiveTab('OVERVIEW');
                    }}
                    onOpenSidebar={() => ctrl.setLeftSidebarOpen(!ctrl.leftSidebarOpen)} 
                    leftSidebarOpen={ctrl.leftSidebarOpen}
                    showMarketSidebar={ctrl.dashboardVisibility.marketSidebar}
                    rightSidebarOpen={ctrl.rightSidebarOpen}
                    showSignalSidebar={ctrl.dashboardVisibility.signalPanel}
                    onToggleRightSidebar={() => ctrl.setRightSidebarOpen(!ctrl.rightSidebarOpen)}
                    autoSignalEnabled={ctrl.autoSignalEnabled}
                    setAutoSignalEnabled={ctrl.setAutoSignalEnabled}
                    alertsEnabled={ctrl.alertsEnabled}
                    setAlertsEnabled={ctrl.setAlertsEnabled}
                    onOpenSettings={() => ctrl.setShowSettings(true)}
                    onOpenGuide={() => { ctrl.setGlossaryTerm(''); ctrl.setShowGlossary(true); }} 
                    onOpenStrategyMethods={() => ctrl.setShowStrategyMethods(true)}
                    onOpenDashboardView={() => ctrl.setShowDashboardView(true)}
                    onToggleFullScreen={ctrl.toggleFullScreen} isFullScreen={ctrl.isFullScreen}
                    onOpenTracer={() => ctrl.setShowTracer(true)}
                    onLogout={ctrl.handleLogout}
                />
            }
            sidebarLeft={
                ctrl.dashboardVisibility.marketSidebar ? <MarketSidebar
                    coins={ctrl.marketCoins}
                    isOpen={true}
                    onSelectCoin={ctrl.handleSelectCoin}
                    onAddCustomCoin={ctrl.addCustomCoin}
                    onOpenGuide={(term) => { ctrl.setGlossaryTerm(term); ctrl.setShowGlossary(true); }}
                /> : null
            }
            sidebarRight={ctrl.dashboardVisibility.signalPanel ? (
                <div className="flex-1 overflow-y-auto hide-scrollbar p-3 space-y-3">
                    <SignalPanel 
                       signal={ctrl.isOverview ? null : ctrl.chartData?.signal ?? null}
                       coin={ctrl.isOverview ? null : ctrl.activeCoin}
                       telegramConfig={ctrl.telegramConfig} 
                       timeFrame={ctrl.timeFrame} onConfirmSignal={ctrl.addSignal}
                       sentSignals={ctrl.sentSignals}
                       marketCoins={ctrl.marketCoins} marketData={ctrl.marketData}
                       strategyType={ctrl.strategy}
                       onCloseSignal={ctrl.removeSignal} liveStats={ctrl.liveStats}
                       autoSignalEnabled={ctrl.autoSignalEnabled} onOpenChart={ctrl.handleOpenChart}
                       autoTrackingReady={ctrl.trackingReady}
                       scanningCoin={ctrl.scanningCoin} potentialCandidates={ctrl.potentialCandidates}
                       strategyWeights={ctrl.strategyWeights}
                       learningState={ctrl.learningState}
                       onSetLearningEnabled={ctrl.setLearningEnabled}
                       onRecordReviewedSignal={ctrl.recordReviewedSignal}
                       onOpenGuide={(t) => {ctrl.setGlossaryTerm(t); ctrl.setShowGlossary(true);}}
                       scanProgress={ctrl.scanProgress} scanTotal={ctrl.scanTotal}
                       scanReady={ctrl.scanReady} isScanning={ctrl.isScanning} scanError={ctrl.scanError}
                       // NEW PROPS FOR AI OPTIMIZER
                       candles={ctrl.chartData?.candles ?? []}
                       onStrategyChange={handleStrategyChange}
                       appConfig={ctrl.config}
                    />
                </div>
            ) : null}
            toolbar={
                ctrl.dashboardVisibility.strategyToolbar ? (
                    <StrategyToolbar 
                        config={ctrl.config} setConfig={ctrl.setConfig} 
                        strategy={ctrl.strategy} setStrategy={handleStrategyChange} 
                    />
                ) : null
            }
            mainContent={
                <div id="chart-container-wrapper" className="flex-1 flex flex-col relative min-h-0 w-full overflow-hidden">
                    {ctrl.isOverview ? (
                        ctrl.dashboardVisibility.mainContent
                            ? <MarketOverview
                                coins={ctrl.marketCoins}
                                activeView={marketOverviewView}
                                strategy={ctrl.strategy}
                                config={ctrl.config}
                                strategyWeights={ctrl.strategyWeights}
                                onSelectCoin={ctrl.handleSelectCoin}
                                onOpenGuide={(t) => {ctrl.setGlossaryTerm(t); ctrl.setShowGlossary(true);}}
                            />
                            : <div className="flex flex-1 items-center justify-center text-xs text-gray-500">محتوای اصلی پنهان است؛ از دکمهٔ View آن را دوباره روشن کنید.</div>
                    ) : ctrl.isDataReady && ctrl.activeCoin ? (
                        <>
                            {ctrl.dashboardVisibility.chartHeader && <div className="shrink-0 w-full relative z-[60]">
                                <ChartHeader 
                                    symbol={ctrl.activeCoin.symbol}
                                    viewMode={ctrl.chartMode}
                                    onChangeViewMode={ctrl.setChartMode}
                                    timeFrame={ctrl.timeFrame} setTimeFrame={ctrl.setTimeFrame}
                                    onSettings={() => ctrl.setShowSettings(true)} 
                                    currentPrice={ctrl.activeCoin.currentPrice}
                                    open={ctrl.lastCandle ? ctrl.lastCandle.open : ctrl.activeCoin.currentPrice}
                                    high={ctrl.lastCandle ? ctrl.lastCandle.high : ctrl.activeCoin.currentPrice}
                                    low={ctrl.lastCandle ? ctrl.lastCandle.low : ctrl.activeCoin.currentPrice}
                                    onCompare={() => ctrl.setChartSettings({...ctrl.chartSettings, compareSymbol: ctrl.chartSettings.compareSymbol ? null : 'BTC'})} 
                                    isComparing={!!ctrl.chartSettings.compareSymbol}
                                    chartType={ctrl.chartSettings.chartType} setChartType={(t) => ctrl.setChartSettings({...ctrl.chartSettings, chartType: t})}
                                    chartSettings={ctrl.chartSettings} onToggleIndicator={(k) => ctrl.setChartSettings(p => ({...p, [k]: !p[k]}))}
                                    onOpenGuide={(term) => { ctrl.setGlossaryTerm(term); ctrl.setShowGlossary(true); }}
                                    hasValidSignal={Boolean(
                                        ctrl.activeChartSignal ||
                                        (ctrl.chartData?.signal && isValidTradeSetup(ctrl.chartData.signal))
                                    )}
                                    hoverData={ctrl.hoverData}
                                    chartToolbar={
                                        <ChartToolbar 
                                            onScreenshot={() => window.dispatchEvent(new CustomEvent('trigger-screenshot'))} 
                                            settings={ctrl.chartSettings}
                                            onToggleHide={() => ctrl.setChartSettings(p => ({...p, hideAll: !p.hideAll}))}
                                            onToggleTooltip={() => ctrl.setChartSettings(p => ({...p, showTooltip: !p.showTooltip}))}
                                            onExport={() => {}}
                                            onResetZoom={() => ctrl.chartRef.current?.resetZoom()}
                                        />
                                    }
                                />
                            </div>}
                            {ctrl.dashboardVisibility.mainContent && <div className="flex-1 flex relative min-h-0 w-full overflow-hidden group z-0">
                                <div className="flex-1 relative w-full h-full min-h-0">
                                    {ctrl.chartMode === 'ANALYSIS' ? (
                                        <MarketAnalysisView
                                            symbol={ctrl.activeCoin.symbol}
                                            timeFrame={ctrl.timeFrame}
                                            strategy={ctrl.strategy}
                                            candles={ctrl.chartData.candles}
                                            signal={ctrl.chartData.signal}
                                            forecast={prediction.forecast}
                                            forecastLoading={prediction.loading}
                                            learningState={ctrl.learningState}
                                        />
                                    ) : ctrl.chartMode === 'PREDICTION' ? (
                                        <PredictionView
                                            forecast={prediction.forecast}
                                            currentSignal={ctrl.chartData?.signal ?? null}
                                            loading={prediction.loading}
                                            error={prediction.error}
                                            onReset={() => void prediction.resetForecast()}
                                        />
                                    ) : (
                                        <ChartComponent 
                                            ref={ctrl.chartRef}
                                            key={`${ctrl.activeTab}-${ctrl.timeFrame}`}
                                            data={ctrl.chartData.candles} symbol={ctrl.activeCoin.symbol} 
                                            settings={ctrl.chartSettings} drawings={[]} activeTool={ctrl.activeTool}
                                            onChartClick={() => {}} activeStrategy={ctrl.strategy}
                                            activeSignal={ctrl.activeChartSignal} analysisResult={ctrl.chartData.signal}
                                            onHover={ctrl.setHoverData}
                                        />
                                    )}
                                </div>
                            </div>}
                            {ctrl.showOrderBook && ctrl.dashboardVisibility.marketDepth && (
                                <BottomPanel 
                                    orderBookTab={ctrl.orderBookTab} setOrderBookTab={ctrl.setOrderBookTab}
                                    orderBookData={ctrl.orderBookData} recentTrades={ctrl.recentTrades}
                                    orderBookStatus={ctrl.orderBookStatus} orderBookSource={ctrl.orderBookSource}
                                    orderBookUpdatedAt={ctrl.orderBookUpdatedAt} orderBookError={ctrl.orderBookError}
                                    fillAvailable={!ctrl.dashboardVisibility.mainContent}
                                />
                            )}
                            {!ctrl.dashboardVisibility.mainContent &&
                                !(ctrl.showOrderBook && ctrl.dashboardVisibility.marketDepth) && (
                                    <div className="flex flex-1 items-center justify-center text-xs text-gray-500">
                                        بخش‌های مرکزی پنهان هستند؛ از دکمهٔ View برای فعال‌کردن دوباره استفاده کنید.
                                    </div>
                                )}
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center flex-col text-gray-600 opacity-50 select-none">
                            <Loader2 size={64} className="mb-4 stroke-1 opacity-50 animate-spin text-blue-500"/>
                            <span className="text-xl font-light tracking-wide animate-pulse">Initializing Data Stream...</span>
                        </div>
                    )}
                </div>
            }
        />

        <SettingsModal 
            isOpen={ctrl.showSettings} onClose={() => ctrl.setShowSettings(false)} 
            config={ctrl.telegramConfig} setConfig={ctrl.setTelegramConfig}
            appConfig={ctrl.config} setAppConfig={ctrl.setConfig}
            onSave={() => ctrl.saveConfigManual(
                ctrl.telegramConfig, 
                ctrl.config,
                { // Pass current UI state
                    activeTabs: ctrl.openTabs,
                    chartSettings: ctrl.chartSettings,
                    autoSignalEnabled: ctrl.autoSignalEnabled,
                    alertsEnabled: ctrl.alertsEnabled,
                    dashboardVisibility: ctrl.dashboardVisibility
                }
            )}
        />

        <GlossaryModal 
            isOpen={ctrl.showGlossary}
            onClose={() => { ctrl.setShowGlossary(false); ctrl.setGlossaryTerm(''); }}
            initialTerm={ctrl.glossaryTerm}
        />

        {/* Strategy Tracer Modal */}
        <StrategyTracerModal 
            isOpen={ctrl.showTracer}
            onClose={() => ctrl.setShowTracer(false)}
            coin={ctrl.activeCoin}
            activeSignal={ctrl.tracerData?.signal}
            strategyType={ctrl.strategy}
            timeFrame={ctrl.timeFrame}
            candles={ctrl.tracerData?.candles || []}
            config={ctrl.config}
            strategyWeights={ctrl.strategyWeights}
            apiName={ctrl.config.activeApiId?.toUpperCase() || ctrl.config.apiSource}
            onPublishSignal={ctrl.handlePublishFromTracer}
        />
        <StrategyMethodsModal
            isOpen={ctrl.showStrategyMethods}
            onClose={() => ctrl.setShowStrategyMethods(false)}
        />
        <DashboardViewModal
            isOpen={ctrl.showDashboardView}
            visibility={ctrl.dashboardVisibility}
            onChange={ctrl.setDashboardVisibility}
            onClose={() => ctrl.setShowDashboardView(false)}
        />
    </>
  );
};

export default App;
