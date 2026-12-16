import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let evaluateStrategy;
let runBacktest;
let getSignalForCandle;
let calculateTradeTargets;
let isValidTradeSetup;
let calculateRiskPlan;
let calculateNetTargetProfit;
let getBacktestCandles;
let getSignalTransition;
let hasReliableCandleHistory;
let analyzeMarket;
let getSignalTypeFromScore;
let RiskCalculator;
let BacktestTab;
let getHoldoutSampleWarning;
let getBacktestRevision;
let StrategyTracerModal;
let OrderBook;
let CoinListItem;
let CoinTrendSparkline;
let ActiveSignalsTab;
let getSignalsForListTab;
let createStoredForecast;
let getForecastId;
let normalizeStoredForecast;
let buildPredictionChartData;
let withLearningEnabled;
let resolveReviewedSignals;
let getStrategyConfidenceAdjustment;
let migrateLearningState;
let getNextCandleTimestamp;
let getForecastPointStatus;
let createElement;
let renderToStaticMarkup;
let isEligibleMarketScanCoin;
let hasCompatibleCandleTimeFrame;
let evaluateMarketCoin;
let buildMarketBrief;
let fetchWithRetry;
let fetchMarketData;
let fetchMarketDepth;
let fetchFearGreedIndex;
let fetchVixIndex;
let classifyVix;
let buildDepthChartData;
let GLOSSARY_DATA;
let GlossaryModal;
let MARKET_TABLE_COLUMNS;
let mapBinance;
let mapCoinGecko;
let calculateMarketOverviewMetrics;
let calculateClassicDailyPivotLevels;
let MarketStats;
let MarketTable;
let MarketOverview;
let NewsTicker;
let ApiSettings;
let AppLayout;
let DashboardHeader;
let StrategyToolbar;
let loadCachedLiveCoins;
let fetchCandleHistory;
let fetchEconomicEvents;
let fetchCryptoNews;
let StrategyType;
let SignalType;
let TimeFrame;

before(async () => {
    server = await createServer({
        configFile: false,
        optimizeDeps: { noDiscovery: true, entries: [] },
        server: { middlewareMode: true, hmr: false },
        appType: 'custom'
    });

    [{ evaluateStrategy }, { runBacktest, getBacktestCandles, getSignalForCandle }, { calculateTradeTargets, isValidTradeSetup }, { calculateRiskPlan, calculateNetTargetProfit },     { analyzeMarket, getSignalTypeFromScore }, { StrategyType, SignalType, TimeFrame }] = await Promise.all([
        server.ssrLoadModule('/services/strategyAnalysis.ts'),
        server.ssrLoadModule('/services/backtester.ts'),
        server.ssrLoadModule('/services/tradeMath.ts'),
        server.ssrLoadModule('/services/riskCalculator.ts'),
        server.ssrLoadModule('/services/marketAnalyzer.ts'),
        server.ssrLoadModule('/types/enums.ts')
    ]);
    ({
        fetchWithRetry,
        fetchMarketData,
        fetchMarketDepth,
        fetchFearGreedIndex,
        fetchVixIndex,
        classifyVix,
        fetchCandleHistory,
        fetchEconomicEvents,
        fetchCryptoNews
    } =
        await server.ssrLoadModule('/services/api.ts'));
    ({ buildDepthChartData } = await server.ssrLoadModule('/components/DepthChart.tsx'));
    ({ GLOSSARY_DATA } = await server.ssrLoadModule('/constants/glossary.ts'));
    ({ MARKET_TABLE_COLUMNS } = await server.ssrLoadModule('/constants/tableConfig.ts'));
    ({ mapBinance, mapCoinGecko } = await server.ssrLoadModule('/services/mappers.ts'));
    ({ calculateMarketOverviewMetrics, calculateClassicDailyPivotLevels } =
        await server.ssrLoadModule('/services/marketOverviewMetrics.ts'));
    ({ default: MarketTable } = await server.ssrLoadModule('/components/market-overview/MarketTable.tsx'));
    ({ default: MarketOverview } = await server.ssrLoadModule('/components/MarketOverview.tsx'));
    ({ default: NewsTicker } = await server.ssrLoadModule('/components/NewsTicker.tsx'));
    ({ default: ApiSettings } = await server.ssrLoadModule('/components/settings/ApiSettings.tsx'));
    ({ default: MarketStats } = await server.ssrLoadModule('/components/sidebar/MarketStats.tsx'));
    ({ default: AppLayout } = await server.ssrLoadModule('/components/layout/AppLayout.tsx'));
    ({ default: DashboardHeader } = await server.ssrLoadModule('/components/DashboardHeader.tsx'));
    ({ default: StrategyToolbar } = await server.ssrLoadModule('/components/StrategyToolbar.tsx'));
    ({ loadCachedLiveCoins } = await server.ssrLoadModule('/hooks/useCoinData.ts'));
    ({ default: GlossaryModal } = await server.ssrLoadModule('/components/GlossaryModal.tsx'));
    ({ default: ActiveSignalsTab, getSignalsForListTab } =
        await server.ssrLoadModule('/components/signal-panel/ActiveSignalsTab.tsx'));
    ({
        createStoredForecast,
        getForecastId,
        getNextCandleTimestamp,
        getForecastPointStatus,
        normalizeStoredForecast
    } =
        await server.ssrLoadModule('/services/forecastEngine.ts'));
    ({ buildPredictionChartData } =
        await server.ssrLoadModule('/components/PredictionView.tsx'));
    ({
        withLearningEnabled,
        resolveReviewedSignals,
        getStrategyConfidenceAdjustment,
        migrateLearningState
    } = await server.ssrLoadModule('/services/internalLearning.ts'));
    ({ getSignalTransition } = await server.ssrLoadModule('/services/signalTracking.ts'));
    ({ default: RiskCalculator } = await server.ssrLoadModule('/components/RiskCalculator.tsx'));
    ({ default: BacktestTab, getHoldoutSampleWarning, getBacktestRevision } =
        await server.ssrLoadModule('/components/signal-panel/BacktestTab.tsx'));
    ({ default: StrategyTracerModal } = await server.ssrLoadModule('/components/StrategyTracerModal.tsx'));
    ({ default: OrderBook } = await server.ssrLoadModule('/components/OrderBook.tsx'));
    ({ default: CoinListItem } = await server.ssrLoadModule('/components/sidebar/CoinListItem.tsx'));
    ({ default: CoinTrendSparkline } =
        await server.ssrLoadModule('/components/ui/CoinTrendSparkline.tsx'));
    ({ createElement } = await import('react'));
    ({ renderToStaticMarkup } = await import('react-dom/server'));
    ({ hasReliableCandleHistory } = await server.ssrLoadModule('/services/marketDataQuality.ts'));
    ({ isEligibleMarketScanCoin, hasCompatibleCandleTimeFrame, evaluateMarketCoin } =
        await server.ssrLoadModule('/services/marketScanner.ts'));
    ({ buildMarketBrief } = await server.ssrLoadModule('/services/marketBrief.ts'));
});

after(async () => {
    await server?.close();
});

test('signal score thresholds map signed totals to directional signal types', () => {
    assert.equal(getSignalTypeFromScore(-80), SignalType.STRONG_SELL);
    assert.equal(getSignalTypeFromScore(-30), SignalType.SELL);
    assert.equal(getSignalTypeFromScore(-29), SignalType.NEUTRAL);
    assert.equal(getSignalTypeFromScore(30), SignalType.BUY);
    assert.equal(getSignalTypeFromScore(80), SignalType.STRONG_BUY);
});

const config = () => ({
    rsiPeriod: 14,
    rsiOverbought: 70,
    rsiOversold: 30,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
    riskRewardRatio: 4,
    investmentAmount: 1000,
    leverage: 10,
    slippage: 0.05,
    tradingFees: 0.1,
    apiSource: 'REST',
    activeApiId: 'coinmarketcap',
    backtestCandles: 300
});

const createCandles = (length = 220) => Array.from({ length }, (_, index) => {
    const close = 100 + index * 0.1;
    return {
        time: String(index),
        timestamp: index * 3_600_000,
        open: close,
        high: close + 1,
        low: close - 1,
        close,
        volume: 100,
        rsi: 25,
        macd: 0,
        signal: 0,
        histogram: 0,
        superTrend: close + 2,
        superTrendDirection: 'Bearish',
        atr: 1,
        choppiness: 50,
        ema50: close - 1,
        ema200: close - 2
    };
});

const DAY_MS = 24 * 60 * 60 * 1000;
const createDailyCandles = (length = 32) => Array.from({ length }, (_, index) => {
    const close = 100 + index;
    return {
        time: new Date(Date.UTC(2021, 0, 1) + index * DAY_MS).toISOString(),
        timestamp: Date.UTC(2021, 0, 1) + index * DAY_MS,
        open: close,
        high: close + 2,
        low: close - 2,
        close,
        volume: 100
    };
});

test('market overview computes seven-day change, realized volatility, and prior-day pivots from closed candles', () => {
    const candles = createDailyCandles(33);
    const firstTimestamp = candles[0].timestamp;
    const now = firstTimestamp + 32 * DAY_MS;
    const completed = candles.slice(0, 32);
    const metrics = calculateMarketOverviewMetrics(
        candles,
        140,
        'TESTUSDT',
        'TESTUSDT',
        StrategyType.RSI,
        config(),
        undefined,
        now
    );
    const expectedChange = (completed[31].close / completed[24].close - 1) * 100;
    const returns = completed.slice(-31).slice(1).map((candle, index) =>
        Math.log(candle.close / completed.slice(-31)[index].close)
    );
    const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
    const expectedVolatility = Math.sqrt(
        returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (returns.length - 1)
    ) * Math.sqrt(365) * 100;
    const expectedPivots = calculateClassicDailyPivotLevels(completed[31], 140);

    assert.ok(Math.abs(metrics.change7d - expectedChange) < 1e-10);
    assert.ok(Math.abs(metrics.realizedVolatility30d - expectedVolatility) < 1e-10);
    assert.deepEqual(
        { nextSupport: metrics.nextSupport, nextResistance: metrics.nextResistance },
        expectedPivots
    );
    assert.deepEqual(calculateClassicDailyPivotLevels(
        { high: 120, low: 80, close: 100 },
        110
    ), { nextSupport: 100, nextResistance: 120 });
});

