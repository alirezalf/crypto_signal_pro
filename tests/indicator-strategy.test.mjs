import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let indicators;
let processIndicators;
let evaluateStrategy;
let calculateChartDomain;
let STRATEGY_MODULES;
let StrategyType;
let SignalType;
let analyzeReasonType;
let IndicatorSelector;
let SignalDetailsTab;
let PatternMarker;
let buildPatternPoints;
let CustomTooltip;
let ChartLegend;
let detectChartPatterns;
let ChartStructureMarker;

before(async () => {
    server = await createServer({
        configFile: false,
        optimizeDeps: { noDiscovery: true, entries: [] },
        server: { middlewareMode: true, hmr: false },
        appType: 'custom'
    });

    [indicators, { processIndicators }, { evaluateStrategy }, { calculateChartDomain },
        { STRATEGY_MODULES }, { StrategyType, SignalType }, { analyzeReasonType },
        { default: IndicatorSelector }, { default: SignalDetailsTab }, { PatternMarker, buildPatternPoints },
        { CustomTooltip }, { default: ChartLegend }] =
        await Promise.all([
            server.ssrLoadModule('/services/indicators.ts'),
            server.ssrLoadModule('/services/indicatorProcessor.ts'),
            server.ssrLoadModule('/services/strategyAnalysis.ts'),
            server.ssrLoadModule('/services/chartUtils.ts'),
            server.ssrLoadModule('/services/strategies/index.ts'),
            server.ssrLoadModule('/types/enums.ts'),
            server.ssrLoadModule('/services/analysisReasons.ts'),
            server.ssrLoadModule('/components/chart-header/IndicatorSelector.tsx'),
            server.ssrLoadModule('/components/signal-panel/SignalDetailsTab.tsx'),
            server.ssrLoadModule('/components/chart/ChartPatterns.tsx'),
            server.ssrLoadModule('/components/chart/CustomTooltip.tsx'),
            server.ssrLoadModule('/components/chart/ChartLegend.tsx')
        ]);
    ({ detectChartPatterns } = await server.ssrLoadModule('/services/chartPatternDetection.ts'));
    ({ ChartStructureMarker } = await server.ssrLoadModule('/components/chart/ChartStructurePatterns.tsx'));
});

after(async () => {
    await server?.close();
});

const config = () => ({
    rsiPeriod: 14,
    rsiOverbought: 70,
    rsiOversold: 30,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
    riskRewardRatio: 2,
    investmentAmount: 1000,
    leverage: 1,
    slippage: 0,
    tradingFees: 0,
    exchange: 'binance',
    apiSource: 'REST',
    backtestCandles: 300
});

const createCandles = (closes, start = Date.UTC(2026, 0, 1)) => closes.map((close, index) => ({
    time: String(index),
    timestamp: start + index * 60_000,
    open: close,
    high: close + 1,
    low: close - 1,
    close,
    volume: 100
}));

const risingCandles = (length = 120) =>
    createCandles(Array.from({ length }, (_, index) => 100 + index));

test('RSI distinguishes a flat market from one-sided moves', () => {
    const flat = createCandles(Array(30).fill(100));
    const up = createCandles(Array.from({ length: 30 }, (_, index) => 100 + index));
    const down = createCandles(Array.from({ length: 30 }, (_, index) => 130 - index));

    assert.equal(indicators.calculateRSI(flat, 14).at(-1).rsi, 50);
    assert.equal(indicators.calculateRSI(up, 14).at(-1).rsi, 100);
    assert.equal(indicators.calculateRSI(down, 14).at(-1).rsi, 0);
    assert.throws(() => indicators.calculateRSI(flat, 0), /positive integer/);
});

test('MACD waits for its EMA and signal-line warm-up periods', () => {
    const candles = createCandles(Array.from({ length: 20 }, (_, index) => 100 + index));
    const result = indicators.calculateMACD(candles, 3, 5, 2);

    assert.equal(result[3].macd, undefined);
    assert.ok(Number.isFinite(result[4].macd));
    assert.equal(result[4].signal, undefined);
    assert.ok(Number.isFinite(result[5].signal));
    assert.ok(Number.isFinite(result[5].histogram));
    assert.throws(() => indicators.calculateMACD(candles, 5, 3, 2), /less than slow/);
});

test('moving averages, standard deviation and correlation return expected values', () => {
    const candles = createCandles([1, 2, 3, 4, 5]).map((candle, index) => ({
        ...candle,
        comparisonClose: index + 10
    }));
    const ema = indicators.calculateEMA(candles, 3);
    const sma = indicators.calculateSMA(candles, 3);

    assert.equal(ema[1], null);
    assert.equal(ema[2], 2);
    assert.equal(ema[3], 3);
    assert.equal(sma[1], null);
    assert.equal(sma[2], 2);
    assert.equal(sma[3], 3);
    assert.ok(Math.abs(indicators.calculateStdDev([1, 2, 3]) - Math.sqrt(2 / 3)) < 1e-12);
    assert.equal(indicators.calculateCorrelation(candles, 5), 1);
    assert.equal(indicators.calculateCorrelation(candles.map(candle => ({
        ...candle,
        comparisonClose: -candle.close
    })), 5), -1);
});

