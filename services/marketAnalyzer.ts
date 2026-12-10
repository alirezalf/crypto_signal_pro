
import { Candle, StrategyConfig, StrategyType, SignalResult, SignalType, StrategyWeights } from '../types';
import { runBacktest } from './backtester';
import { calculateTradeTargets } from './tradeMath';
import { evaluateStrategy } from './strategyAnalysis';
import { STRATEGY_MODULES } from './strategies';

export interface MarketAnalysisOptions {
  includeBacktest?: boolean;
  confidenceAdjustment?: number;
  learningSampleCount?: number;
}

export const getSignalTypeFromScore = (score: number): SignalType => {
  if (score >= 80) return SignalType.STRONG_BUY;
  if (score >= 30) return SignalType.BUY;
  if (score <= -80) return SignalType.STRONG_SELL;
  if (score <= -30) return SignalType.SELL;
  return SignalType.NEUTRAL;
};

export const analyzeMarket = (
    candles: Candle[], 
    config: StrategyConfig, 
    strategyType: StrategyType, 
    weights?: StrategyWeights,
    options: MarketAnalysisOptions = {}
): SignalResult => {
  const hasUnreliableCandles = candles?.some(candle => candle.dataQuality) ?? false;
  const strategyModule = STRATEGY_MODULES[strategyType];
  const minimumCandles = Math.max(50, strategyModule?.minimumCandles ?? 50);
  if (!candles || candles.length < minimumCandles || hasUnreliableCandles) {
      return {
          type: SignalType.NEUTRAL,
          entryPrice: 0,
          stopLoss: 0,
          takeProfit1: 0,
          takeProfit2: 0,
          takeProfit3: 0,
          reason: hasUnreliableCandles
              ? ['Trade analysis disabled: candle OHLC data is estimated or simulated.']
              : candles && candles.length < minimumCandles
                  ? [`${strategyModule?.name ?? 'Selected strategy'} requires at least ${minimumCandles} candles; ${candles.length} available.`]
              : [],
          timestamp: Date.now(),
          winRate: 0,
          mtf: { m15: 'Unavailable', h1: 'Unavailable', h4: 'Unavailable' },
          longRatio: 50,
          technicalScore: 50,
          strategyScore: 0,
          marketPhase: 'Accumulation',
          backtest: { totalTrades: 0, winRate: 0, profitFactor: 0, maxDrawdown: 0, netProfit: 0, trades: [] }
      };
  }

  const last = candles[candles.length - 1];
  const ema50 = last.ema50;
  const ema200 = last.ema200;
  const analysis = evaluateStrategy(candles, config, strategyType, weights);
  const sampleCount = Math.max(0, Math.floor(options.learningSampleCount ?? 0));
  const requestedAdjustment = options.confidenceAdjustment ?? 1;
  const confidenceAdjustment = sampleCount >= 5 && Number.isFinite(requestedAdjustment)
      ? Math.max(0.85, Math.min(1.15, requestedAdjustment))
      : 1;
  const score = analysis.score * confidenceAdjustment;
  const reasons = [...analysis.reasons];
  if (confidenceAdjustment !== 1) {
      reasons.push(
          `Local outcome calibration ${confidenceAdjustment.toFixed(2)}x from ${sampleCount} closed signals.`
      );
  }
  const backtest = options.includeBacktest === false
      ? { totalTrades: 0, winRate: 0, profitFactor: 0, maxDrawdown: 0, netProfit: 0, trades: [] }
      : runBacktest(candles, strategyType, config, weights);

  // 6. Final Signal Generation
  const type = getSignalTypeFromScore(score);

  // 7. Calculate Targets
  const targets = calculateTradeTargets(type, last.close, last, score, config.riskRewardRatio);
  
  return {
      type,
      entryPrice: last.close,
      ...targets,
      reason: reasons.length > 0 ? Array.from(new Set(reasons)) : ['Market is Neutral'],
      timestamp: Date.now(),
      winRate: backtest.winRate,
      mtf: { m15: 'Unavailable', h1: 'Unavailable', h4: 'Unavailable' },
      longRatio: 50 + (score * 0.4), 
      technicalScore: Math.round(Math.abs(score)),
      strategyScore: score,
      scoreBreakdown: analysis.scoreBreakdown,
      marketPhase: ema50 !== undefined && ema200 !== undefined
          ? last.close > ema50 && ema50 > ema200
              ? 'Markup'
              : last.close < ema50 && ema50 < ema200
                  ? 'Markdown'
                  : (last.rsi || 50) > 60 ? 'Distribution' : 'Accumulation'
          : (last.rsi || 50) > 60 ? 'Distribution' : 'Accumulation',
      detectedPattern: last.candlePattern || undefined,
      superTrendStatus: last.superTrendDirection,
      backtest
  };
};