test('market overview only produces strategy and forecast metrics with sufficient real daily history', () => {
    const candles = createDailyCandles(80).map((candle, index) => {
        const close = 100 + index * 0.1 + Math.sin(index / 3);
        return { ...candle, open: close, close, high: close + 1, low: close - 1 };
    });
    const completeHistory = calculateMarketOverviewMetrics(
        candles,
        candles[candles.length - 1].close,
        'TESTUSDT',
        'TESTUSDT',
        StrategyType.RSI,
        config(),
        undefined,
        candles[0].timestamp + candles.length * DAY_MS
    );
    assert.ok(completeHistory.technicalRating);
    assert.ok(Number.isFinite(completeHistory.prediction1d));
    assert.ok(Number.isFinite(completeHistory.prediction1w));
    assert.ok(completeHistory.trend);

    const simulated = candles.map(candle => ({ ...candle }));
    simulated[20].dataQuality = 'simulated';
    assert.deepEqual(calculateMarketOverviewMetrics(
        simulated, 120, 'TESTUSDT', 'TESTUSDT', StrategyType.RSI, config(), undefined,
        candles[0].timestamp + candles.length * DAY_MS
    ), {});

    const missingDay = candles.filter((_, index) => index !== 10);
    assert.deepEqual(calculateMarketOverviewMetrics(
        missingDay, 120, 'TESTUSDT', 'TESTUSDT', StrategyType.RSI, config(), undefined,
        candles[0].timestamp + candles.length * DAY_MS
    ), {});
});

test('selected strategy uses its own signal logic', () => {
    const candles = createCandles();
    const rsi = evaluateStrategy(candles, config(), StrategyType.RSI);
    const hybrid = evaluateStrategy(candles, config(), StrategyType.HYBRID);

    assert.ok(rsi.score >= 30);
    assert.ok(hybrid.score < 30);
});

test('Ichimoku backtests wait for the full indicator warm-up and live analysis reports the requirement', () => {
    const candles = Array.from({ length: 78 }, (_, index) => {
        const close = 100 + index;
        return {
            time: String(index),
            timestamp: index * 60_000,
            open: close,
            high: close + 1,
            low: close - 1,
            close,
            volume: 100,
            tenkan: close,
            kijun: close - 1,
            kumoA: close - 2,
            kumoB: close - 3
        };
    });

    assert.equal(
        getSignalForCandle(candles, 76, StrategyType.ICHIMOKU, config()).type,
        SignalType.NEUTRAL
    );
    assert.equal(
        getSignalForCandle(candles, 77, StrategyType.ICHIMOKU, config()).type,
        SignalType.BUY
    );
    const insufficient = analyzeMarket(candles.slice(0, 77), config(), StrategyType.ICHIMOKU);
    assert.equal(insufficient.type, SignalType.NEUTRAL);
    assert.match(insufficient.reason[0], /requires at least 78 candles/i);
});

test('Ichimoku backtests begin evaluating signals after the 78-candle warm-up', () => {
    const candles = Array.from({ length: 180 }, (_, index) => {
        const close = 100 + index;
        return {
            time: String(index),
            timestamp: index * 60_000,
            open: close,
            high: close + 1,
            low: close - 1,
            close,
            volume: 100,
            tenkan: close,
            kijun: close - 1,
            kumoA: close - 2,
            kumoB: close - 3
        };
    });

    const backtest = runBacktest(candles, StrategyType.ICHIMOKU, config());
    assert.ok(backtest.totalTrades > 0);
});

test('analysis does not invent multi-timeframe data and classifies a confirmed trend', () => {
    const candles = createCandles();
    const result = analyzeMarket(candles, config(), StrategyType.RSI);
    const strategyScore = evaluateStrategy(candles, config(), StrategyType.RSI).score;

    assert.deepEqual(result.mtf, {
        m15: 'Unavailable',
        h1: 'Unavailable',
        h4: 'Unavailable'
    });
    assert.equal(result.marketPhase, 'Markup');
    assert.equal(result.strategyScore, strategyScore);
    assert.equal(result.technicalScore, Math.round(Math.abs(strategyScore)));
});

test('market analysis uses supplied closed higher-timeframe candles without fabricating missing intervals', () => {
    const candles = createCandles();
    const result = analyzeMarket(candles, config(), StrategyType.RSI, undefined, {
        timeFrame: TimeFrame.M15,
        multiTimeframeCandles: {
            [TimeFrame.H1]: candles
        }
    });

    assert.notEqual(result.mtf.h1, 'Unavailable');
    assert.equal(result.mtf.m15, 'Unavailable');
    assert.equal(result.mtf.h4, 'Unavailable');
});

test('market brief explains available indicator evidence and reports missing MACD warmup honestly', () => {
    const candles = createCandles(80).map((candle, index) => ({
        ...candle,
        ema50: candle.close - 1,
        ema200: candle.close - 2,
        macd: 2,
        signal: 3,
        histogram: -1,
        rsi: 72,
        upperBand: candle.close + 4,
        middleBand: candle.close + 1,
        lowerBand: candle.close - 4,
        candlePattern: index === 78 ? 'Bearish Engulfing' : null,
        patternDirection: index === 78 ? 'Bearish' : undefined
    }));
    const signal = {
        type: SignalType.SELL,
        technicalScore: 65,
        strategyScore: -65,
        mtf: { m15: 'Unavailable', h1: 'Unavailable', h4: 'Unavailable' },
        reason: [],
        backtest: { totalTrades: 0, winRate: 0, profitFactor: 0, maxDrawdown: 0, netProfit: 0, trades: [] }
    };
    const brief = buildMarketBrief(
        'BTCUSDT',
        StrategyType.MACD,
        TimeFrame.H1,
        candles,
        signal,
        null,
        { enabled: true, history: [], reviewedSignals: [], experimentalScenarios: [] }
    );

    assert.equal(brief.bias, 'نزولی');
    assert.match(brief.evidence.find(item => item.title === 'MACD').detail, /زیر خط سیگنال/);
    assert.match(brief.evidence.find(item => item.title === 'RSI').detail, /اشباع خرید/);
    assert.match(brief.evidence.find(item => item.title === 'الگوی کندلی').detail, /پوشای نزولی/);
    assert.match(brief.evidence.find(item => item.title === 'الگوی کندلی').detail, /به‌تنهایی سیگنال نیست/);

    const insufficientWarmup = buildMarketBrief(
        'BTCUSDT',
        StrategyType.MACD,
        TimeFrame.H1,
        candles.map(candle => ({ ...candle, signal: undefined })),
        signal,
        null,
        { enabled: true, history: [], reviewedSignals: [], experimentalScenarios: [] }
    );
    assert.match(insufficientWarmup.evidence.find(item => item.title === 'MACD').detail, /۳۴ کندل/);
});

test('estimated or simulated candles cannot produce a trade signal or backtest', () => {
    const candles = createCandles();
    candles[0].dataQuality = 'simulated';

    const signal = analyzeMarket(candles, config(), StrategyType.RSI);
    const backtest = runBacktest(candles, StrategyType.RSI, config());

    assert.equal(signal.type, SignalType.NEUTRAL);
    assert.match(signal.reason[0], /analysis disabled/i);
    assert.equal(backtest.totalTrades, 0);
});

test('only non-empty candle histories without estimated or simulated data are reliable', () => {
    const candles = createCandles();

    assert.equal(hasReliableCandleHistory(candles), true);
    assert.equal(hasReliableCandleHistory([]), false);
    assert.equal(hasReliableCandleHistory([{ ...candles[0], dataQuality: 'estimated' }]), false);
    assert.equal(hasReliableCandleHistory([{ ...candles[0], dataQuality: 'simulated' }]), false);
    assert.equal(hasReliableCandleHistory([{ ...candles[0], high: candles[0].close - 1 }]), false);
    assert.equal(hasReliableCandleHistory([{ ...candles[0], close: Number.NaN }]), false);
});

test('all-market scanner accepts only fresh live coins and matching real candle intervals', () => {
    const now = Date.now();
    const liveCoin = {
        id: 'bitcoin',
        symbol: 'BTCUSDT',
        currentPrice: 100,
        priceSource: 'live',
        priceUpdatedAt: now
    };
    const candles = createCandles(220).map((candle, index) => {
        const close = 200 - index * 0.1;
        return {
            ...candle,
            timestamp: now - (219 - index) * 3_600_000,
            open: close,
            high: close + 1,
            low: close - 1,
            close
        };
    });

    assert.equal(isEligibleMarketScanCoin(liveCoin), true);
    assert.equal(isEligibleMarketScanCoin({ ...liveCoin, priceSource: 'mock' }), false);
    assert.equal(isEligibleMarketScanCoin({ ...liveCoin, priceSource: undefined }), false);
    assert.equal(isEligibleMarketScanCoin({ ...liveCoin, currentPrice: 0 }), false);
    assert.equal(hasCompatibleCandleTimeFrame(candles, TimeFrame.H1), true);
    assert.equal(hasCompatibleCandleTimeFrame(candles, TimeFrame.M15), false);

    candles[0].dataQuality = 'simulated';
    const evaluation = evaluateMarketCoin(
        liveCoin,
        candles,
        config(),
        StrategyType.RSI,
        TimeFrame.H1,
        undefined,
        true,
        now
    );
    assert.equal(evaluation.hasReliableData, false);
    assert.equal(evaluation.candidate, null);
    assert.equal(evaluation.autoSignal, null);
});

test('background scanner analysis can skip the expensive backtest', () => {
    const result = analyzeMarket(
        createCandles(),
        config(),
        StrategyType.RSI,
        undefined,
        { includeBacktest: false }
    );

    assert.equal(result.backtest.totalTrades, 0);
    assert.deepEqual(result.backtest.trades, []);
});