test('Bollinger bands require a full period and use population standard deviation', () => {
    const candles = createCandles(Array(20).fill(100));
    const result = indicators.calculateBollinger(candles);

    assert.equal(result[18].middleBand, undefined);
    assert.equal(result[19].middleBand, 100);
    assert.equal(result[19].upperBand, 100);
    assert.equal(result[19].lowerBand, 100);
});

test('ATR, ADX and choppiness produce correctly warmed and bounded values', () => {
    const candles = risingCandles(80);
    const atr = indicators.calculateATR(candles, 14);
    const adx = indicators.calculateADX(candles, 14);
    const choppiness = indicators.calculateChoppinessIndex(candles, 14);

    assert.equal(atr[13].atr, undefined);
    assert.equal(atr[14].atr, 2);
    assert.equal(adx[26].adx, undefined);
    assert.equal(adx[27].adx, 100);
    assert.ok(Number.isFinite(adx.at(-1).diPlus));
    assert.ok(Number.isFinite(adx.at(-1).diMinus));
    assert.ok(choppiness.slice(14).every(candle =>
        Number.isFinite(candle.choppiness) && candle.choppiness >= 0 && candle.choppiness <= 100
    ));
    const flat = createCandles(Array(30).fill(100)).map(candle => ({
        ...candle,
        high: 100,
        low: 100
    }));
    assert.equal(indicators.calculateChoppinessIndex(flat, 14).at(-1).choppiness, undefined);
});

test('Ichimoku uses exact 9, 26, 52 and 26-period cloud displacement windows', () => {
    const result = indicators.calculateIchimoku(risingCandles(90));

    assert.equal(result[7].tenkan, undefined);
    assert.ok(Number.isFinite(result[8].tenkan));
    assert.equal(result[24].kijun, undefined);
    assert.ok(Number.isFinite(result[25].kijun));
    assert.equal(result[50].senkouB, undefined);
    assert.ok(Number.isFinite(result[51].senkouB));
    assert.equal(result[76].kumoB, undefined);
    assert.ok(Number.isFinite(result[77].kumoB));
});

test('SuperTrend follows rising and falling regimes without leaking calculation state', () => {
    const rising = indicators.calculateSuperTrend(risingCandles(80));
    const falling = indicators.calculateSuperTrend(
        createCandles(Array.from({ length: 80 }, (_, index) => 100 - index * 0.5))
    );

    assert.equal(rising.at(-1).superTrendDirection, 'Bullish');
    assert.equal(falling.at(-1).superTrendDirection, 'Bearish');
    assert.equal(Object.keys(rising.at(-1)).some(key => key.startsWith('_temp')), false);
});

test('VWAP resets each UTC day and Heikin-Ashi initializes from the first candle', () => {
    const start = Date.UTC(2026, 0, 1);
    const candles = [
        { ...createCandles([100], start)[0], high: 100, low: 100, volume: 1 },
        { ...createCandles([120], start + 60_000)[0], high: 120, low: 120, volume: 1 },
        { ...createCandles([200], start + 86_400_000)[0], high: 200, low: 200, volume: 3 },
        { ...createCandles([220], start + 86_460_000)[0], high: 220, low: 220, volume: 1 }
    ];
    const vwap = indicators.calculateVWAP(candles);
    const weeklyVwap = indicators.calculateVWAP([
        { ...candles[0], timestamp: start },
        { ...candles[1], timestamp: start + 7 * 86_400_000 }
    ]);
    const heikinAshi = indicators.calculateHeikinAshi([
        { ...candles[0], open: 98, close: 102, high: 104, low: 96 }
    ]);

    assert.equal(vwap[1].vwap, 110);
    assert.equal(vwap[2].vwap, 200);
    assert.equal(vwap[3].vwap, 205);
    assert.equal(weeklyVwap.at(-1).vwap, undefined);
    assert.equal(heikinAshi[0].haOpen, 100);
});

test('three-candle star patterns require a confirmed reversal close', () => {
    const make = values => values.map((candle, index) => ({
        ...createCandles([candle.close])[0],
        ...candle,
        timestamp: index
    }));
    const morning = make([
        { open: 110.5, close: 110, high: 111, low: 109.5 },
        { open: 108.5, close: 108, high: 109, low: 107.5 },
        { open: 106.5, close: 106, high: 107, low: 105.5 },
        { open: 104.5, close: 104, high: 105, low: 103.5 },
        { open: 102.5, close: 102, high: 103, low: 101.5 },
        { open: 105, close: 95, high: 106, low: 94 },
        { open: 95.2, close: 95.4, high: 96, low: 94.8 },
        { open: 95.5, close: 102, high: 103, low: 95 }
    ]);
    const evening = make([
        { open: 89.5, close: 90, high: 90.5, low: 89 },
        { open: 91.5, close: 92, high: 92.5, low: 91 },
        { open: 93.5, close: 94, high: 94.5, low: 93 },
        { open: 95.5, close: 96, high: 96.5, low: 95 },
        { open: 97.5, close: 98, high: 98.5, low: 97 },
        { open: 95, close: 105, high: 106, low: 94 },
        { open: 104.8, close: 104.6, high: 105.2, low: 104 },
        { open: 104.5, close: 98, high: 105, low: 97 }
    ]);

    assert.equal(indicators.detectPatterns(morning).at(-1).candlePattern, 'Morning Star');
    assert.equal(indicators.detectPatterns(evening).at(-1).candlePattern, 'Evening Star');
    assert.equal(indicators.detectPatterns(morning.slice(-3)).at(-1).candlePattern, null);
});

