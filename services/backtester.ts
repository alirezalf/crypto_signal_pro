
import { Candle, StrategyConfig, StrategyType, SignalType, BacktestResult, StrategyWeights } from '../types';
import { calculateTradeTargets } from './tradeMath';
import { evaluateStrategy } from './strategyAnalysis';
import { STRATEGY_MODULES } from './strategies';
import { hasReliableCandleHistory } from './marketDataQuality';

const backtestCache = new Map<string, BacktestResult>();
const maxCachedBacktests = 16;

export const getBacktestCandles = (candles: Candle[], config: StrategyConfig): Candle[] => {
    const requested = Number.isFinite(config.backtestCandles) && config.backtestCandles > 0
        ? Math.floor(config.backtestCandles)
        : candles.length;
    return candles.slice(Math.max(0, candles.length - requested));
};

const getBacktestCacheKey = (
    candles: Candle[],
    strategyType: StrategyType,
    config: StrategyConfig,
    weights?: StrategyWeights,
    evaluationStartIndex = 0
): string => {
    const lastClosedIndex = candles.length - 2;
    const history = JSON.stringify(candles.slice(0, lastClosedIndex + 1));
    return `${strategyType}|${JSON.stringify(config)}|${JSON.stringify(weights ?? null)}|${evaluationStartIndex}|${history}`;
};

// Helper to check strategy condition for a specific past candle
export const getSignalForCandle = (
    candles: Candle[], 
    index: number, 
    strategyType: StrategyType, 
    config: StrategyConfig,
    weights?: StrategyWeights
): { type: SignalType, score: number } => {
    const minimumCandles = STRATEGY_MODULES[strategyType]?.minimumCandles ?? 1;
    const lookback = Math.max(60, minimumCandles - 1);
    if (index < lookback) return { type: SignalType.NEUTRAL, score: 0 };

    const window = candles.slice(index - lookback, index + 1);
    const analysis = evaluateStrategy(window, config, strategyType, weights);

    let type = SignalType.NEUTRAL;
    if (analysis.score >= 80) type = SignalType.STRONG_BUY;
    else if (analysis.score >= 30) type = SignalType.BUY;
    else if (analysis.score <= -80) type = SignalType.STRONG_SELL;
    else if (analysis.score <= -30) type = SignalType.SELL;
    
    return { type, score: analysis.score };
};

