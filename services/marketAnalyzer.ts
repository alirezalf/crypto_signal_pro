
import { Candle, StrategyConfig, StrategyType, SignalResult, SignalType, StrategyWeights, TimeFrame } from '../types';
import { runBacktest } from './backtester';
import { calculateTradeTargets } from './tradeMath';
import { evaluateStrategy } from './strategyAnalysis';
import { STRATEGY_MODULES } from './strategies';
import { hasReliableCandleHistory } from './marketDataQuality';

export interface MarketAnalysisOptions {
  includeBacktest?: boolean;
  confidenceAdjustment?: number;
  learningSampleCount?: number;
  timeFrame?: TimeFrame;
  multiTimeframeCandles?: Partial<Record<TimeFrame, Candle[]>>;
}

const MULTI_TIMEFRAMES = [TimeFrame.M15, TimeFrame.H1, TimeFrame.H4, TimeFrame.D1] as const;
const TIMEFRAME_WEIGHTS: Record<TimeFrame, number> = {
  [TimeFrame.M1]: 0,
  [TimeFrame.M15]: 1,
  [TimeFrame.H1]: 2,
  [TimeFrame.H4]: 3,
  [TimeFrame.D1]: 4,
  [TimeFrame.W1]: 0,
  [TimeFrame.MN1]: 0
};

const getMultiTimeframeContext = (
  config: StrategyConfig,
  strategyType: StrategyType,
  options: MarketAnalysisOptions
): { mtf: SignalResult['mtf']; scores: Partial<Record<TimeFrame, number>> } => {
  const scores: Partial<Record<TimeFrame, number>> = {};
  const minimumCandles = STRATEGY_MODULES[strategyType]?.minimumCandles ?? 50;
  for (const timeFrame of MULTI_TIMEFRAMES) {
    const candles = options.multiTimeframeCandles?.[timeFrame];
    if (
      !candles ||
      candles.length < minimumCandles ||
      !hasReliableCandleHistory(candles)
    ) continue;
    const score = evaluateStrategy(candles, config, strategyType).score;
    if (Number.isFinite(score)) scores[timeFrame] = score;
  }

  const getBias = (timeFrame: TimeFrame): 'Bullish' | 'Bearish' | 'Neutral' | 'Unavailable' => {
    const score = scores[timeFrame];
    if (score === undefined) return 'Unavailable';
    if (score >= 20) return 'Bullish';
    if (score <= -20) return 'Bearish';
    return 'Neutral';
  };
  return {
    mtf: {
      m15: getBias(TimeFrame.M15),
      h1: getBias(TimeFrame.H1),
      h4: getBias(TimeFrame.H4)
    },
    scores
  };
};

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
  const multiTimeframe = getMultiTimeframeContext(config, strategyType, options);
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
          mtf: multiTimeframe.mtf,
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
  const calibratedScore = analysis.score * confidenceAdjustment;
  const selectedTimeframeWeight = TIMEFRAME_WEIGHTS[options.timeFrame ?? TimeFrame.M1];
  const higherTimeframeScores = MULTI_TIMEFRAMES
      .filter(timeFrame => TIMEFRAME_WEIGHTS[timeFrame] > selectedTimeframeWeight)
      .flatMap(timeFrame => {
          const value = multiTimeframe.scores[timeFrame];
          const weight = TIMEFRAME_WEIGHTS[timeFrame];
          return value === undefined || weight === 0 ? [] : [{ value, weight }];
      });
  const higherTimeframeWeight = higherTimeframeScores.reduce((sum, item) => sum + item.weight, 0);
  const higherTimeframeConsensus = higherTimeframeWeight > 0
      ? higherTimeframeScores.reduce((sum, item) => sum + item.value * item.weight, 0) /
          higherTimeframeWeight
      : null;
  const score = higherTimeframeConsensus === null
      ? calibratedScore
      : calibratedScore * 0.8 + higherTimeframeConsensus * 0.2;
  const reasons = [...analysis.reasons];
  if (confidenceAdjustment !== 1) {
      reasons.push(
          `Local outcome calibration ${confidenceAdjustment.toFixed(2)}x from ${sampleCount} closed signals.`
      );
  }
  if (higherTimeframeConsensus !== null && Math.abs(higherTimeframeConsensus) >= 20) {
      const currentDirection = Math.sign(calibratedScore);
      const timeframeDirection = Math.sign(higherTimeframeConsensus);
      if (currentDirection !== 0 && currentDirection === timeframeDirection) {
          reasons.push('Higher-timeframe signals confirm the current direction.');
      } else if (currentDirection !== 0 && currentDirection !== timeframeDirection) {
          reasons.push('Higher-timeframe disagreement reduces directional confidence.');
      }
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
      mtf: multiTimeframe.mtf,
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