test('expanded candle patterns distinguish piercing lines, hanging men and three-soldier continuations', () => {
    const make = values => values.map((candle, index) => ({
        ...createCandles([candle.close])[0],
        ...candle,
        timestamp: index
    }));
    const piercing = make([
        { open: 110.5, close: 110, high: 111, low: 109.5 },
        { open: 108.5, close: 108, high: 109, low: 107.5 },
        { open: 106.5, close: 106, high: 107, low: 105.5 },
        { open: 104.5, close: 104, high: 105, low: 103.5 },
        { open: 102.5, close: 102, high: 103, low: 101.5 },
        { open: 111, close: 100, high: 112, low: 99 },
        { open: 99, close: 106, high: 107, low: 98 }
    ]);
    const darkCloud = make([
        { open: 99.5, close: 100, high: 100.5, low: 99 },
        { open: 101.5, close: 102, high: 102.5, low: 101 },
        { open: 103.5, close: 104, high: 104.5, low: 103 },
        { open: 105.5, close: 106, high: 106.5, low: 105 },
        { open: 107.5, close: 108, high: 108.5, low: 107 },
        { open: 100, close: 110, high: 111, low: 99 },
        { open: 111, close: 104, high: 112, low: 103 }
    ]);
    const hangingMan = make([
        { open: 100, close: 101, high: 101.5, low: 99.5 },
        { open: 101, close: 102, high: 102.5, low: 100.5 },
        { open: 102, close: 103, high: 103.5, low: 101.5 },
        { open: 103, close: 104, high: 104.5, low: 102.5 },
        { open: 104, close: 103.7, high: 104.1, low: 101.8 }
    ]);
    const soldiers = make([
        { open: 114, close: 113, high: 114.5, low: 112.5 },
        { open: 113, close: 112, high: 113.5, low: 111.5 },
        { open: 112, close: 111, high: 112.5, low: 110.5 },
        { open: 111, close: 110, high: 111.5, low: 109.5 },
        { open: 110, close: 109, high: 110.5, low: 108.5 },
        { open: 110, close: 109, high: 110.5, low: 108.5 },
        { open: 109, close: 108, high: 109.5, low: 107.5 },
        { open: 108, close: 107, high: 108.5, low: 106.5 },
        { open: 107, close: 108.8, high: 109, low: 106.8 },
        { open: 108.5, close: 110.5, high: 110.7, low: 108.3 },
        { open: 110.2, close: 112.2, high: 112.4, low: 110 }
    ]);
    const crows = make([
        { open: 99.5, close: 100, high: 100.5, low: 99 },
        { open: 101.5, close: 102, high: 102.5, low: 101 },
        { open: 103.5, close: 104, high: 104.5, low: 103 },
        { open: 105.5, close: 106, high: 106.5, low: 105 },
        { open: 107.5, close: 108, high: 108.5, low: 107 },
        { open: 110, close: 109, high: 110.5, low: 108.5 },
        { open: 109.5, close: 108, high: 110, low: 107.5 },
        { open: 108.5, close: 107, high: 109, low: 106.5 }
    ]);

    assert.equal(indicators.detectPatterns(piercing).at(-1).candlePattern, 'Piercing Line');
    assert.equal(indicators.detectPatterns(darkCloud).at(-1).candlePattern, 'Dark Cloud Cover');
    assert.equal(indicators.detectPatterns(hangingMan).at(-1).candlePattern, 'Hanging Man');
    assert.equal(indicators.detectPatterns(soldiers).at(-1).candlePattern, 'Three White Soldiers');
    assert.equal(indicators.detectPatterns(crows).at(-1).candlePattern, 'Three Black Crows');
});

test('engulfing patterns require a prior trend and full real-body engulfment', () => {
    const make = values => values.map((candle, index) => ({
        ...createCandles([candle.close])[0],
        ...candle,
        timestamp: index
    }));
    const downtrend = [
        { open: 110.5, close: 110, high: 111, low: 109.5 },
        { open: 108.5, close: 108, high: 109, low: 107.5 },
        { open: 106.5, close: 106, high: 107, low: 105.5 },
        { open: 104.5, close: 104, high: 105, low: 103.5 },
        { open: 102.5, close: 102, high: 103, low: 101.5 }
    ];
    const uptrend = downtrend.map(candle => ({
        open: 220 - candle.open,
        close: 220 - candle.close,
        high: 220 - candle.low,
        low: 220 - candle.high
    }));
    const bullish = make([
        ...downtrend,
        { open: 110, close: 100, high: 111, low: 99 },
        { open: 99, close: 112, high: 113, low: 98 }
    ]);
    const bearish = make([
        ...uptrend,
        { open: 100, close: 110, high: 111, low: 99 },
        { open: 111, close: 98, high: 112, low: 97 }
    ]);

    assert.equal(indicators.detectPatterns(bullish).at(-1).candlePattern, 'Bullish Engulfing');
    assert.equal(indicators.detectPatterns(bearish).at(-1).candlePattern, 'Bearish Engulfing');
    assert.equal(indicators.detectPatterns(bullish.slice(-3)).at(-1).candlePattern, null);
});