test('stored prediction is reproducible and isolated by coin, strategy, and timeframe', () => {
    const source = createCandles(60);
    const before = structuredClone(source);
    const signal = { type: SignalType.BUY, technicalScore: 72 };
    const forecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        signal,
        1234
    );
    const sameForecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        signal,
        1234
    );
    const sellForecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        { type: SignalType.SELL, technicalScore: 72 },
        1234
    );

    assert.equal(forecast.forecastPoints.length, 12);
    assert.equal(forecast.modelVersion, 5);
    assert.equal(forecast.forecastPoints[0].timestamp, source.at(-1).timestamp + 3_600_000);
    assert.ok(forecast.forecastPoints.every(point =>
        !('open' in point) && !('high' in point) && !('low' in point) && !('volume' in point)
    ));
    assert.ok(forecast.forecastPoints.every(point =>
        point.uncertaintyLower < point.close && point.close < point.uncertaintyUpper
    ));
    assert.deepEqual(forecast.forecastPoints, sameForecast.forecastPoints);
    assert.ok(forecast.forecastPoints[0].close > sellForecast.forecastPoints[0].close);
    assert.ok(forecast.forecastPoints.at(-1).close > source.at(-1).close);
    assert.ok(sellForecast.forecastPoints.at(-1).close < source.at(-1).close);
    assert.deepEqual(forecast.signalSnapshot, {
        type: SignalType.BUY,
        technicalScore: 72,
        strategyScore: 72
    });

    const neutralForecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        { type: SignalType.NEUTRAL, technicalScore: 0 },
        1234
    );
    assert.ok(neutralForecast.forecastPoints.every(point => point.close === source.at(-1).close));
    const neutralChartData = buildPredictionChartData(neutralForecast);
    assert.ok(neutralChartData.every(point => point.projectedClose === undefined));
    assert.ok(neutralForecast.forecastPoints.some(point =>
        point.uncertaintyLower < point.close && point.close < point.uncertaintyUpper
    ));
    const weakBullishForecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        { type: SignalType.NEUTRAL, technicalScore: 29, strategyScore: 29 },
        1234
    );
    const weakBearishForecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        { type: SignalType.NEUTRAL, technicalScore: 29, strategyScore: -29 },
        1234
    );
    assert.ok(weakBullishForecast.forecastPoints.at(-1).close > source.at(-1).close);
    assert.ok(weakBearishForecast.forecastPoints.at(-1).close < source.at(-1).close);
    assert.ok(buildPredictionChartData(weakBullishForecast)
        .some(point => point.projectedClose !== undefined));

    const {
        forecastPoints,
        signalSnapshot: _signalSnapshot,
        modelVersion: _modelVersion,
        ...forecastMetadata
    } = forecast;
    const migratedForecast = normalizeStoredForecast({
        ...forecastMetadata,
        forecastCandles: forecastPoints.map(point => ({
            ...point,
            confidenceUpper: point.uncertaintyUpper,
            confidenceLower: point.uncertaintyLower
        }))
    });
    assert.deepEqual(migratedForecast.forecastPoints, forecastPoints);
    assert.equal(migratedForecast.modelVersion, 1);
    assert.equal(migratedForecast.signalSnapshot, null);
    assert.equal('forecastCandles' in migratedForecast, false);

    const firstPoint = forecast.forecastPoints[0];
    const chartData = buildPredictionChartData({
        ...forecast,
        observations: [{
            timestamp: firstPoint.timestamp,
            actualClose: firstPoint.close * 1.01,
            closeErrorPercent: 1
        }]
    });
    assert.equal(chartData[0].projectedClose, undefined);
    assert.equal(chartData[source.length - 1].projectedClose, source.at(-1).close);
    assert.equal(chartData[source.length].projectedClose, firstPoint.close);
    assert.equal(chartData[source.length].candleBody, undefined);
    assert.equal(chartData[source.length].actualClose, firstPoint.close * 1.01);
    assert.notEqual(getForecastId('BTCUSDT', StrategyType.RSI, TimeFrame.H1),
        getForecastId('BTCUSDT', StrategyType.MACD, TimeFrame.H1));
    assert.notEqual(getForecastId('BTCUSDT', StrategyType.RSI, TimeFrame.H1),
        getForecastId('BTCUSDT', StrategyType.RSI, TimeFrame.H4));
    assert.deepEqual(source, before);
});

test('forecast does not invent drift or uncertainty when historical returns are flat', () => {
    const source = createCandles(60).map(candle => ({
        ...candle,
        open: 100,
        high: 100,
        low: 100,
        close: 100
    }));
    const forecast = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        { type: SignalType.BUY, technicalScore: 72 },
        1234
    );

    assert.ok(forecast.forecastPoints.every(point =>
        point.close === 100 && point.uncertaintyLower === 100 && point.uncertaintyUpper === 100
    ));
    assert.ok(buildPredictionChartData(forecast).every(point => point.projectedClose === undefined));
});

test('forecast adjusts directional projections using forward outcomes from similar historical patterns', () => {
    const pattern = [0.002, -0.001, 0.003, -0.002, 0.001, 0.002, -0.001, 0.003];
    const createPatternHistory = futureReturn => {
        const returns = [];
        for (let cycle = 0; cycle < 8; cycle++) {
            returns.push(...pattern, ...Array(12).fill(futureReturn));
        }
        returns.push(...pattern);

        let close = 100;
        const candles = [{
            time: '0',
            timestamp: 0,
            open: close,
            high: close * 1.001,
            low: close * 0.999,
            close,
            volume: 100
        }];
        for (const [index, candleReturn] of returns.entries()) {
            const open = close;
            close *= Math.exp(candleReturn);
            candles.push({
                time: String(index + 1),
                timestamp: (index + 1) * 3_600_000,
                open,
                high: Math.max(open, close) * 1.001,
                low: Math.min(open, close) * 0.999,
                close,
                volume: 100
            });
        }
        return candles;
    };
    const positiveHistory = createPatternHistory(0.004);
    const negativeHistory = createPatternHistory(-0.004);
    const signal = { type: SignalType.BUY, technicalScore: 72, strategyScore: 72 };
    const positiveForecast = createStoredForecast(
        'BTCUSDT', 'BTCUSDT', StrategyType.RSI, TimeFrame.H1, positiveHistory, signal
    );
    const negativeForecast = createStoredForecast(
        'BTCUSDT', 'BTCUSDT', StrategyType.RSI, TimeFrame.H1, negativeHistory, signal
    );
    const positiveMove = positiveForecast.forecastPoints.at(-1).close /
        positiveHistory.at(-1).close;
    const negativeMove = negativeForecast.forecastPoints.at(-1).close /
        negativeHistory.at(-1).close;

    assert.ok(positiveMove > negativeMove);
});

test('forecast calibration dampens direction and widens its range after repeated realized errors', () => {
    const source = createCandles(60);
    const signal = { type: SignalType.BUY, technicalScore: 72, strategyScore: 72 };
    const baseline = createStoredForecast(
        'BTCUSDT', 'BTCUSDT', StrategyType.RSI, TimeFrame.H1, source, signal, 1234
    );
    const priorObservations = Array.from({ length: 8 }, (_, index) => ({
        timestamp: index * 3_600_000,
        actualClose: 110,
        closeErrorPercent: 20
    }));
    const calibrated = createStoredForecast(
        'BTCUSDT',
        'BTCUSDT',
        StrategyType.RSI,
        TimeFrame.H1,
        source,
        signal,
        1234,
        priorObservations
    );
    const baseClose = source.at(-1).close;

    assert.ok(
        calibrated.forecastPoints.at(-1).close / baseClose <
        baseline.forecastPoints.at(-1).close / baseClose
    );
    assert.ok(
        calibrated.forecastPoints.at(-1).uncertaintyUpper >
        baseline.forecastPoints.at(-1).uncertaintyUpper
    );
});

test('forecast candle outcomes distinguish confirmed, failed, forming, upcoming, and missing data', () => {
    const point = {
        time: '',
        timestamp: 0,
        close: 100,
        uncertaintyLower: 90,
        uncertaintyUpper: 110
    };

    assert.equal(getForecastPointStatus(point, {
        timestamp: 0,
        actualClose: 110,
        closeErrorPercent: 10
    }, TimeFrame.H1, 0), 'confirmed');
    assert.equal(getForecastPointStatus(point, {
        timestamp: 0,
        actualClose: 111,
        closeErrorPercent: 11
    }, TimeFrame.H1, 0), 'unconfirmed');
    assert.equal(getForecastPointStatus(point, undefined, TimeFrame.H1, 1_000), 'forming');
    assert.equal(getForecastPointStatus(
        { ...point, timestamp: 10_000_000 },
        undefined,
        TimeFrame.H1,
        1_000
    ), 'upcoming');
    assert.equal(getForecastPointStatus(point, undefined, TimeFrame.H1, 3_600_000), 'missing');
});

test('internal learning calibrates only from enough matching closed outcomes', () => {
    const records = [
        {
            signalId: 'one', coinId: 'BTCUSDT', symbol: 'BTCUSDT', strategy: 'RSI',
            timeFrame: TimeFrame.H1, direction: 'LONG', outcome: 'WIN',
            result: 'TP3_HIT', realizedR: 2, closedAt: 100
        },
        {
            signalId: 'two', coinId: 'BTCUSDT', symbol: 'BTCUSDT', strategy: 'RSI',
            timeFrame: TimeFrame.H1, direction: 'SHORT', outcome: 'LOSS',
            result: 'SL_HIT', realizedR: -1, closedAt: 200
        }
    ];
    const initial = { enabled: false, history: records, reviewedSignals: [], experimentalScenarios: [] };
    const enabled = withLearningEnabled(initial, true);
    const disabled = withLearningEnabled(enabled, false);

    assert.equal(enabled.experimentalScenarios.length, 1);
    assert.equal(enabled.experimentalScenarios[0].sampleCount, 2);
    assert.equal(enabled.experimentalScenarios[0].winRate, 50);
    assert.equal(enabled.experimentalScenarios[0].averageR, 0.5);
    assert.equal(enabled.experimentalScenarios[0].confidenceAdjustment, 1);
    assert.equal(disabled.enabled, false);
    assert.deepEqual(disabled.experimentalScenarios, enabled.experimentalScenarios);
    assert.equal(getStrategyConfidenceAdjustment(records, 'RSI', TimeFrame.H1, true).adjustment, 1);
    assert.equal(getStrategyConfidenceAdjustment(records, 'RSI', TimeFrame.H1, true).sampleCount, 2);

    const enoughWins = Array.from({ length: 8 }, (_, index) => ({
        ...records[0],
        signalId: `win-${index}`,
        closedAt: 300 + index
    }));
    const calibration = getStrategyConfidenceAdjustment(enoughWins, 'RSI', TimeFrame.H1, true);
    assert.equal(calibration.sampleCount, 8);
    assert.ok(calibration.adjustment > 1);
    assert.ok(calibration.adjustment <= 1.15);
    assert.equal(getStrategyConfidenceAdjustment(enoughWins, 'MACD', TimeFrame.H1, true).adjustment, 1);
    assert.equal(getStrategyConfidenceAdjustment(enoughWins, 'RSI', TimeFrame.M15, true).adjustment, 1);
    assert.equal(getStrategyConfidenceAdjustment(enoughWins, 'RSI', TimeFrame.H1, false).adjustment, 1);

    const migrated = migrateLearningState({ enabled: false, history: records });
    assert.equal(migrated.enabled, true);
    assert.equal(migrated.calibrationVersion, 1);
    assert.deepEqual(migrateLearningState({ ...migrated, enabled: false }), {
        ...migrated,
        enabled: false
    });
});

test('market analysis applies bounded local calibration only after the minimum sample count', () => {
    const candles = createCandles();
    const baseline = analyzeMarket(candles, config(), StrategyType.RSI);
    const learned = analyzeMarket(candles, config(), StrategyType.RSI, undefined, {
        confidenceAdjustment: 5,
        learningSampleCount: 8
    });
    const insufficient = analyzeMarket(candles, config(), StrategyType.RSI, undefined, {
        confidenceAdjustment: 1.15,
        learningSampleCount: 4
    });

    assert.equal(learned.strategyScore, baseline.strategyScore * 1.15);
    assert.equal(learned.technicalScore, Math.round(Math.abs(baseline.strategyScore * 1.15)));
    assert.equal(insufficient.strategyScore, baseline.strategyScore);
    assert.equal(insufficient.type, baseline.type);
    assert.match(learned.reason.at(-1), /local outcome calibration 1\.15x from 8 closed signals/i);
    assert.doesNotMatch(insufficient.reason.join(' '), /outcome calibration/i);
});

