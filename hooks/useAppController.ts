import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StrategyConfig, StrategyType, TimeFrame, TelegramConfig, Coin, ChartSettings, ChartType, HoverData, SentSignal, SignalResult } from '../types';
import { useMarketAnalysis } from './useMarketAnalysis';
import { useSignalTracking } from './useSignalTracking';
import { useCoinData } from './useCoinData';
import { useOrderBookData } from './useOrderBookData';
import { useAppPersistence } from './useAppPersistence';
import { useTelegram } from './useTelegram';
import { authService } from '../services/authService';
import {
    API_PROVIDERS,
    DEFAULT_ECONOMIC_CALENDAR_URL,
    DEFAULT_NEWS_FALLBACK_PROVIDER_IDS,
    DEFAULT_NEWS_PROVIDER_ID,
    NEWS_FEED_PROVIDERS
} from '../constants';
import { DEFAULT_DASHBOARD_VISIBILITY } from '../services/serverStorage';
import { getStrategyConfidenceAdjustment } from '../services/internalLearning';

export const useAppController = () => {
    // --- AUTH STATE ---
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [authChecked, setAuthChecked] = useState(false);

    useEffect(() => {
        let active = true;
        const token = sessionStorage.getItem('auth_token');
        if (!token) {
            setAuthChecked(true);
            return () => { active = false; };
        }
        authService.getSession()
            .then(() => { if (active) setIsAuthenticated(true); })
            .catch((error: unknown) => {
                if (!active) return;
                console.error('Local session validation failed:', error);
                sessionStorage.removeItem('auth_token');
                sessionStorage.removeItem('user_role');
                sessionStorage.removeItem('user_id');
            })
            .finally(() => { if (active) setAuthChecked(true); });
        return () => { active = false; };
    }, []);

    const handleLogin = (status: boolean) => {
        setIsAuthenticated(status);
    };

    const handleLogout = () => {
        void authService.logout().catch((error: unknown) => {
            console.error('Local logout failed:', error);
        });
        sessionStorage.removeItem('auth_token');
        sessionStorage.removeItem('user_role');
        sessionStorage.removeItem('user_id');
        setIsAuthenticated(false);
    };

    // --- STATE ---
    const [activeTab, setActiveTab] = useState<string>('OVERVIEW');
    const [openTabs, setOpenTabs] = useState<string[]>([]);
    const [showSettings, setShowSettings] = useState(false);
    const [showGlossary, setShowGlossary] = useState(false);
    const [showTracer, setShowTracer] = useState(false);
    const [showStrategyMethods, setShowStrategyMethods] = useState(false);
    const [showDashboardView, setShowDashboardView] = useState(false);
    const [glossaryTerm, setGlossaryTerm] = useState<string>('');

    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const [leftSidebarOpen, setLeftSidebarOpen] = useState(!isMobile);
    const [rightSidebarOpen, setRightSidebarOpen] = useState(!isMobile);
    const [showOrderBook, setShowOrderBook] = useState(true);
    const [orderBookTab, setOrderBookTab] = useState<'BOOK' | 'DEPTH'>('BOOK');
    const [autoSignalEnabled, setAutoSignalEnabled] = useState(false);
    const [alertsEnabled, setAlertsEnabled] = useState(true);
    const [dashboardVisibility, setDashboardVisibility] = useState(DEFAULT_DASHBOARD_VISIBILITY);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [chartMode, setChartMode] = useState<'LIVE' | 'PREDICTION' | 'ANALYSIS'>('LIVE');

    // Chart State
    const [activeTool, setActiveTool] = useState<string>('cursor');
    const [hoverData, setHoverData] = useState<HoverData | null>(null);
    const chartRef = useRef<any>(null);

    const [chartSettings, setChartSettings] = useState<ChartSettings>({
        chartType: ChartType.CANDLE,
        showVolumeProfile: false,
        showTradeLines: true,
        showEvents: false,
        logScale: false,
        magnet: false,
        lockDrawings: false,
        hideAll: false,
        showSessionBreaks: false,
        watermark: true,
        showSMC: false,
        showFib: false,
        showIchimoku: false,
        showBollinger: false,
        showSuperTrend: false,
        showVolume: false,
        compareSymbol: null,
        showTooltip: true,
        showPatterns: true,
        showChartPatterns2: false,
    });

    const [strategy, setStrategy] = useState<StrategyType>(StrategyType.HYBRID);
    const [timeFrame, setTimeFrame] = useState<TimeFrame>(TimeFrame.H4);

    // CONFIGS
    const [config, setConfig] = useState<StrategyConfig>({
        rsiPeriod: 14, rsiOverbought: 70, rsiOversold: 30, macdFast: 12, macdSlow: 26, macdSignal: 9,
        riskRewardRatio: 2, investmentAmount: 1000, leverage: 10, slippage: 0.05, tradingFees: 0.1,
        riskPerTradePercent: 1,
        exchange: 'binance', apiSource: 'WebSocket', activeApiId: 'coinmarketcap', backtestCandles: 300,
        calendarApiUrl: DEFAULT_ECONOMIC_CALENDAR_URL,
        calendarApiUrls: [DEFAULT_ECONOMIC_CALENDAR_URL],
        newsPrimaryProvider: DEFAULT_NEWS_PROVIDER_ID,
        newsFallbackProviders: [...DEFAULT_NEWS_FALLBACK_PROVIDER_IDS]
    });

    const [telegramConfig, setTelegramConfig] = useState<TelegramConfig>({
        botToken: '',
        chatId: '',
        priceAlertsEnabled: false,
        priceAlertThresholdPercent: 5,
        userId: '', channelUsername: '', isVerified: false
    });

    const openTabsRef = useRef(openTabs);
    useEffect(() => { openTabsRef.current = openTabs; }, [openTabs]);

    const { isReady, loadedConfig, loadedUI, persistenceError, saveConfigManual } = useAppPersistence(
        isAuthenticated, openTabs, chartSettings, autoSignalEnabled, alertsEnabled, dashboardVisibility,
        strategy, timeFrame
    );

    useEffect(() => {
        if (loadedConfig) {
            if (loadedConfig.telegramConfig) {
                const savedThreshold = loadedConfig.telegramConfig.priceAlertThresholdPercent;
                setTelegramConfig({
                    ...loadedConfig.telegramConfig,
                    priceAlertsEnabled: loadedConfig.telegramConfig.priceAlertsEnabled === true,
                    priceAlertThresholdPercent: typeof savedThreshold === 'number' && Number.isFinite(savedThreshold)
                        ? Math.max(0.1, Math.min(100, savedThreshold))
                        : 5
                });
            }
            if (loadedConfig.strategyConfig) {
                const loadedStrategyConfig = loadedConfig.strategyConfig;
                const macdSlow = Math.max(
                    2,
                    Math.min(100, Number.isInteger(loadedStrategyConfig.macdSlow) ? loadedStrategyConfig.macdSlow : 26)
                );
                const calendarApiUrls = Array.isArray(loadedStrategyConfig.calendarApiUrls)
                    ? loadedStrategyConfig.calendarApiUrls.filter(url => typeof url === 'string')
                    : [loadedStrategyConfig.calendarApiUrl ?? DEFAULT_ECONOMIC_CALENDAR_URL];
                const newsPrimaryProvider = NEWS_FEED_PROVIDERS.some(
                    provider => provider.id === loadedStrategyConfig.newsPrimaryProvider
                )
                    ? loadedStrategyConfig.newsPrimaryProvider!
                    : DEFAULT_NEWS_PROVIDER_ID;
                const newsFallbackProviders = Array.isArray(loadedStrategyConfig.newsFallbackProviders)
                    ? loadedStrategyConfig.newsFallbackProviders.filter(
                        provider => NEWS_FEED_PROVIDERS.some(item => item.id === provider) &&
                            provider !== newsPrimaryProvider
                    )
                    : NEWS_FEED_PROVIDERS
                        .map(provider => provider.id)
                        .filter(provider => provider !== newsPrimaryProvider);
                setConfig({
                    ...loadedStrategyConfig,
                    calendarApiUrl: loadedStrategyConfig.calendarApiUrl ?? calendarApiUrls[0] ?? '',
                    calendarApiUrls,
                    newsPrimaryProvider,
                    newsFallbackProviders,
                    activeApiId: loadedStrategyConfig.customApiUrl
                        ? loadedStrategyConfig.activeApiId
                        : API_PROVIDERS.some(provider => provider.id === loadedStrategyConfig.activeApiId)
                            ? loadedStrategyConfig.activeApiId === 'binance'
                                ? 'coinmarketcap'
                                : loadedStrategyConfig.activeApiId
                            : 'coinmarketcap',
                    rsiPeriod: Math.max(2, Math.min(100,
                        Number.isInteger(loadedStrategyConfig.rsiPeriod) ? loadedStrategyConfig.rsiPeriod : 14)),
                    macdSlow,
                    macdFast: Math.max(1, Math.min(macdSlow - 1,
                        Number.isInteger(loadedStrategyConfig.macdFast) ? loadedStrategyConfig.macdFast : 12)),
                    macdSignal: Math.max(1, Math.min(100,
                        Number.isInteger(loadedStrategyConfig.macdSignal) ? loadedStrategyConfig.macdSignal : 9)),
                    investmentAmount: Math.max(1, loadedStrategyConfig.investmentAmount || 1000),
                    leverage: Math.max(1, Math.min(100, loadedStrategyConfig.leverage || 10)),
                    riskPerTradePercent: Math.max(0.1, Math.min(5, loadedStrategyConfig.riskPerTradePercent ?? 1)),
                    backtestCandles: Math.max(150, Math.min(1000, loadedStrategyConfig.backtestCandles || 300))
                });
            }
        }
        if (loadedUI) {
            if (loadedUI.activeTabs) setOpenTabs(loadedUI.activeTabs);
            if (loadedUI.chartSettings) setChartSettings(prev => ({ ...prev, ...loadedUI.chartSettings }));
            if (loadedUI.autoSignalEnabled !== undefined) setAutoSignalEnabled(loadedUI.autoSignalEnabled);
            if (loadedUI.alertsEnabled !== undefined) setAlertsEnabled(loadedUI.alertsEnabled);
            if (loadedUI.strategy && Object.values(StrategyType).includes(loadedUI.strategy)) {
                setStrategy(loadedUI.strategy);
            }
            if (loadedUI.timeFrame && Object.values(TimeFrame).includes(loadedUI.timeFrame)) {
                setTimeFrame(loadedUI.timeFrame);
            }
            if (loadedUI.dashboardVisibility) {
                setDashboardVisibility(previous => ({ ...previous, ...loadedUI.dashboardVisibility }));
            }
        }
    }, [loadedConfig, loadedUI]);

    const { marketCoins, loading, addCustomCoin } = useCoinData(config, openTabsRef);
    const marketPricesRef = useRef<Record<string, { price: number; updatedAt: number }>>({});
    const {
        sentSignals,
        liveStats,
        addSignal,
        removeSignal,
        strategyWeights,
        learningState,
        setLearningEnabled,
        recordReviewedSignal,
        reconcileReviewedSignals,
        persistenceError: signalPersistenceError,
        trackingReady
    } = useSignalTracking(marketCoins, telegramConfig, isAuthenticated, marketPricesRef, timeFrame);
    const { sendSignal: sendTelegramSignal, generateMessage } = useTelegram(telegramConfig);

    const onAutoSignalTriggered = useCallback((signal: SentSignal) => {
        addSignal(signal);
    }, [addSignal]);
    const learningCalibration = getStrategyConfidenceAdjustment(
        learningState.history,
        strategy,
        timeFrame,
        learningState.enabled
    );

    const {
        marketData,
        scanningCoin,
        potentialCandidates,
        scanProgress,
        scanTotal,
        scanReady,
        isScanning,
        scanError
    } = useMarketAnalysis(
        marketCoins, openTabs, config, strategy, timeFrame, autoSignalEnabled, onAutoSignalTriggered, strategyWeights,
        isAuthenticated && trackingReady,
        isAuthenticated,
        learningCalibration.adjustment,
        learningCalibration.sampleCount
    );

    useEffect(() => {
        const prices: Record<string, { price: number; updatedAt: number }> = {};
        for (const coinId of Object.keys(marketData)) {
            const data = marketData[coinId];
            if (data.priceSource === 'websocket') {
                prices[coinId] = { price: data.lastPrice, updatedAt: data.updatedAt };
            }
        }
        marketPricesRef.current = prices;
    }, [marketData]);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 1024;
            setIsMobile(mobile);
            if (mobile) {
                setLeftSidebarOpen(false);
                setRightSidebarOpen(false);
            } else {
                setLeftSidebarOpen(true);
                setRightSidebarOpen(true);
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const handleScreenshot = async () => {
            const chartElement = document.getElementById('chart-container');
            if (chartElement) {
                try {
                    // @ts-ignore
                    const html2canvas = (await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm')).default;
                    const canvas = await html2canvas(chartElement, { backgroundColor: '#111827' });
                    const link = document.createElement('a');
                    link.download = `chart-${Date.now()}.png`;
                    link.href = canvas.toDataURL();
                    link.click();
                } catch (e) { console.error('Screenshot failed', e); }
            }
        };
        window.addEventListener('trigger-screenshot', handleScreenshot);
        return () => window.removeEventListener('trigger-screenshot', handleScreenshot);
    }, []);

    const handleSelectCoin = useCallback((coin: Coin) => {
        if (!openTabs.includes(coin.id)) setOpenTabs(prev => [...prev, coin.id]);
        setActiveTab(coin.id);
        if (isMobile) setLeftSidebarOpen(false);
    }, [openTabs, isMobile]);

    const handleOpenChart = (coinId: string) => {
        const coin = marketCoins.find(c => c.id === coinId);
        if (coin) handleSelectCoin(coin);
    };

    const handleCloseTab = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        const newTabs = openTabs.filter(t => t !== id);
        setOpenTabs(newTabs);
        if (activeTab === id) {
            if (newTabs.length > 0) setActiveTab(newTabs[newTabs.length - 1]);
            else setActiveTab('OVERVIEW');
        }
    };

    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => setIsFullScreen(true)).catch(e => console.log(e));
        } else {
            document.exitFullscreen().then(() => setIsFullScreen(false));
        }
    };

    const handlePublishFromTracer = async (signal: SignalResult) => {
        const coin = marketCoins.find(c => c.id === activeTab) || marketCoins[0];
        if (!coin) return;

        const msg = generateMessage(coin, signal, timeFrame, strategy, config.leverage);
        const newSignal = await sendTelegramSignal(msg, coin, signal, strategy, timeFrame);
        if (newSignal) {
            addSignal(newSignal);
            setShowTracer(false);
            alert('Signal Sent successfully!');
        }
    };

    const isOverview = activeTab === 'OVERVIEW';
    const activeCoin = !isOverview ? marketCoins.find(c => c.id === activeTab) : (marketCoins[0] || null);
    const chartData = activeCoin && !isOverview ? marketData[activeTab] : null;
    const tracerData = !isOverview ? chartData : (activeCoin && marketData[activeCoin.id]);
    const liveOrderBook = useOrderBookData(activeCoin);
    const activeChartSignal = activeCoin ? sentSignals.find(s => s.coinId === activeCoin.id && s.status === 'ACTIVE') : undefined;
    const lastCandle = chartData?.candles?.[chartData.candles.length - 1];
    const isDataReady = activeCoin && chartData && chartData.candles && chartData.candles.length > 0;

    return {
        isAuthenticated, authChecked, handleLogin, handleLogout,
        activeTab, setActiveTab, openTabs, showSettings, setShowSettings,
        showGlossary, setShowGlossary, showTracer, setShowTracer, showStrategyMethods, setShowStrategyMethods,
        showDashboardView, setShowDashboardView, glossaryTerm, setGlossaryTerm,
        isMobile, leftSidebarOpen, setLeftSidebarOpen, rightSidebarOpen, setRightSidebarOpen,
        showOrderBook, orderBookTab, setOrderBookTab, autoSignalEnabled, setAutoSignalEnabled,
        alertsEnabled, setAlertsEnabled, isFullScreen, chartMode, setChartMode, activeTool, setActiveTool,
        dashboardVisibility, setDashboardVisibility,
        hoverData, setHoverData, chartRef, chartSettings, setChartSettings,
        strategy, setStrategy, timeFrame, setTimeFrame, config, setConfig,
        telegramConfig, setTelegramConfig,
        marketCoins, loading, isReady, persistenceError: persistenceError || signalPersistenceError,
        saveConfigManual, sentSignals, liveStats,
        addSignal, removeSignal, strategyWeights, learningState, setLearningEnabled,
        recordReviewedSignal, reconcileReviewedSignals, marketData, scanningCoin, trackingReady,
        potentialCandidates, scanProgress, scanTotal, scanReady, isScanning, scanError,
        isOverview, activeCoin, chartData, tracerData,
        orderBookData: liveOrderBook.orderBookData, recentTrades: liveOrderBook.recentTrades,
        orderBookStatus: liveOrderBook.status, orderBookSource: liveOrderBook.source,
        orderBookUpdatedAt: liveOrderBook.updatedAt, orderBookError: liveOrderBook.error,
        activeChartSignal, lastCandle, isDataReady,
        handleSelectCoin, handleOpenChart, handleCloseTab, toggleFullScreen, 
        handlePublishFromTracer,
        addCustomCoin // EXPOSED
    };
};