test('doji subtypes and spinning tops are classified by wick and body proportions', () => {
    const make = last => indicators.detectPatterns([
        makePatternCandle(0, 100, 101, 102, 99),
        makePatternCandle(1, 101, 102, 103, 100),
        makePatternCandle(2, last.open, last.close, last.high, last.low)
    ]).at(-1).candlePattern;

    assert.equal(make({ open: 109.9, close: 110, high: 110, low: 100 }), 'Dragonfly Doji');
    assert.equal(make({ open: 100, close: 100.1, high: 110, low: 100 }), 'Gravestone Doji');
    assert.equal(make({ open: 104.9, close: 105, high: 110, low: 100 }), 'Long-legged Doji');
    assert.equal(make({ open: 104, close: 106, high: 110, low: 100 }), 'Spinning Top');
});

test('single-candle reversal shapes require a prior trend, not candle color alone', () => {
    const downtrend = [
        { open: 110.5, close: 110, high: 111, low: 109.5 },
        { open: 108.5, close: 108, high: 109, low: 107.5 },
        { open: 106.5, close: 106, high: 107, low: 105.5 },
        { open: 104.5, close: 104, high: 105, low: 103.5 },
        { open: 104, close: 103.7, high: 104.1, low: 101.8 }
    ].map((values, index) => ({
        ...createCandles([values.close])[0],
        ...values,
        timestamp: index
    }));
    const noTrend = [
        ...Array.from({ length: 4 }, (_, index) => ({
            ...createCandles([100])[0],
            open: 100,
            close: 100,
            high: 101,
            low: 99,
            timestamp: index
        })),
        { ...downtrend.at(-1), timestamp: 4 }
    ];

    assert.equal(indicators.detectPatterns(downtrend).at(-1).candlePattern, 'Hammer');
    assert.equal(indicators.detectPatterns(noTrend).at(-1).candlePattern, null);
});

test('pivot, Fibonacci and order-block modules use confirmed prior candles', () => {
    const candles = risingCandles(25);
    Object.assign(candles[0], { high: 110, low: 90, close: 100 });
    const pivots = indicators.calculatePivots(candles);
    const fib = indicators.calculateFibonacci(candles);
    const orderBlockCandles = [
        { open: 100, close: 99, high: 101, low: 98 },
        { open: 99, close: 102, high: 103, low: 99 },
        { open: 102, close: 104, high: 105, low: 101 },
        { open: 104, close: 104, high: 105, low: 103 },
        { open: 104, close: 104, high: 105, low: 103 }
    ].map((values, index) => ({
        ...createCandles([100])[0],
        ...values,
        timestamp: index,
        volume: 100
    }));
    const orderBlocks = indicators.calculateSMC(orderBlockCandles);

    assert.equal(pivots[1].pivot, (110 + 90 + 100) / 3);
    assert.equal(pivots[1].r1, 110);
    assert.equal(pivots[1].s1, 90);
    assert.equal(fib[20].fib0, 120);
    assert.equal(fib[20].fib100, 90);
    assert.equal(fib[20].fibDirection, 'Bullish');
    assert.ok(fib[20].fib61 < fib[20].fib50);
    assert.equal(orderBlocks[0].orderBlock, 'Bullish');
    assert.equal(orderBlockCandles[0].orderBlock, undefined);
});

test('auto Fibonacci retracements follow the latest swing direction and exclude the active candle', () => {
    const makeRange = () => createCandles(Array(25).fill(100)).map(candle => ({
        ...candle,
        high: 100,
        low: 100
    }));
    const bullishCandles = makeRange();
    bullishCandles[3].low = 90;
    bullishCandles[17].high = 110;
    bullishCandles[20].high = 1000;
    bullishCandles[20].low = 1;

    const bullish = indicators.calculateFibonacci(bullishCandles)[20];
    assert.equal(bullish.fibDirection, 'Bullish');
    assert.equal(bullish.fib0, 110);
    assert.equal(bullish.fib23, 105.28);
    assert.equal(bullish.fib50, 100);
    assert.equal(bullish.fib100, 90);

    const bearishCandles = makeRange();
    bearishCandles[3].high = 110;
    bearishCandles[17].low = 90;
    const bearish = indicators.calculateFibonacci(bearishCandles)[20];
    assert.equal(bearish.fibDirection, 'Bearish');
    assert.equal(bearish.fib0, 90);
    assert.equal(bearish.fib23, 94.72);
    assert.equal(bearish.fib100, 110);
});