test('background scanner applies local calibration to candidates and auto-tracked signals', () => {
    const now = Date.now();
    const candles = createCandles(220).map((candle, index) => ({
        ...candle,
        timestamp: now - (219 - index) * 3_600_000
    }));
    const coin = {
        id: 'bitcoin',
        symbol: 'BTCUSDT',
        currentPrice: 100,
        priceSource: 'live',
        priceUpdatedAt: now
    };
    const baseline = evaluateMarketCoin(
        coin, candles, config(), StrategyType.RSI, TimeFrame.H1, undefined, true, now
    );
    const learned = evaluateMarketCoin(
        coin, candles, config(), StrategyType.RSI, TimeFrame.H1, undefined, true, now, 1.15, 8
    );

    assert.equal(baseline.hasReliableData, true);
    assert.equal(baseline.candidate, null);
    assert.ok(learned.candidate);
    assert.ok(learned.candidate.score >= 30);
    assert.ok(learned.autoSignal);
});

test('reviewed signals are compared only with later closed candles and resolve conservatively', () => {
    const baseRecord = {
        id: 'BTCUSDT::RSI::1h::1000',
        coinId: 'BTCUSDT',
        symbol: 'BTCUSDT',
        strategy: 'RSI',
        timeFrame: TimeFrame.H1,
        direction: 'LONG',
        entryPrice: 100,
        stopLoss: 95,
        takeProfit3: 110,
        score: 80,
        candleTimestamp: 1000,
        reviewedAt: 1000,
        outcome: 'PENDING'
    };
    const candles = [
        { timestamp: 1000, low: 90, high: 120 },
        { timestamp: 2000, low: 99, high: 111 },
        { timestamp: 3000, low: 90, high: 111 }
    ];
    const result = resolveReviewedSignals([
        baseRecord,
        { ...baseRecord, id: 'ambiguous', takeProfit3: 200, direction: 'LONG' }
    ], candles);

    assert.equal(result[0].outcome, 'WIN');
    assert.equal(result[0].exitPrice, 110);
    assert.equal(result[0].realizedR, 2);
    assert.equal(result[0].closedAt, 2000);
    assert.equal(result[1].outcome, 'LOSS');
    assert.equal(result[1].exitPrice, 95);
    assert.equal(getNextCandleTimestamp(TimeFrame.MN1, Date.UTC(2026, 0, 1)), Date.UTC(2026, 1, 1));
});