// Real Backtest Engine with Exact TP/SL Simulation
export const runBacktest = (
    candles: Candle[],
    strategyType: StrategyType,
    config: StrategyConfig,
    weights?: StrategyWeights,
    evaluationStartIndex = 0
): BacktestResult => {
    const selectedCandles = getBacktestCandles(candles ?? [], config);
    if (
        selectedCandles.length < 150 ||
        !hasReliableCandleHistory(selectedCandles) ||
        !Number.isFinite(config.tradingFees) || config.tradingFees < 0 ||
        !Number.isFinite(config.slippage) || config.slippage < 0
    ) {
        return { totalTrades: 0, winRate: 0, profitFactor: 0, maxDrawdown: 0, netProfit: 0, trades: [] };
    }

    const startIndex = Number.isFinite(evaluationStartIndex)
        ? Math.max(60, Math.floor(evaluationStartIndex))
        : 60;
    const cacheKey = getBacktestCacheKey(
        selectedCandles,
        strategyType,
        config,
        weights,
        startIndex
    );
    const cachedResult = backtestCache.get(cacheKey);
    if (cachedResult) {
        backtestCache.delete(cacheKey);
        backtestCache.set(cacheKey, cachedResult);
        return cachedResult;
    }
    
    let wins = 0;
    let losses = 0;
    let balance = 1;
    let maxDrawdown = 0;
    let peakBalance = 1;
    const trades: { time: string, type: 'Buy'|'Sell', profit: number, entryPrice: number }[] = [];
    
    // Close positions that have not hit a target or stop within 48 bars.
    const maxHoldBars = 48; 
    
    // Simulation parameters
    const tradingFees = config.tradingFees;
    const slippage = config.slippage;

    const lastClosedIndex = selectedCandles.length - 2;

    let i = startIndex;
    while (i < lastClosedIndex) {
        const { type: signalType, score } = getSignalForCandle(selectedCandles, i, strategyType, config, weights);
        
        // Only trade on clear signals
        if (signalType === SignalType.NEUTRAL) {
            i++;
            continue;
        }

        const entryIndex = i + 1;
        const entryCandle = selectedCandles[entryIndex];
        const entryPrice = entryCandle.open;
        if (!Number.isFinite(entryPrice) || entryPrice <= 0) {
            i++;
            continue;
        }
        
        // IMPORTANT: Use the EXACT same target logic as the live signals
        // This ensures the backtest matches what the user sees in the "Signal Details" tab
        const targets = calculateTradeTargets(signalType, entryPrice, selectedCandles[i], score, config.riskRewardRatio);
        
        const isLong = signalType.includes('BUY');
        const sl = targets.stopLoss;
        const tp2 = targets.takeProfit2;

        let outcomePercent = 0; 
        let traderesolved = false;
        let exitPrice = entryPrice;
        let exitIndex = entryIndex;

        // Iterate forward to see what happened first: TP or SL?
        for (let j = 0; j < maxHoldBars && entryIndex + j <= lastClosedIndex; j++) {
            const futureIndex = entryIndex + j;
            const future = selectedCandles[futureIndex];

            if (isLong) {
                // Check STOP LOSS first (Conservative approach: if Low hits SL, we are out)
                if (future.low <= sl) {
                    exitPrice = sl;
                    outcomePercent = ((exitPrice - entryPrice) / entryPrice) * 100;
                    traderesolved = true;
                    exitIndex = futureIndex;
                    break;
                }
                // Check TAKE PROFITS
                // We assume we exit at TP2 for the backtest 'result' to balance greed/fear
                if (future.high >= tp2) {
                    exitPrice = tp2;
                    outcomePercent = ((exitPrice - entryPrice) / entryPrice) * 100;
                    traderesolved = true;
                    exitIndex = futureIndex;
                    break;
                }
            } else { // SHORT
                // Check STOP LOSS
                if (future.high >= sl) {
                    exitPrice = sl;
                    outcomePercent = ((entryPrice - exitPrice) / entryPrice) * 100;
                    traderesolved = true;
                    exitIndex = futureIndex;
                    break;
                }
                // Check TAKE PROFITS
                if (future.low <= tp2) {
                    exitPrice = tp2;
                    outcomePercent = ((entryPrice - exitPrice) / entryPrice) * 100;
                    traderesolved = true;
                    exitIndex = futureIndex;
                    break;
                }
            }
        }

        // If time ran out, close at market
        if (!traderesolved) {
            exitIndex = Math.min(entryIndex + maxHoldBars - 1, lastClosedIndex);
            const closeAt = selectedCandles[exitIndex].close;
            if (isLong) outcomePercent = ((closeAt - entryPrice) / entryPrice) * 100;
            else outcomePercent = ((entryPrice - closeAt) / entryPrice) * 100;
        }

        outcomePercent -= (tradingFees * 2 + slippage * 2);

        // Record Stats
        if (outcomePercent > 0) wins++; else losses++;
        
        balance *= Math.max(0, 1 + outcomePercent / 100);
        peakBalance = Math.max(peakBalance, balance);
        const drawdown = peakBalance > 0 ? ((peakBalance - balance) / peakBalance) * 100 : 0;
        maxDrawdown = Math.max(maxDrawdown, drawdown);

        trades.push({
            time: entryCandle.time,
            type: isLong ? 'Buy' : 'Sell',
            profit: outcomePercent,
            entryPrice
        });

        // Do not open a new position while this one is still active.
        i = Math.max(i + 1, exitIndex);
    }

    const totalTrades = wins + losses;
    const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
    
    // Profit Factor: Gross Profit / Gross Loss
    const grossProfit = trades.filter(t => t.profit > 0).reduce((a, b) => a + b.profit, 0);
    const grossLoss = Math.abs(trades.filter(t => t.profit < 0).reduce((a, b) => a + b.profit, 0));
    const profitFactor = grossLoss === 0
        ? (grossProfit > 0 ? Number.POSITIVE_INFINITY : 0)
        : grossProfit / grossLoss;

    const result = {
        totalTrades,
        winRate,
        profitFactor,
        maxDrawdown,
        netProfit: (balance - 1) * 100,
        trades
    };

    backtestCache.set(cacheKey, result);
    if (backtestCache.size > maxCachedBacktests) {
        const oldestKey = backtestCache.keys().next().value;
        if (oldestKey) backtestCache.delete(oldestKey);
    }

    return result;
};