test('indicator pipeline calculates chart overlays independently of selected strategy', () => {
    const rawCandles = risingCandles(120);
    const processed = processIndicators(rawCandles, config());
    const latest = processed.at(-1);

    assert.ok(Number.isFinite(latest.rsi));
    assert.ok(Number.isFinite(latest.macd));
    assert.ok(Number.isFinite(latest.adx));
    assert.ok(Number.isFinite(latest.choppiness));
    assert.ok(Number.isFinite(latest.tenkan));
    assert.ok(Number.isFinite(latest.senkouB));
    assert.ok(Number.isFinite(latest.kumoB));
    assert.ok(Number.isFinite(latest.superTrend));
    assert.ok(Number.isFinite(latest.vwap));
    assert.ok(Number.isFinite(latest.ema50));
    assert.equal(Object.keys(latest).some(key => key.startsWith('_temp')), false);
    assert.equal(rawCandles.at(-1).rsi, undefined);
    assert.throws(
        () => processIndicators(rawCandles, { ...config(), macdFast: 26 }),
        /fast less than slow/
    );
});

test('chart legend reflects the selected strategy even when indicator layers are hidden', () => {
    const renderLegend = strategy => renderToStaticMarkup(createElement(ChartLegend, {
        settings: { hideAll: true },
        activeStrategy: strategy,
        analysisResult: { type: SignalType.BUY, technicalScore: 64 }
    }));

    const rsiMarkup = renderLegend(StrategyType.RSI);
    const bollingerMarkup = renderLegend(StrategyType.BOLLINGER);

    assert.match(rsiMarkup, /RSI Momentum/);
    assert.match(rsiMarkup, /BUY 64\/100/);
    assert.match(bollingerMarkup, /Bollinger Bands/);
    assert.notEqual(rsiMarkup, bollingerMarkup);
});

test('backtest count is labeled as hypothetical trades on historical market data', () => {
    const html = renderToStaticMarkup(createElement(ChartLegend, {
        settings: { hideAll: false },
        backtestTradeCount: 3
    }));

    assert.match(html, /معاملات فرضی بک‌تست روی داده‌های تاریخی \(3\)/);
    assert.match(html, /قیمت کندل‌ها از منبع بازار دریافت می‌شود اما سفارش واقعی ثبت نشده است/);
});

test('Ichimoku visible cloud contributes to chart auto-scaling', () => {
    const domain = calculateChartDomain([{
        close: 100,
        candleLow: 99,
        candleHigh: 101,
        kumoA: 80,
        kumoB: 120
    }], {
        hideAll: false,
        showIchimoku: true,
        showBollinger: false
    });

    assert.ok(domain.minPrice < 80);
    assert.ok(domain.maxPrice > 120);
});

test('active SuperTrend overlay contributes to chart auto-scaling', () => {
    const domain = calculateChartDomain([{
        close: 100,
        candleLow: 99,
        candleHigh: 101,
        superTrend: 120
    }], {
        hideAll: false,
        showSuperTrend: true
    });

    assert.ok(domain.maxPrice > 120);
});

test('EMA 200 overlay contributes to chart auto-scaling when enabled', () => {
    const domain = calculateChartDomain([{
        close: 100,
        candleLow: 99,
        candleHigh: 101,
        ema200: 120
    }], {
        hideAll: false,
        showEMA200: true
    });

    assert.ok(domain.maxPrice > 120);
});

test('each strategy has an independent registry entry and evaluates to a finite score', () => {
    const processed = processIndicators(risingCandles(120), config());
    const strategyTypes = Object.values(StrategyType);

    assert.deepEqual(Object.keys(STRATEGY_MODULES).sort(), [...strategyTypes].sort());
    for (const strategyType of strategyTypes) {
        const module = STRATEGY_MODULES[strategyType];
        const result = evaluateStrategy(processed, config(), strategyType);
        assert.ok(module.name.length > 0);
        assert.ok(Number.isFinite(result.score), `${strategyType} should return a finite score`);
        assert.ok(Array.isArray(result.reasons));
    }
    const rsiAnalysis = evaluateStrategy(processed, config(), StrategyType.RSI);
    assert.ok(rsiAnalysis.reasons.some(reason => reason.includes('Strong Bullish Trend Confirmed')));
});

test('analysis evidence is counted by signal alignment, opposition, warnings, and neutral context', () => {
    const opposingBullish = analyzeReasonType('Bearish Engulfing', SignalType.BUY);
    const alignedBearish = analyzeReasonType('Bearish Engulfing', SignalType.SELL);
    const warning = analyzeReasonType('Caution: No Strong Candle Pattern yet', SignalType.BUY);
    const neutral = analyzeReasonType('Doji (Indecision)', SignalType.BUY);
    const neutralDragonfly = analyzeReasonType('Dragonfly Doji (Indecision)', SignalType.BUY);
    const contextualDragonfly = analyzeReasonType('Dragonfly Doji at Support', SignalType.BUY);
    const neutralSignal = analyzeReasonType('Bullish Engulfing', SignalType.NEUTRAL);
    const bearishTrendAgainstBuy = analyzeReasonType(
        'Strong Bearish Trend Confirmed (ADX: 32)',
        SignalType.BUY
    );

    assert.equal(opposingBullish.category, 'opposition');
    assert.equal(alignedBearish.category, 'confirmation');
    assert.equal(warning.category, 'warning');
    assert.equal(neutral.category, 'info');
    assert.equal(neutralDragonfly.category, 'info');
    assert.equal(contextualDragonfly.category, 'confirmation');
    assert.equal(neutralSignal.category, 'info');
    assert.equal(bearishTrendAgainstBuy.category, 'opposition');
    assert.match(bearishTrendAgainstBuy.fa, /ADX: 32/);
});