test('public market list loads from the no-key Binance endpoint and is marked live', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        const requestUrl = String(url);
        requestedUrls.push(requestUrl);
        if (requestUrl.includes('api.coingecko.com')) {
            return Response.json([{
                id: 'test-coin',
                symbol: 'xyz',
                name: 'Test Coin',
                image: 'https://example.test/xyz.png',
                current_price: 42,
                price_change_percentage_24h: 1,
                market_cap: 500,
                fully_diluted_valuation: 1000,
                ath: 100
            }, {
                id: 'duplicate-one',
                symbol: 'dup',
                name: 'Duplicate One',
                current_price: 10,
                price_change_percentage_24h: 1,
                market_cap: 50,
                fully_diluted_valuation: 100,
                ath: 20
            }, {
                id: 'duplicate-two',
                symbol: 'dup',
                name: 'Duplicate Two',
                current_price: 11,
                price_change_percentage_24h: 1,
                market_cap: 60,
                fully_diluted_valuation: 120,
                ath: 22
            }]);
        }
        return Response.json([{
            symbol: 'XYZUSDT',
            lastPrice: '65000',
            priceChangePercent: '1.2',
            quoteVolume: '1000000'
        }, {
            symbol: 'DUPUSDT',
            lastPrice: '10',
            priceChangePercent: '0.5',
            quoteVolume: '1000'
        }]);
    };

    try {
        const coins = await fetchMarketData({ ...config(), activeApiId: 'binance' });
        assert.equal(coins.length, 2);
        const testCoin = coins.find(coin => coin.symbol === 'XYZUSDT');
        const ambiguousCoin = coins.find(coin => coin.symbol === 'DUPUSDT');
        assert.ok(testCoin);
        assert.ok(ambiguousCoin);
        assert.equal(testCoin.priceSource, 'live');
        assert.equal(testCoin.currentPrice, 65000);
        assert.equal(testCoin.marketCap, '500');
        assert.equal(testCoin.marketCapToFdv, 50);
        assert.equal(testCoin.athPrice, 100);
        assert.equal(testCoin.athDistance, 64900);
        assert.equal(ambiguousCoin.marketCap, undefined);
        assert.equal(ambiguousCoin.athPrice, undefined);
        assert.match(requestedUrls[0], /^https:\/\/data-api\.binance\.vision\//);
        assert.ok(requestedUrls.some(url => url.includes('api.coingecko.com/api/v3/coins/markets')));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('public market list automatically fails over from blocked Binance to KuCoin', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        const requestUrl = String(url);
        requestedUrls.push(requestUrl);
        if (requestUrl.startsWith('https://api.kucoin.com/')) {
            return Response.json({
                code: '200000',
                data: {
                    ticker: [{
                        symbol: 'BTC-USDT',
                        last: '65000',
                        changeRate: '0.012',
                        volValue: '1000000'
                    }]
                }
            });
        }
        throw new Error('Provider blocked by network');
    };

    try {
        const coins = await fetchMarketData({ ...config(), activeApiId: 'binance' });
        assert.equal(coins.length, 1);
        assert.equal(coins[0].symbol, 'BTCUSDT');
        assert.equal(coins[0].marketDataProvider, 'kucoin');
        assert.ok(requestedUrls.some(url => url.startsWith('https://data-api.binance.vision/')));
        assert.ok(requestedUrls.some(url => url.startsWith('https://api.kucoin.com/')));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('KuCoin market data can be selected and normalized to the app market format', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        requestedUrls.push(String(url));
        return Response.json({
            code: '200000',
            data: {
                ticker: [{
                    symbol: 'BTC-USDT',
                    last: '65000',
                    changeRate: '0.012',
                    volValue: '1000000'
                }]
            }
        });
    };

    try {
        const coins = await fetchMarketData({ ...config(), activeApiId: 'kucoin' });
        assert.equal(coins.length, 1);
        assert.equal(coins[0].symbol, 'BTCUSDT');
        assert.equal(coins[0].change24h, 1.2);
        assert.match(requestedUrls[0], /^https:\/\/api\.kucoin\.com\//);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('Bybit spot ticker data can be selected and normalized', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        requestedUrls.push(String(url));
        return Response.json({
            retCode: 0,
            result: {
                list: [{
                    symbol: 'ETHUSDT',
                    lastPrice: '3000',
                    price24hPcnt: '-0.025',
                    turnover24h: '2500000'
                }]
            }
        });
    };

    try {
        const coins = await fetchMarketData({ ...config(), activeApiId: 'bybit' });
        assert.equal(coins.length, 1);
        assert.equal(coins[0].symbol, 'ETHUSDT');
        assert.equal(coins[0].change24h, -2.5);
        assert.match(requestedUrls[0], /^https:\/\/api\.bybit\.com\/v5\/market\/tickers/);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('CoinMarketCap listings are accepted when anonymous access is available', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        requestedUrls.push(String(url));
        return Response.json({
            status: { error_code: 0 },
            data: [{
                id: 1,
                name: 'Bitcoin',
                symbol: 'BTC',
                quote: [{
                    symbol: 'USD',
                    price: 65000,
                    percent_change_24h: 2,
                    volume_24h: 1000000,
                    market_cap: 1200000000000
                }]
            }]
        });
    };

    try {
        const coins = await fetchMarketData({ ...config(), activeApiId: 'coinmarketcap' });
        assert.equal(coins.length, 1);
        assert.equal(coins[0].symbol, 'BTCUSDT');
        assert.equal(coins[0].currentPrice, 65000);
        assert.equal(coins[0].marketCap, '1.20T');
        assert.equal(coins[0].athDistance, undefined);
        assert.equal(coins[0].fundamentalScore, undefined);
        assert.equal(coins[0].prediction1d, undefined);
        assert.equal(coins[0].marketDataProvider, 'coinmarketcap');
        assert.match(requestedUrls[0], /public-api\/v3\/cryptocurrency\/listings\/latest/);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('default market source tries CoinMarketCap first and falls back on anonymous rate limits', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        const requestUrl = String(url);
        requestedUrls.push(requestUrl);
        if (requestUrl.includes('coinmarketcap.com')) {
            return Response.json({
                status: { error_code: 1022, error_message: 'Anonymous access rate limited' }
            }, { status: 429 });
        }
        if (requestUrl.startsWith('https://data-api.binance.vision/')) {
            return Response.json([{
                symbol: 'BTCUSDT',
                lastPrice: '65000',
                priceChangePercent: '2',
                quoteVolume: '1000000'
            }]);
        }
        return Response.json([]);
    };

    try {
        const coins = await fetchMarketData(config());
        assert.equal(coins.length, 1);
        assert.equal(coins[0].marketDataProvider, 'binance');
        assert.ok(requestedUrls[0].includes('coinmarketcap.com'));
        assert.ok(requestedUrls.some(url => url.startsWith('https://data-api.binance.vision/')));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('market mappers leave unsupported metrics empty and calculate ATH only from a real ATH value', () => {
    const binanceCoin = mapBinance({
        symbol: 'BTCUSDT',
        lastPrice: '65000',
        priceChangePercent: '2.5',
        quoteVolume: '2500000'
    });
    assert.ok(binanceCoin);
    assert.equal(binanceCoin.vol24h, '2.50M');
    assert.equal(binanceCoin.marketCap, undefined);
    assert.equal(binanceCoin.athDistance, undefined);
    assert.equal(binanceCoin.technicalRating, undefined);
    assert.equal(binanceCoin.nextSupport, undefined);
    assert.equal(binanceCoin.prediction1w, undefined);
    assert.equal(mapBinance({
        symbol: 'BTCUSDT',
        lastPrice: 'invalid',
        priceChangePercent: '2.5',
        quoteVolume: '2500000'
    }), null);

    const coinGeckoCoin = mapCoinGecko({
        id: 'bitcoin',
        symbol: 'btc',
        name: 'Bitcoin',
        current_price: 50000,
        price_change_percentage_24h: -1,
        market_cap: 1000000000000,
        total_volume: 25000000000,
        ath: 100000
    });
    assert.ok(coinGeckoCoin);
    assert.equal(coinGeckoCoin.athDistance, -50);
    assert.equal(coinGeckoCoin.prediction1d, undefined);
});

test('Market Overview keeps all columns and hides sample or unavailable market values', () => {
    assert.deepEqual(MARKET_TABLE_COLUMNS.map(column => column.key), [
        'name', 'currentPrice', 'prediction1d', 'prediction1w', 'change24h', 'history',
        'technicalRating', 'change7d', 'trend', 'tradeCount24h', 'vol24h', 'marketCap',
        'marketCapToFdv', 'realizedVolatility30d', 'nextSupport', 'nextResistance', 'athDistance'
    ]);

    const liveCoin = mapBinance({
        symbol: 'BTCUSDT',
        lastPrice: '65000',
        priceChangePercent: '2.5',
        quoteVolume: '2500000'
    });
    assert.ok(liveCoin);
    const liveTable = renderToStaticMarkup(createElement(MarketTable, {
        coins: [liveCoin],
        strategy: StrategyType.RSI,
        config: config(),
        onSelectCoin: () => {}
    }));
    assert.match(liveTable, /ATH Dist/);
    assert.match(liveTable, /7D Change/);
    assert.match(liveTable, /MCap\/FDV/);
    assert.match(liveTable, /30D Volatility/);
    assert.match(liveTable, />—<\/td>/);
    assert.doesNotMatch(liveTable, />0\.0%<\/td>/);
    assert.doesNotMatch(liveTable, /Recommended Opportunities \(Fundamental &amp; AI Picks\)/);

    const sampleTable = renderToStaticMarkup(createElement(MarketTable, {
        coins: [{ ...liveCoin, priceSource: 'mock' }],
        strategy: StrategyType.RSI,
        config: config(),
        onSelectCoin: () => {}
    }));
    assert.match(sampleTable, /Live market data is unavailable; sample values are hidden\./);
    assert.doesNotMatch(sampleTable, />65,000<\/td>/);
});

test('Market Overview no longer renders a separate view-switcher bar', () => {
    const html = renderToStaticMarkup(createElement(MarketOverview, {
        coins: [],
        activeView: 'MARKET',
        strategy: StrategyType.RSI,
        config: config(),
        onSelectCoin: () => {}
    }));

    assert.doesNotMatch(html, />Market Overview<\/button>/);
    assert.doesNotMatch(html, /My Assets \(Portfolio\)/);
});

test('Market Overview renders the portfolio selected from the external header', () => {
    const html = renderToStaticMarkup(createElement(MarketOverview, {
        coins: [],
        activeView: 'PORTFOLIO',
        onSelectCoin: () => {}
    }));

    assert.match(html, /Your Assets/);
});

test('live depth data normalizes Binance levels and aggressor trades', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    const requestOptions = [];
    globalThis.fetch = async (url, options) => {
        requestedUrls.push(String(url));
        requestOptions.push(options);
        if (String(url).includes('/depth?')) {
            return Response.json({
                bids: [['65000', '2'], ['64999', '3']],
                asks: [['65001', '1'], ['65002', '4']]
            });
        }
        return Response.json([
            { price: '65001', qty: '0.5', time: 1700000000000, isBuyerMaker: true },
            { price: '65002', qty: '0.25', time: 1700000001000, isBuyerMaker: false }
        ]);
    };

    try {
        const snapshot = await fetchMarketDepth({ symbol: 'BTCUSDT', marketDataProvider: 'binance' });
        assert.equal(snapshot.provider, 'binance');
        assert.deepEqual(snapshot.bids.map(level => [level.price, level.total]), [[65000, 2], [64999, 5]]);
        assert.deepEqual(snapshot.asks.map(level => [level.price, level.total]), [[65001, 1], [65002, 5]]);
        assert.equal(snapshot.recentTrades.length, 2);
        assert.equal(snapshot.recentTrades.find(trade => trade.price === 65001).side, 'sell');
        assert.equal(snapshot.recentTrades.find(trade => trade.price === 65002).side, 'buy');
        assert.equal(requestedUrls.length, 2);
        assert.ok(requestOptions.every(options => options.cache === 'no-store'));
        assert.match(requestedUrls[0], /api\/v3\/depth\?symbol=BTCUSDT/);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('live depth data falls back to a real exchange and fails without inventing levels', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async url => {
        const requestUrl = String(url);
        requestedUrls.push(requestUrl);
        if (requestUrl.includes('binance.vision')) return Response.json({ error: 'unavailable' });
        if (requestUrl.includes('/api/market/kucoin/orderbook')) {
            return Response.json({ success: true, data: {
                code: '200000',
                data: { bids: [['99', '2']], asks: [['101', '3']] }
            } });
        }
        if (requestUrl.includes('/api/market/kucoin/trades')) {
            return Response.json({ success: true, data: {
                code: '200000',
                data: [{ price: '101', size: '0.25', time: 1700000000000000, side: 'buy' }]
            } });
        }
        return Response.json({ error: 'unexpected request' }, { status: 404 });
    };

    try {
        const snapshot = await fetchMarketDepth({ symbol: 'BTCUSDT', marketDataProvider: 'binance' });
        assert.equal(snapshot.provider, 'kucoin');
        assert.match(requestedUrls[1], /symbol=BTC-USDT/);
        assert.ok(requestedUrls.every(url => !url.includes('api.kucoin.com')));
        assert.equal(snapshot.recentTrades[0].side, 'buy');

        globalThis.fetch = async () => Response.json({ error: 'unavailable' });
        await assert.rejects(
            fetchMarketDepth({ symbol: 'UNKNOWNUSDT' }),
            /No live order book available/
        );
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('depth chart plots cumulative bid and ask sizes against ascending prices', () => {
    const entry = (price, amount, type) => ({ price, amount, total: 0, type, percent: 0 });
    const points = buildDepthChartData({
        bids: [entry(99, 2, 'bid'), entry(98, 3, 'bid')],
        asks: [entry(101, 1, 'ask'), entry(102, 4, 'ask')]
    });

    assert.deepEqual(points, [
        { price: 98, bidVolume: 5, askVolume: null },
        { price: 99, bidVolume: 2, askVolume: null },
        { price: 101, bidVolume: null, askVolume: 1 },
        { price: 102, bidVolume: null, askVolume: 5 }
    ]);
});

test('empty order book renders a connection state instead of crashing', () => {
    const html = renderToStaticMarkup(createElement(OrderBook, {
        data: { asks: [], bids: [] },
        connectionStatus: 'disconnected'
    }));

    assert.match(html, /Live order book connection unavailable/);
    assert.match(html, /No live price/);
});

test('Fear and Greed and VIX values are parsed from their live providers', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async url => {
        if (String(url).includes('alternative.me')) {
            return Response.json({
                data: [{ value: '5', value_classification: 'Extreme Fear', timestamp: '1796774400' }]
            });
        }
        assert.equal(String(url), '/api/market/vix');
        return Response.json({
            success: true,
            data: { value: 22.69, updatedAt: 1796844331000 }
        });
    };

    try {
        const fearGreed = await fetchFearGreedIndex();
        const vix = await fetchVixIndex();
        assert.deepEqual([fearGreed.value, fearGreed.classification], [5, 'Extreme Fear']);
        assert.equal(fearGreed.source, 'Alternative.me');
        assert.deepEqual([vix.value, vix.classification], [22.69, 'Elevated']);
        assert.equal(vix.source, 'Cboe via Yahoo Finance');
        assert.deepEqual([classifyVix(14), classifyVix(18), classifyVix(25), classifyVix(35)], [
            'Low', 'Moderate', 'Elevated', 'High'
        ]);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('glossary covers every market-table and guide-triggered metric without duplicate terms', () => {
    const glossaryTerms = GLOSSARY_DATA.map(entry => entry.term);
    const helpTerms = [
        ...MARKET_TABLE_COLUMNS.map(column => column.helpTerm),
        'Fear & Greed Index', 'VIX', 'Session Performance', 'Active Trades', 'Win Rate',
        'Targets Hit', 'Stopped Out', 'Funding Rate', 'Liq. Heatmap', 'Large Price Move',
        'Gas (Gwei)', 'Technical Sentiment Estimate', 'Upcoming Events', '30D Correlation',
        'AI Fund. Score', 'Supp/Res', 'الگوهای ساختاری', 'SuperTrend', 'Analysis Reasons',
        'MACD', 'Ichimoku Cloud', 'Bollinger Bands', 'MA 20', 'MA 50', 'MA 100',
        'EMA 200', 'Volume Bars', 'Auto Fibonacci', 'Signal Lines', 'الگوهای ساختاری'
    ];

    assert.equal(new Set(glossaryTerms).size, glossaryTerms.length);
    assert.ok(GLOSSARY_DATA.some(entry => entry.cat === 'الگوهای کندلی'));
    for (const term of helpTerms) {
        assert.ok(glossaryTerms.includes(term), `Missing glossary entry for: ${term}`);
    }
});

test('candle-pattern guide shows a Persian result and a drawn example for every pattern', () => {
    const html = renderToStaticMarkup(createElement(GlossaryModal, {
        isOpen: true,
        onClose: () => {},
        initialTerm: 'الگوهای کندلی'
    }));
    const patternEntries = GLOSSARY_DATA.filter(entry => entry.candlePattern);

    assert.equal(patternEntries.length, 17);
    assert.match(html, /نتیجهٔ الگوهای مختلف/);
    assert.match(html, /شمای شماتیک الگوی چکش/);
    assert.match(html, /دوجی سنجاقک/);
    assert.equal((html.match(/role="img"/g) ?? []).length, 17);
});

test('structural-pattern guide explains and illustrates wedges and flags individually', () => {
    const html = renderToStaticMarkup(createElement(GlossaryModal, {
        isOpen: true,
        onClose: () => {},
        initialTerm: 'الگوهای ساختاری'
    }));
    const patternEntries = GLOSSARY_DATA.filter(entry => entry.chartPattern);

    assert.equal(patternEntries.length, 4);
    assert.match(html, /نتیجهٔ الگوهای ساختاری/);
    assert.match(html, /کنج صعودی/);
    assert.match(html, /کنج نزولی/);
    assert.match(html, /پرچم صعودی/);
    assert.match(html, /پرچم نزولی/);
    assert.equal((html.match(/شمای شماتیک الگوی ساختاری/g) ?? []).length, 4);
    assert.doesNotMatch(html, /کنج‌ها و پرچم‌های نموداری/);
});

test('Fear and Greed and VIX cards have help links and no fabricated fallback values', () => {
    const html = renderToStaticMarkup(createElement(MarketStats, { onOpenGuide: () => {} }));

    assert.match(html, /Fear &amp; Greed/);
    assert.match(html, /VIX explanation/);
    assert.match(html, /Fear and Greed Index explanation/);
    assert.match(html, /Refresh Fear and Greed and VIX values/);
    assert.doesNotMatch(html, />65</);
    assert.doesNotMatch(html, />18\.2</);
});

test('right analysis panel renders on the overview without a selected asset', () => {
    const html = renderToStaticMarkup(createElement(AppLayout, {
        isMobile: false,
        leftSidebarOpen: true,
        setLeftSidebarOpen: () => {},
        rightSidebarOpen: true,
        setRightSidebarOpen: () => {},
        newsTicker: null,
        header: null,
        sidebarLeft: null,
        sidebarRight: createElement('div', null, 'Overview analysis panel'),
        toolbar: null,
        mainContent: createElement('main', null, 'Market overview'),
        isOverview: true,
        showSidebarLeft: false,
        showSidebarRight: true
    }));

    assert.match(html, /Overview analysis panel/);
    assert.match(html, /Market overview/);
});

test('dashboard header pins the icon-only Market Overview tab and keeps controls icon-only', () => {
    const html = renderToStaticMarkup(createElement(DashboardHeader, {
        coins: [{ id: 'BTCUSDT', symbol: 'BTCUSDT', logo: '/btc.svg' }],
        openTabs: ['BTCUSDT'],
        activeTab: 'BTCUSDT',
        onTabSelect: () => {},
        onTabClose: () => {},
        marketOverviewView: 'MARKET',
        onMarketViewChange: () => {},
        onOpenSidebar: () => {},
        leftSidebarOpen: false,
        showMarketSidebar: true,
        rightSidebarOpen: false,
        showSignalSidebar: true,
        onToggleRightSidebar: () => {},
        autoSignalEnabled: false,
        setAutoSignalEnabled: () => {},
        alertsEnabled: true,
        setAlertsEnabled: () => {},
        onOpenSettings: () => {},
        onOpenGuide: () => {},
        onOpenStrategyMethods: () => {},
        onOpenDashboardView: () => {},
        onToggleFullScreen: () => {},
        isFullScreen: false,
        onOpenTracer: () => {},
        onLogout: () => {}
    }));

    assert.match(html, /aria-label="Market Overview"/);
    assert.match(html, /aria-label="Portfolio"/);
    assert.doesNotMatch(html, />Market Overview<\/span>/);
    assert.doesNotMatch(html, />My Assets \(Portfolio\)<\/button>/);
    assert.match(html, /aria-label="بازکردن فهرست بازار"/);
    assert.match(html, /aria-label="بازکردن پنل تحلیل"/);
    assert.match(html, /aria-label="روشن‌کردن پیگیری خودکار"/);
    assert.match(html, /aria-label="خاموش‌کردن هشدارها"/);
    assert.doesNotMatch(html, />Settings</);
    assert.doesNotMatch(html, />Logout</);
    assert.doesNotMatch(html, />Auto Track OFF</);
});

test('strategy toolbar places the selected market provider and strategy controls together', () => {
    const html = renderToStaticMarkup(createElement(StrategyToolbar, {
        config: config(),
        setConfig: () => {},
        marketCoins: [{
            id: 'BTCUSDT',
            symbol: 'BTCUSDT',
            priceSource: 'live',
            priceUpdatedAt: Date.now(),
            marketDataProvider: 'coinmarketcap'
        }],
        strategy: StrategyType.HYBRID,
        setStrategy: () => {}
    }));

    assert.match(html, /aria-label="منبع ترجیحی فهرست بازار"/);
    assert.match(html, /aria-label="انتخاب استراتژی"/);
    assert.match(html, /آخرین منبع واقعی: CoinMarketCap Public/);
    assert.match(html, /CoinMarketCap Public/);
    assert.match(html, />CMC</);
    assert.match(html, /<option class="bg-gray-900 text-gray-100"/);
    assert.match(html, /وب‌سوکت زنده فعلاً Binance است/);
    assert.doesNotMatch(html, /WebSocket/);
    assert.doesNotMatch(html, /Auto Track/);
});

test('market status indicator turns stale rather than claiming the selected exchange is operational', () => {
    const html = renderToStaticMarkup(createElement(StrategyToolbar, {
        config: config(),
        setConfig: () => {},
        marketCoins: [{
            id: 'BTCUSDT',
            symbol: 'BTCUSDT',
            priceSource: 'live',
            priceUpdatedAt: Date.now() - 3 * 60_000,
            marketDataProvider: 'binance'
        }],
        strategy: StrategyType.HYBRID,
        setStrategy: () => {}
    }));

    assert.match(html, /bg-red-500/);
    assert.match(html, /هنوز دادهٔ تازه‌ای دریافت نشده است/);
    assert.doesNotMatch(html, /صرافی در دسترس/);
});

test('homepage data-source selector matches the configured market API provider', () => {
    const renderSource = activeApiId => renderToStaticMarkup(createElement(StrategyToolbar, {
        config: { ...config(), activeApiId },
        setConfig: () => {},
        marketCoins: [],
        strategy: StrategyType.HYBRID,
        setStrategy: () => {}
    }));

    const cmcHtml = renderSource('coinmarketcap');
    assert.match(cmcHtml, /aria-label="منبع ترجیحی فهرست بازار"/);
    assert.match(cmcHtml, /<option value="coinmarketcap" class="bg-gray-900 text-white" selected="">CoinMarketCap Public<\/option>/);

    const binanceHtml = renderSource('binance');
    assert.match(binanceHtml, /<option value="binance" class="bg-gray-900 text-white" selected="">Binance Spot<\/option>/);
});

test('homepage identifies the actual fallback market provider separately from the preferred provider', () => {
    const html = renderToStaticMarkup(createElement(StrategyToolbar, {
        config: { ...config(), activeApiId: 'coinmarketcap' },
        setConfig: () => {},
        marketCoins: [{
            id: 'BTCUSDT',
            symbol: 'BTCUSDT',
            priceSource: 'live',
            priceUpdatedAt: Date.now(),
            marketDataProvider: 'binance'
        }],
        strategy: StrategyType.HYBRID,
        setStrategy: () => {}
    }));

    assert.match(html, /منبع ترجیحی فهرست بازار: CoinMarketCap Public/);
    assert.match(html, /آخرین منبع واقعی: Binance Spot/);
    assert.match(html, /ممکن است منبع جایگزین یا پاسخ قبلی باشد/);
    assert.match(html, />BIN</);
});

test('cached market list never restores sample or simulated coins as real market data', () => {
    const mockCoin = {
        id: 'BTC',
        symbol: 'BTCUSDT',
        name: 'Bitcoin',
        currentPrice: 64230,
        change24h: 2.4,
        history: [64000, 64230],
        priceSource: 'mock',
        historySource: 'mock'
    };
    const liveCoin = {
        ...mockCoin,
        id: 'BTCUSDT',
        priceSource: 'live',
        historySource: 'live',
        priceUpdatedAt: Date.now(),
        marketDataProvider: 'coinmarketcap'
    };

    assert.deepEqual(loadCachedLiveCoins(null), []);
    assert.deepEqual(loadCachedLiveCoins(JSON.stringify([mockCoin])), []);
    assert.deepEqual(loadCachedLiveCoins(JSON.stringify([mockCoin, liveCoin])).map(coin => coin.id), ['BTCUSDT']);
});

test('active signals separates active and terminal history and keeps delete actions', () => {
    const signal = {
        id: 'signal-one',
        coinId: 'BTCUSDT',
        symbol: 'BTCUSDT',
        type: 'LONG',
        entryPrice: 100,
        stopLoss: 95,
        takeProfit1: 105,
        takeProfit2: 110,
        takeProfit3: 115,
        timestamp: 1000,
        maxPriceReached: 115,
        minPriceReached: 100,
        strategy: 'RSI',
        status: 'TP3_HIT'
    };
    const failedSignal = {
        ...signal,
        id: 'signal-two',
        status: 'SL_HIT',
        exitPrice: 95
    };
    const activeSignal = { ...signal, id: 'signal-active', status: 'TP1_HIT' };
    const sentSignals = [activeSignal, signal, failedSignal];
    assert.deepEqual(
        getSignalsForListTab(sentSignals, 'ACTIVE').map(item => item.id),
        ['signal-active']
    );
    assert.deepEqual(
        getSignalsForListTab(sentSignals, 'HISTORY').map(item => item.id),
        ['signal-one', 'signal-two']
    );

    const html = renderToStaticMarkup(createElement(ActiveSignalsTab, {
        sentSignals,
        marketCoins: [],
        marketData: {},
        onCloseSignal: () => {},
        onOpenChart: () => {},
        formatCurrency: value => value.toFixed(2)
    }));

    assert.match(html, /فعال \(1\)/);
    assert.match(html, /تاریخچه \(2\)/);
    assert.match(html, /Delete BTCUSDT signal/);
    assert.match(html, /Status: TP1 HIT/);
    assert.doesNotMatch(html, /WIN · TARGET 3 HIT/);
});

test('coin list shows a fresh live price as live even without sparkline history', () => {
    const coin = {
        id: 'BTCUSDT',
        symbol: 'BTCUSDT',
        name: 'Bitcoin',
        category: 'Major',
        logo: '',
        currentPrice: 65000,
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        marketDataProvider: 'binance',
        change24h: 1.2,
        history: []
    };
    const html = renderToStaticMarkup(createElement(CoinListItem, {
        coin,
        onSelectCoin: () => {},
        isFavorite: false,
        onToggleFavorite: () => {}
    }));

    assert.match(html, /قیمت زنده و به‌روز از binance دریافت شده/);
    assert.match(html, /bg-green-500/);
    assert.doesNotMatch(html, /animate-spin/);
});

test('mock sparkline history is not rendered as a real seven-day trend', () => {
    const coin = {
        id: 'BTCUSDT',
        symbol: 'BTCUSDT',
        name: 'Bitcoin',
        category: 'Major',
        logo: '',
        currentPrice: 65000,
        change24h: 1.2,
        marketDataProvider: 'binance',
        history: [100, 150, 90, 160],
        historySource: 'mock'
    };
    const html = renderToStaticMarkup(createElement(CoinTrendSparkline, {
        coin,
        width: 48,
        height: 16
    }));

    assert.match(html, /روند هفت‌روزه در دسترس نیست/);
    assert.doesNotMatch(html, /<polyline/);
});

test('seven-day trend requests only seven real daily candles', async () => {
    const originalFetch = globalThis.fetch;
    const requests = [];
    globalThis.fetch = async url => {
        const requestedUrl = String(url);
        requests.push(requestedUrl);
        if (requestedUrl.startsWith('https://data-api.binance.vision/')) {
            return Response.json(Array.from({ length: 7 }, (_, index) => {
                const timestamp = Date.UTC(2026, 0, index + 1);
                const close = 100 + index;
                return [timestamp, String(close), String(close + 2), String(close - 2), String(close + 1), '10'];
            }));
        }
        return new Response('', { status: 503 });
    };

    try {
        const candles = await fetchCandleHistory(
            { id: 'BTCUSDT', symbol: 'BTCUSDT', currentPrice: 107 },
            TimeFrame.D1,
            7,
            { scannerMode: true, allowShortHistory: true, preferredApiId: 'binance' }
        );

        assert.equal(candles.length, 7);
        assert.ok(requests[0].includes('interval=1d&limit=7'));
        assert.deepEqual(candles.map(candle => candle.close), [101, 102, 103, 104, 105, 106, 107]);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('KuCoin candle fallback sorts newest-first data and maps OHLC fields correctly', async () => {
    const originalFetch = globalThis.fetch;
    const requests = [];
    globalThis.fetch = async url => {
        const requestedUrl = String(url);
        requests.push(requestedUrl);
        if (requestedUrl.startsWith('https://api.kucoin.com/')) {
            return Response.json({
                code: '200000',
                data: [
                    ['1700003600', '102', '104', '105', '101', '15.5', '1600'],
                    ['1700000000', '100', '102', '103', '99', '12.5', '1275']
                ]
            });
        }
        return new Response('', { status: 503 });
    };

    try {
        const candles = await fetchCandleHistory(
            { id: 'BTCUSDT', symbol: 'BTCUSDT', currentPrice: 104 },
            TimeFrame.H1,
            300,
            { scannerMode: true, preferredApiId: 'kucoin' }
        );
        assert.equal(candles.length, 2);
        assert.equal(candles[0].timestamp, 1_700_000_000_000);
        assert.equal(candles[0].high, 103);
        assert.equal(candles[0].low, 99);
        assert.equal(candles[0].close, 102);
        assert.ok(requests[0].startsWith('https://api.kucoin.com/'));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('Kraken public OHLC is used as a real fallback after Binance endpoints fail', async () => {
    const originalFetch = globalThis.fetch;
    const requests = [];
    globalThis.fetch = async url => {
        const requestedUrl = String(url);
        requests.push(requestedUrl);
        if (requestedUrl.startsWith('https://api.kraken.com/')) {
            return Response.json({
                error: [],
                result: {
                    XXBTZUSD: [
                        [1_700_000_000, '100', '103', '99', '102', '101', '12.5', 20],
                        [1_700_003_600, '102', '105', '101', '104', '103', '15.5', 22]
                    ],
                    last: 1_700_003_600
                }
            });
        }
        return new Response('', { status: 503 });
    };

    try {
        const candles = await fetchCandleHistory(
            { id: 'bitcoin', symbol: 'BTCUSDT', currentPrice: 104 },
            TimeFrame.H1,
            300,
            { scannerMode: true }
        );
        assert.equal(candles.length, 2);
        assert.equal(candles[1].close, 104);
        assert.equal(candles[1].volume, 15.5);
        assert.equal(candles[1].dataQuality, undefined);
        assert.ok(requests.at(-1).startsWith('https://api.kraken.com/0/public/OHLC'));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('failed public candle feeds do not silently substitute simulated candles', async () => {
    const originalFetch = globalThis.fetch;
    const requests = [];
    globalThis.fetch = async url => {
        requests.push(String(url));
        return new Response('', { status: 503 });
    };

    try {
        const candles = await fetchCandleHistory(
            { id: 'unsupported-asset', symbol: 'NOPEUSDT', currentPrice: 1 },
            TimeFrame.H1,
            150,
            { scannerMode: true }
        );
        assert.deepEqual(candles, []);
        assert.equal(requests.length, 6);
        assert.ok(requests.slice(0, 3).every(url => url.includes('/api/v3/klines')));
        assert.ok(requests[0].startsWith('https://data-api.binance.vision/'));
        assert.ok(requests[3].startsWith('https://api.kucoin.com/'));
        assert.ok(requests[4].startsWith('https://api.bybit.com/'));
        assert.ok(requests.at(-1).startsWith('https://api.kraken.com/0/public/OHLC'));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('sample candles are returned only when simulated fallback is explicitly enabled', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response('', { status: 503 });

    try {
        const candles = await fetchCandleHistory(
            { id: 'unsupported-asset', symbol: 'NOPEUSDT', currentPrice: 1 },
            TimeFrame.H1,
            150,
            { allowSimulatedFallback: true, scannerMode: true }
        );
        assert.equal(candles.length, 150);
        assert.ok(candles.every(candle => candle.dataQuality === 'simulated'));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('backtest closes positions before opening the next and compounds returns', () => {
    const result = runBacktest(createCandles(), StrategyType.RSI, config());
    const entryBars = result.trades.map(trade => Number(trade.time));

    assert.ok(result.totalTrades >= 2);
    assert.ok(entryBars.every((bar, index) => index === 0 || bar - entryBars[index - 1] >= 48));
    const candles = createCandles();
    assert.ok(result.trades.every(trade =>
        trade.entryPrice === candles[Number(trade.time)].open
    ));

    const compoundedReturn = (result.trades.reduce(
        (balance, trade) => balance * (1 + trade.profit / 100),
        1
    ) - 1) * 100;
    assert.ok(Math.abs(compoundedReturn - result.netProfit) < 1e-8);
});

test('backtest applies configured fees and slippage', () => {
    const candles = createCandles();
    const lowCost = runBacktest(candles, StrategyType.RSI, config());
    const highCostConfig = { ...config(), tradingFees: 0.2, slippage: 0.1 };
    const highCost = runBacktest(candles, StrategyType.RSI, highCostConfig);

    assert.ok(highCost.netProfit < lowCost.netProfit);
});

test('backtest supports a separate walk-forward evaluation window', () => {
    const candles = createCandles();
    const fullHistory = runBacktest(candles, StrategyType.RSI, config());
    const holdout = runBacktest(candles, StrategyType.RSI, config(), undefined, 120);

    assert.ok(fullHistory.totalTrades > 0);
    assert.ok(holdout.trades.every(trade => Number(trade.time) > 120));
    assert.deepEqual(runBacktest(candles, StrategyType.RSI, config()), fullHistory);
});

test('trade targets honor configured risk/reward and neutral signals have no targets', () => {
    const candle = { open: 100, high: 101, low: 99, close: 100, atr: 1 };
    const targets = calculateTradeTargets(SignalType.BUY, 100, candle, 60, 3);
    const neutralTargets = calculateTradeTargets(SignalType.NEUTRAL, 100, candle, 0, 3);

    assert.equal(targets.takeProfit2 - 100, (100 - targets.stopLoss) * 3);
    assert.deepEqual(neutralTargets, { stopLoss: 0, takeProfit1: 0, takeProfit2: 0, takeProfit3: 0 });
});

test('trade setup validation rejects neutral, unordered, and non-positive levels', () => {
    const targets = calculateTradeTargets(SignalType.BUY, 100, { close: 100, atr: 1 }, 60, 3);

    assert.equal(isValidTradeSetup({
        type: SignalType.BUY,
        entryPrice: 100,
        ...targets
    }), true);
    assert.equal(isValidTradeSetup({
        type: SignalType.BUY,
        entryPrice: 100,
        stopLoss: 99,
        takeProfit1: 103,
        takeProfit2: 102,
        takeProfit3: 106
    }), false);
    assert.equal(isValidTradeSetup({
        type: SignalType.NEUTRAL,
        entryPrice: 100,
        ...targets
    }), false);
});

test('risk plan sizes positions with configured costs and respects available margin', () => {
    const plan = calculateRiskPlan({
        balance: 1000,
        riskPercent: 1,
        leverage: 5,
        feePercent: 0.1,
        slippagePercent: 0.05,
        entryPrice: 100,
        stopLoss: 95,
        takeProfit: 110,
        direction: 'LONG'
    });

    assert.ok(plan);
    assert.ok(Math.abs(plan.riskAtStop - 10) < 1e-8);
    assert.ok(plan.targetProfit < plan.units * 10);
    assert.ok(plan.marginRequired <= 1000);
    assert.ok(plan.spotInvestment * (1 + (0.1 + 0.05) / 100) <= 1000 + 1e-8);
    assert.ok(Math.abs(plan.spotRiskAtStop - 10) < 1e-8);
    assert.ok(plan.dcaRiskAtStop <= 10 + 1e-8);
    assert.ok(Math.abs(
        plan.dcaAverageEntry - plan.dcaEntries.reduce((sum, price) => sum + price, 0) / 3
    ) < 1e-8);

    const marginLimitedPlan = calculateRiskPlan({
        balance: 1000,
        riskPercent: 5,
        leverage: 1,
        feePercent: 0.1,
        slippagePercent: 0.05,
        entryPrice: 100,
        stopLoss: 99,
        takeProfit: 102,
        direction: 'LONG'
    });
    assert.ok(marginLimitedPlan);
    assert.ok(Math.abs(marginLimitedPlan.marginRequired - 1000) < 1e-8);
    assert.ok(marginLimitedPlan.riskAtStop < 50);
    assert.ok(marginLimitedPlan.spotInvestment * (1 + (0.1 + 0.05) / 100) <= 1000 + 1e-8);
});

test('spot target outcomes include round-trip costs and support each target independently', () => {
    const netProfit = calculateNetTargetProfit(10, 100, 110, 0.1, 0.05, 'LONG');
    assert.ok(Math.abs(netProfit - 96.85) < 1e-8);
    assert.equal(calculateNetTargetProfit(0, 100, 110, 0.1, 0.05, 'LONG'), null);
});

test('risk plan is unavailable for invalid direction or unsupported settings', () => {
    const input = {
        balance: 1000,
        riskPercent: 1,
        leverage: 5,
        feePercent: 0.1,
        slippagePercent: 0.05,
        entryPrice: 100,
        stopLoss: 95,
        takeProfit: 110,
        direction: 'LONG'
    };

    assert.equal(calculateRiskPlan({ ...input, direction: 'SHORT' }), null);
    assert.equal(calculateRiskPlan({ ...input, riskPercent: 6 }), null);
});

test('risk panel explains neutral signals and still shows configured capital and risk budget', () => {
    const markup = renderToStaticMarkup(createElement(RiskCalculator, {
        config: { ...config(), investmentAmount: 2500, riskPerTradePercent: 2 },
        signalIsFresh: true,
        entryPrice: 0,
        stopLoss: 0,
        takeProfit1: 0,
        takeProfit2: 0,
        takeProfit3: 0,
        symbol: 'BTCUSDT',
        signalType: SignalType.NEUTRAL
    }));

    assert.match(markup, /سیگنال فعلی جهت خرید یا فروش ندارد/);
    assert.match(markup, /این پیام به موجودی حساب مربوط نیست/);
    assert.match(markup, /\$2500\.00/);
    assert.match(markup, /\$50\.00/);
});

test('risk sizing still works for a valid setup when chart data is stale and warns the user', () => {
    const markup = renderToStaticMarkup(createElement(RiskCalculator, {
        config: { ...config(), investmentAmount: 2500, riskPerTradePercent: 2 },
        signalIsFresh: false,
        entryPrice: 100,
        stopLoss: 95,
        takeProfit1: 105,
        takeProfit2: 110,
        takeProfit3: 115,
        symbol: 'BTCUSDT',
        signalType: SignalType.BUY
    }));

    assert.match(markup, /محاسبه بر اساس سطوح سیگنال موجود انجام شده است/);
    assert.doesNotMatch(markup, /پس از دریافت دادهٔ معتبر، محاسبهٔ ریسک فعال می‌شود/);
    assert.match(markup, /Position size/);
});

test('backtest distinguishes missing candle history from a low number of strategy trades', () => {
    const markup = renderToStaticMarkup(createElement(BacktestTab, {
        signal: {
            backtest: {
                totalTrades: 5,
                winRate: 60,
                profitFactor: 1.5,
                maxDrawdown: 4,
                netProfit: 2,
                trades: []
            }
        },
        candles: createCandles(220),
        coinId: 'BTCUSDT',
        currentStrategy: StrategyType.RSI,
        config: { ...config(), backtestCandles: 300 }
    }));

    assert.match(markup, /دادهٔ تاریخی موجود است \(220 کندل\)/);
    assert.match(markup, /فقط 5 معامله از حداقل 30 معامله/);
    assert.match(markup, /این کمبود به معنی قطع بودن API نیست/);
});

test('walk-forward holdout keeps descriptive metrics available below the 30-trade threshold', () => {
    assert.match(getHoldoutSampleWarning(8), /فقط 8 معامله/);
    assert.match(getHoldoutSampleWarning(8), /نه نشانهٔ قطع بودن API/);
    assert.match(getHoldoutSampleWarning(0), /معامله‌ای ثبت نشده است/);
    assert.equal(getHoldoutSampleWarning(30), null);
});

test('backtest refresh key ignores forming-candle ticks but detects closed-history changes', () => {
    const candles = createCandles(220);
    const initialRevision = getBacktestRevision(
        'BTCUSDT',
        candles,
        { ...config() },
        StrategyType.RSI
    );
    const formingUpdate = candles.map(candle => ({ ...candle }));
    formingUpdate[formingUpdate.length - 1].close += 0.1;

    assert.equal(
        getBacktestRevision('BTCUSDT', formingUpdate, { ...config() }, StrategyType.RSI),
        initialRevision
    );

    const closedUpdate = candles.map(candle => ({ ...candle }));
    closedUpdate[closedUpdate.length - 2].close += 0.1;
    assert.notEqual(
        getBacktestRevision('BTCUSDT', closedUpdate, { ...config() }, StrategyType.RSI),
        initialRevision
    );
});

test('strategy tracer title is prominent red text', () => {
    const markup = renderToStaticMarkup(createElement(StrategyTracerModal, {
        isOpen: true,
        onClose: () => {},
        coin: { symbol: 'BTCUSDT' },
        activeSignal: undefined,
        strategyType: StrategyType.RSI,
        timeFrame: TimeFrame.H1,
        candles: createCandles(220),
        config: config(),
        strategyWeights: {}
    }));

    assert.match(markup, /class="text-lg font-extrabold text-red-400 md:text-xl"[^>]*>ردیاب دقیق منطق استراتژی/);
});

test('backtest uses only the configured trailing candle window', () => {
    const candles = createCandles();
    candles[0].dataQuality = 'simulated';
    const selected = getBacktestCandles(candles, { ...config(), backtestCandles: 150 });
    const result = runBacktest(candles, StrategyType.RSI, { ...config(), backtestCandles: 150 });

    assert.equal(selected.length, 150);
    assert.equal(selected[0].timestamp, candles[70].timestamp);
    assert.ok(result.totalTrades > 0);
});

test('tracked signal transitions progress once and learn only on terminal outcomes', () => {
    const longSignal = {
        id: 'long',
        coinId: 'BTC',
        symbol: 'BTCUSDT',
        type: 'LONG',
        entryPrice: 100,
        stopLoss: 95,
        takeProfit1: 105,
        takeProfit2: 110,
        takeProfit3: 115,
        timestamp: 0,
        status: 'ACTIVE',
        maxPriceReached: 100,
        minPriceReached: 100,
        strategy: 'RSI'
    };

    const firstTarget = getSignalTransition(longSignal, 106);
    assert.deepEqual(firstTarget, { status: 'TP1_HIT', outcome: null, triggerPrice: 105 });
    const secondTarget = getSignalTransition({ ...longSignal, status: 'TP1_HIT' }, 111);
    assert.deepEqual(secondTarget, { status: 'TP2_HIT', outcome: null, triggerPrice: 110 });
    const finalTarget = getSignalTransition({ ...longSignal, status: 'TP2_HIT' }, 116);
    assert.deepEqual(finalTarget, { status: 'TP3_HIT', outcome: 'WIN', triggerPrice: 115 });
    assert.equal(getSignalTransition({ ...longSignal, status: 'TP3_HIT' }, 116), null);
    assert.deepEqual(
        getSignalTransition({ ...longSignal, status: 'TP1_HIT' }, 94),
        { status: 'SL_HIT', outcome: 'LOSS', triggerPrice: 95 }
    );
});

test('Telegram requests never use public CORS proxies or expose credentials in errors', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async (input, options) => {
        requestedUrls.push({ url: String(input), mode: options?.mode });
        throw new TypeError('Network unavailable');
    };

    try {
        await assert.rejects(
            fetchWithRetry('https://api.telegram.org/bot-test-token/sendMessage', 2, 10),
            error => !error.message.includes('bot-test-token') && error.message.includes('api.telegram.org')
        );
        assert.equal(requestedUrls.length, 3);
        assert.ok(requestedUrls.every(request =>
            request.url.startsWith('https://api.telegram.org/') && request.mode === undefined
        ));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('economic calendar does not fabricate events when no provider is configured', async () => {
    assert.deepEqual(await fetchEconomicEvents(), []);
});

test('default economic calendar uses the same-origin API rather than a browser cross-origin request', async () => {
    const originalFetch = globalThis.fetch;
    const requested = [];
    globalThis.fetch = async (url, options) => {
        requested.push([String(url), options?.cache]);
        return Response.json({
            success: true,
            data: [{ date: '2026-12-09T15:00:00Z', country: 'USD', title: 'Inflation', impact: 'High' }]
        });
    };

    try {
        const events = await fetchEconomicEvents(
            'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
            Date.parse('2026-12-09T12:00:00Z')
        );
        assert.deepEqual(requested, [['/api/market/economic-calendar', 'no-store']]);
        assert.deepEqual(events.map(event => event.event), ['Inflation']);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('economic calendar switches to the next configured URL when the primary is rate-limited', async () => {
    const originalFetch = globalThis.fetch;
    const requested = [];
    globalThis.fetch = async (url, options) => {
        requested.push(String(url));
        if (String(url) === '/api/market/economic-calendar') {
            return Response.json({ error: 'Economic calendar provider returned HTTP 429' }, { status: 502 });
        }
        return Response.json([{
            date: '2026-12-10T15:00:00Z',
            currency: 'USD',
            title: 'Inflation',
            impact: 'High'
        }]);
    };

    try {
        const events = await fetchEconomicEvents([
            'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
            'https://calendar.example/events.json'
        ], Date.parse('2026-12-10T12:00:00Z'));
        assert.deepEqual(requested, [
            '/api/market/economic-calendar',
            'https://calendar.example/events.json'
        ]);
        assert.equal(events[0].event, 'Inflation');
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('news ticker fails over to a real RSS feed and parses titles without invented sentiment', async () => {
    const originalFetch = globalThis.fetch;
    const requested = [];
    globalThis.fetch = async url => {
        requested.push(String(url));
        if (String(url).includes('provider=coindesk')) {
            return Response.json({ error: 'News provider coindesk returned HTTP 429' }, { status: 502 });
        }
        return Response.json({
            success: true,
            data: {
                provider: 'cointelegraph',
                xml: '<rss><channel><item><title><![CDATA[Bitcoin &amp; markets]]></title><link>https://news.example/story</link><guid>story-1</guid></item></channel></rss>'
            }
        });
    };

    try {
        const news = await fetchCryptoNews(['coindesk', 'cointelegraph']);
        assert.deepEqual(requested, [
            '/api/market/news?provider=coindesk',
            '/api/market/news?provider=cointelegraph'
        ]);
        assert.deepEqual(news[0], {
            id: 'cointelegraph:story-1',
            title: 'Bitcoin & markets',
            source: 'Cointelegraph',
            url: 'https://news.example/story'
        });
        assert.equal('sentiment' in news[0], false);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('news ticker does not render its former static sample headlines', () => {
    const html = renderToStaticMarkup(createElement(NewsTicker, {
        primaryProvider: 'coindesk',
        fallbackProviders: ['cointelegraph', 'cryptoslate']
    }));
    assert.match(html, /Loading live news/);
    assert.doesNotMatch(html, /Bitcoin breaks key resistance level amid ETF inflows/);
    assert.doesNotMatch(html, /SEC delays decision on Ethereum ETF applications/);
});

test('API settings expose ordered calendar feeds and configurable live news fallbacks', () => {
    const html = renderToStaticMarkup(createElement(ApiSettings, {
        appConfig: {
            ...config(),
            calendarApiUrls: [
                'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
                'https://calendar.example/events.json'
            ],
            newsPrimaryProvider: 'coindesk',
            newsFallbackProviders: ['cointelegraph']
        },
        setAppConfig: () => {},
        handleTestApi: () => {},
        handleSelectApi: () => {},
        handleTestDatabase: () => {}
    }));
    assert.match(html, /https:\/\/calendar\.example\/events\.json/);
    assert.match(html, /CoinDesk/);
    assert.match(html, /Cointelegraph/);
    assert.match(html, /منبع اصلی/);
});

test('economic calendar shows the next five real feed entries in chronological order', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    const now = Date.parse('2026-12-09T12:00:00Z');
    const feed = [
        { date: '2026-12-09T15:00:00Z', country: 'USD', title: 'Later release', impact: 'High' },
        { date: '2026-12-08T15:00:00Z', country: 'USD', title: 'Past release', impact: 'High' },
        { date: '2026-12-09T13:00:00Z', country: 'EUR', title: 'Soon release', impact: 'Medium' },
        { date: '2026-12-09T14:00:00Z', country: 'JPY', title: 'Middle release', impact: 'Low' },
        { date: '2026-12-09T16:00:00Z', country: 'GBP', title: 'Fourth release', impact: 'Low' },
        { date: '2026-12-09T17:00:00Z', country: 'AUD', title: 'Fifth release', impact: 'Low' },
        { date: '2026-12-09T18:00:00Z', country: 'CHF', title: 'Sixth release', impact: 'Low' }
    ];
    globalThis.fetch = async url => {
        requestedUrls.push(String(url));
        return Response.json(feed);
    };

    try {
        const events = await fetchEconomicEvents('https://calendar.example/events.json', now);
        assert.deepEqual(events.map(event => event.event), [
            'Soon release',
            'Middle release',
            'Later release',
            'Fourth release',
            'Fifth release'
        ]);
        assert.equal(events[0].currency, 'EUR');
        assert.equal(events[0].impact, 'Medium');
        assert.deepEqual(requestedUrls, ['https://calendar.example/events.json']);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('economic calendar reports unsupported feed shapes instead of looking empty', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => Response.json({ data: [] });

    try {
        await assert.rejects(
            fetchEconomicEvents('https://calendar.example/events.json'),
            /unsupported format/
        );
    } finally {
        globalThis.fetch = originalFetch;
    }
});