test('sell evidence labels use sell colors and explicitly expose conflicting indicators', () => {
    const html = renderToStaticMarkup(createElement(SignalDetailsTab, {
        signal: {
            type: SignalType.SELL,
            reason: ['Bearish OB', 'Bullish Engulfing', 'MACD Zero Line Bullish Breakout'],
            entryPrice: 100,
            stopLoss: 110,
            takeProfit1: 95,
            takeProfit2: 90,
            takeProfit3: 80
        },
        currentCoinId: 'BTC',
        updatedAt: Date.now(),
        priceSource: 'history',
        hasReliableData: true,
        strategyType: StrategyType.RSI,
        potentialCandidates: [],
        formatCurrency: value => String(value),
        setShowPreview: () => {}
    }));

    assert.match(html, /خروجی استراتژی فعال \(RSI\): <strong>فروش<\/strong>/);
    assert.match(html, /همسو با فروش: 1/);
    assert.match(html, /مخالف فروش: 2/);
    assert.match(html, /شواهد متعارض‌اند/);
    assert.match(html, /text-rose-400/);
    assert.match(html, /احتمال موفقیت را نشان نمی‌دهد/);
});

test('indicator dropdown exposes candle pattern cards as a standard overlay toggle', () => {
    const html = renderToStaticMarkup(createElement(IndicatorSelector, {
        showIndicators: true,
        setShowIndicators: () => {},
        setShowChartTypes: () => {},
        chartSettings: {},
        onToggleIndicator: () => {},
        onOpenGuide: () => {}
    }));

    assert.match(html, /الگوهای کندلی/);
    assert.match(html, /الگوهای ساختاری/);
    assert.match(html, /کنج‌ها و پرچم‌ها · جدا از الگوهای کندلی/);
    assert.match(html, /راهنمای Signal Lines/);
    assert.match(html, /MACD \(۱۲، ۲۶، ۹\)/);
    assert.match(html, /راهنمای EMA 200/);
    assert.match(html, /منتظر سیگنال معتبر/);
    assert.equal((html.match(/aria-label="راهنمای /g) ?? []).length, 13);
    assert.match(html, /<button/);
});

test('candle pattern markers remain non-interactive so chart hover and zoom work', () => {
    const html = renderToStaticMarkup(createElement(PatternMarker, {
        cx: 100,
        cy: 100,
        payload: {
            time: '12:00',
            price: 99,
            name: 'Bullish Engulfing',
            label: 'پوشا ↑',
            direction: 'Bullish',
            meaning: 'خریداران کندل قبلی را پوشانده‌اند.'
        }
    }));

    assert.match(html, /پوشای صعودی/);
    assert.match(html, /بدنهٔ کندل صعودی/);
    assert.doesNotMatch(html, /Bullish Engulfing/);
    assert.match(html, /pointer-events="none"/);
});

test('chart overlay maps detected candle patterns to their price and direction', () => {
    const patterns = ['Doji', 'Hammer', 'Bearish Engulfing', 'Morning Star'];
    const candles = createCandles([100, 101, 102, 103]).map((candle, index) => ({
        ...candle,
        candlePattern: patterns[index],
        patternDirection: index === 0 ? 'Neutral' : index === 2 ? 'Bearish' : 'Bullish'
    }));
    const points = buildPatternPoints(candles);

    assert.equal(points.length, 4);
    assert.equal(points[0].name, 'Doji');
    assert.equal(points[0].label, 'دوجی');
    assert.equal(points[1].name, 'Hammer');
    assert.equal(points[1].label, 'چکش');
    assert.equal(points[2].name, 'Bearish Engulfing');
    assert.equal(points[3].name, 'Morning Star');
    assert.equal(points[1].price, candles[1].low);
    assert.equal(points[2].price, candles[2].high);
    assert.equal(points[2].direction, 'Bearish');
});

const makePatternCandle = (index, open, close, high, low) => ({
    ...createCandles([close])[0],
    time: String(index),
    timestamp: index * 60_000,
    open,
    close,
    high,
    low,
    volume: 100
});

const makeWedgeCandles = (rising, breakout = false) => {
    const candles = Array.from({ length: 24 }, (_, index) => {
        const upper = rising ? 100 + index * 0.35 : 130 - index * 0.75;
        const lower = rising ? 90 + index * 0.75 : 120 - index * 0.35;
        const close = (upper + lower) / 2;
        return makePatternCandle(index, close, close, upper, lower);
    });
    const upperAtEnd = rising ? 100 + 24 * 0.35 : 130 - 24 * 0.75;
    const lowerAtEnd = rising ? 90 + 24 * 0.75 : 120 - 24 * 0.35;
    const midpoint = (upperAtEnd + lowerAtEnd) / 2;
    const close = !breakout
        ? midpoint
        : rising
            ? lowerAtEnd - 0.5
            : upperAtEnd + 0.5;
    candles.push(makePatternCandle(24, midpoint, close, Math.max(midpoint, close) + 0.1, Math.min(midpoint, close) - 0.1));
    candles.push(makePatternCandle(25, close, close, close + 0.1, close - 0.1));
    return candles;
};

const makeFlagCandles = (bullish, breakout = false) => {
    const candles = Array.from({ length: 12 }, (_, index) => {
        const close = bullish ? 100 + index * 1.2 : 150 - index * 1.5;
        return makePatternCandle(index, close - 0.2, close, close + 0.4, close - 0.4);
    });
    const impulseEnd = candles.at(-1).close;
    const consolidation = Array.from({ length: 8 }, (_, index) => {
        const close = bullish ? impulseEnd - index * 0.4 : impulseEnd + index * 0.45;
        return makePatternCandle(12 + index, close + 0.1, close, close + 0.35, close - 0.35);
    });
    candles.push(...consolidation);
    const consolidationHigh = Math.max(...consolidation.map(candle => candle.high));
    const consolidationLow = Math.min(...consolidation.map(candle => candle.low));
    const priorClose = consolidation.at(-1).close;
    if (breakout) {
        const close = bullish ? consolidationHigh + 0.5 : consolidationLow - 0.5;
        candles.push(makePatternCandle(20, priorClose, close, Math.max(priorClose, close) + 0.1, Math.min(priorClose, close) - 0.1));
    }
    const last = candles.at(-1);
    candles.push(makePatternCandle(21, last.close, last.close, last.close + 0.1, last.close - 0.1));
    return candles;
};

test('chart pattern detector marks wedge bias and waits for directional breakout confirmation', () => {
    const rising = detectChartPatterns(makeWedgeCandles(true));
    const falling = detectChartPatterns(makeWedgeCandles(false));
    const confirmedRising = detectChartPatterns(makeWedgeCandles(true, true));
    const confirmedFalling = detectChartPatterns(makeWedgeCandles(false, true));

    assert.ok(rising.some(pattern => pattern.name === 'Rising Wedge' &&
        pattern.direction === 'Bearish' && pattern.status === 'forming'));
    assert.ok(falling.some(pattern => pattern.name === 'Falling Wedge' &&
        pattern.direction === 'Bullish' && pattern.status === 'forming'));
    assert.ok(confirmedRising.some(pattern => pattern.name === 'Rising Wedge' &&
        pattern.direction === 'Bearish' && pattern.status === 'confirmed'));
    assert.ok(confirmedFalling.some(pattern => pattern.name === 'Falling Wedge' &&
        pattern.direction === 'Bullish' && pattern.status === 'confirmed'));
});

test('chart pattern detector identifies bull and bear flags only after a directional impulse', () => {
    const formingBull = detectChartPatterns(makeFlagCandles(true));
    const formingBear = detectChartPatterns(makeFlagCandles(false));
    const confirmedBull = detectChartPatterns(makeFlagCandles(true, true));
    const confirmedBear = detectChartPatterns(makeFlagCandles(false, true));

    assert.ok(formingBull.some(pattern => pattern.name === 'Bull Flag' &&
        pattern.direction === 'Bullish' && pattern.status === 'forming'));
    assert.ok(formingBear.some(pattern => pattern.name === 'Bear Flag' &&
        pattern.direction === 'Bearish' && pattern.status === 'forming'));
    assert.ok(confirmedBull.some(pattern => pattern.name === 'Bull Flag' &&
        pattern.direction === 'Bullish' && pattern.status === 'confirmed'));
    assert.ok(confirmedBear.some(pattern => pattern.name === 'Bear Flag' &&
        pattern.direction === 'Bearish' && pattern.status === 'confirmed'));
});

test('chart structure marker is informative but does not intercept chart interaction', () => {
    const html = renderToStaticMarkup(createElement(ChartStructureMarker, {
        cx: 100,
        cy: 100,
        payload: {
            name: 'Rising Wedge',
            direction: 'Bearish',
            status: 'confirmed',
            startTime: '1',
            time: '2',
            price: 99
        }
    }));

    assert.match(html, /کنج صعودی/);
    assert.match(html, /گرایش نزولی/);
    assert.match(html, /شکست کندلی تأییدشده/);
    assert.match(html, /pointer-events="none"/);
});

test('candle tooltip keeps OHLC values when a pattern overlay payload is first', () => {
    const html = renderToStaticMarkup(createElement(CustomTooltip, {
        active: true,
        settings: { showPatterns: true },
        payload: [
            { payload: { price: 102, name: 'pattern marker' } },
            { payload: {
                time: '12:00',
                candleOpen: 100,
                candleHigh: 103,
                candleLow: 99,
                candleClose: 102,
                volume: 5,
                candlePattern: 'Bullish Engulfing',
                patternDirection: 'Bullish'
            } }
        ]
    }));

    assert.match(html, /O:/);
    assert.match(html, /H:/);
    assert.match(html, /L:/);
    assert.match(html, /103\.00/);
    assert.match(html, /99\.00/);
    assert.match(html, /پوشای صعودی — صعودی/);
});

test('hybrid strategy uses learned weights and refuses to score without regime data', () => {
    const processed = processIndicators(risingCandles(120), config());
    const hybrid = STRATEGY_MODULES[StrategyType.HYBRID].analyze;
    const defaultResult = hybrid(processed, config());
    const zeroWeights = hybrid(processed, config(), {
        trend: 0,
        rsi: 0,
        macd: 0,
        priceAction: 0,
        smc: 0,
        volatility: 0
    });
    const withoutADX = processed.map(candle => ({ ...candle, adx: undefined }));

    assert.ok(defaultResult.score > zeroWeights.score);
    assert.equal(zeroWeights.score, 0);
    assert.match(hybrid(withoutADX, config()).reasons[0], /not ready/i);
});

test('hybrid applies a single SMC contribution in a weak-trend regime', () => {
    const candles = Array.from({ length: 60 }, (_, index) => ({
        ...createCandles([99])[0],
        timestamp: index * 60_000,
        open: 99,
        high: 101,
        low: 98,
        close: 99,
        volume: 100,
        rsi: 50,
        macd: 0,
        signal: 0,
        histogram: 0,
        upperBand: 110,
        middleBand: 100,
        lowerBand: 90,
        superTrend: 90,
        superTrendDirection: 'Bullish',
        adx: 25,
        atr: 1
    }));
    Object.assign(candles[46], { high: 100, low: 99 });
    Object.assign(candles[48], { open: 104, close: 105, high: 106, low: 104 });
    Object.assign(candles.at(-1), { close: 100.5 });

    const result = STRATEGY_MODULES[StrategyType.HYBRID].analyze(candles, config(), {
        trend: 0,
        rsi: 1,
        macd: 1,
        priceAction: 1,
        smc: 1,
        volatility: 1
    });

    assert.equal(result.score, 36);
    assert.equal(result.reasons.filter(reason => reason.includes('FVG')).length, 1);
    assert.equal(result.trace.regime, 'weak-trend');
    assert.equal(result.trace.baseScore, result.score);
    assert.equal(result.trace.finalScore, result.score);
    assert.equal(result.trace.components.length, 6);
    assert.equal(
        result.trace.components.reduce((sum, component) => sum + component.contribution, 0),
        result.trace.baseScore
    );
    assert.equal(
        result.trace.components.find(component => component.module === 'smc').regimeMultiplier,
        0.8
    );
});

test('individual strategy modules use their own signal conditions', () => {
    const base = risingCandles(60).map(candle => ({ ...candle }));
    const latest = base.at(-1);
    latest.rsi = 20;
    assert.equal(STRATEGY_MODULES[StrategyType.RSI].analyze(base, config()).score, 60);

    const macdCandles = base.map(candle => ({
        ...candle,
        macd: -2,
        signal: -1,
        histogram: -1
    }));
    Object.assign(macdCandles.at(-2), { macd: -2, signal: -1.5, histogram: -0.5 });
    Object.assign(macdCandles.at(-1), { macd: -1, signal: -1.5, histogram: 0.5 });
    assert.ok(STRATEGY_MODULES[StrategyType.MACD].analyze(macdCandles, config()).score >= 85);

    const bollingerCandles = base.map(candle => ({
        ...candle,
        upperBand: 105,
        middleBand: 100,
        lowerBand: 95
    }));
    bollingerCandles.at(-1).close = 106;
    assert.equal(STRATEGY_MODULES[StrategyType.BOLLINGER].analyze(bollingerCandles, config()).score, 40);
    const flatBands = base.map(candle => ({
        ...candle,
        close: 100,
        upperBand: 100,
        middleBand: 100,
        lowerBand: 100
    }));
    assert.equal(STRATEGY_MODULES[StrategyType.BOLLINGER].analyze(flatBands, config()).score, 0);

    const trendCandles = base.map(candle => ({ ...candle, superTrend: 95, superTrendDirection: 'Bullish', adx: 20 }));
    assert.equal(STRATEGY_MODULES[StrategyType.SUPERTREND].analyze(trendCandles, config()).score, 30);

    const ichimokuCandles = base.map(candle => ({
        ...candle,
        tenkan: 2,
        kijun: 1,
        kumoA: 1.5,
        kumoB: 1
    }));
    Object.assign(ichimokuCandles.at(-2), { tenkan: 1, kijun: 1.5 });
    ichimokuCandles.at(-1).close = 3;
    assert.ok(STRATEGY_MODULES[StrategyType.ICHIMOKU].analyze(ichimokuCandles, config()).score > 0);

    const actionCandles = base.map(candle => ({ ...candle }));
    Object.assign(actionCandles.at(-1), {
        close: 100.5,
        rsi: 30,
        s1: 100,
        candlePattern: 'Bullish Engulfing'
    });
    assert.equal(STRATEGY_MODULES[StrategyType.PRICE_ACTION].analyze(actionCandles, config()).score, 90);

    const smcCandles = base.map(candle => ({
        ...candle,
        open: 99,
        close: 99,
        high: 101,
        low: 98,
        volume: 100
    }));
    Object.assign(smcCandles[46], { high: 100, low: 99 });
    Object.assign(smcCandles[48], { open: 104, close: 105, high: 106, low: 104 });
    smcCandles.at(-1).close = 100.5;
    const smcResult = STRATEGY_MODULES[StrategyType.SMC].analyze(smcCandles, config());
    assert.equal(smcResult.score, 45, JSON.stringify(smcResult));
});
