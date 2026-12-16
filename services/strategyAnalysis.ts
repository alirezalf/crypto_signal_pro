import { Candle, StrategyConfig, StrategyType, StrategyWeights } from '../types';
import { analyzeBollinger } from './strategies/bollinger';
import { analyzeIchimoku } from './strategies/ichimoku';
import { STRATEGY_MODULES, StrategySignal } from './strategies';
import { analyzeMACD } from './strategies/macd';
import { analyzePriceAction } from './strategies/priceAction';
import { analyzeRSI } from './strategies/rsi';
import { analyzeSMC } from './strategies/smc';
import { analyzeSuperTrend } from './strategies/superTrend';
import { StrategyTrace } from './strategies/types';

export interface StrategyEvaluation extends StrategySignal {
    trace: StrategyTrace;
    scoreBreakdown: {
        trend: number;
        momentum: number;
        volatility: number;
        action: number;
        smc: number;
        macro: number;
    };
}

export const evaluateStrategy = (
    candles: Candle[],
    config: StrategyConfig,
    strategyType: StrategyType,
    weights?: StrategyWeights
): StrategyEvaluation => {
    const emptyResult: StrategyEvaluation = {
        score: 0,
        reasons: [],
        trace: {
            baseScore: 0,
            finalScore: 0,
            components: [],
            adjustments: []
        },
        scoreBreakdown: { trend: 0, momentum: 0, volatility: 0, action: 0, smc: 0, macro: 0 }
    };
    const strategyModule = STRATEGY_MODULES[strategyType];
    if (!strategyModule || !candles || candles.length < strategyModule.minimumCandles) {
        return emptyResult;
    }

    const trend = analyzeSuperTrend(candles, config);
    const momentum = analyzeRSI(candles, config);
    const volatility = analyzeBollinger(candles, config);
    const action = analyzePriceAction(candles, config);
    const smc = analyzeSMC(candles, config);
    const macro = analyzeMACD(candles, config);
    const ichimoku = analyzeIchimoku(candles, config);
    const scoreBreakdown = {
        trend: trend.score,
        momentum: momentum.score,
        volatility: volatility.score,
        action: action.score,
        smc: smc.score,
        macro: macro.score
    };

    const selected = strategyModule.analyze(candles, config, weights);
    let score = selected.score;
    const trace: StrategyTrace = selected.trace
        ? {
            ...selected.trace,
            components: selected.trace.components.map(component => ({ ...component })),
            adjustments: selected.trace.adjustments.map(adjustment => ({ ...adjustment }))
        }
        : {
            baseScore: selected.score,
            finalScore: selected.score,
            components: [{
                module: 'strategy',
                score: selected.score,
                configuredWeight: 1,
                regimeMultiplier: 1,
                contribution: selected.score,
                included: true,
                explanation: selected.reasons[0]
            }],
            adjustments: []
        };
    const reasons = [
        ...selected.reasons,
        ...[trend, momentum, volatility, action, smc, macro, ichimoku]
            .flatMap(module => module.reasons)
    ];
    const last = candles[candles.length - 1];
    const recentVolumes = candles.slice(-20).map(candle => candle.volume);
    const averageVolume = recentVolumes.reduce(
        (sum, volume) => sum + (Number.isFinite(volume) ? volume : 0),
        0
    ) / recentVolumes.length;

    const applyAdjustment = (label: string, factor: number) => {
        const scoreBefore = score;
        score *= factor;
        trace.adjustments.push({ label, scoreBefore, scoreAfter: score, factor });
    };

    if (Number.isFinite(last.volume) && averageVolume > 0 && last.volume < averageVolume * 0.5) {
        applyAdjustment('Low volume reduces signal strength', 0.8);
        reasons.push('Warning: Low Volume (Weak Move)');
    }

    if (trend.score > 0 && momentum.score < 0) {
        reasons.push('Warning: Trend is Bullish but RSI is Overbought');
    } else if (trend.score < 0 && momentum.score > 0) {
        reasons.push('Warning: Trend is Bearish but RSI is Oversold');
    }

    const bullishCandleConfirmation = [
        'Bullish Engulfing',
        'Hammer',
        'Inverted Hammer',
        'Piercing Line',
        'Morning Star',
        'Three White Soldiers'
    ].includes(last.candlePattern ?? '');
    const bearishCandleConfirmation = [
        'Bearish Engulfing',
        'Hanging Man',
        'Shooting Star',
        'Dark Cloud Cover',
        'Evening Star',
        'Three Black Crows'
    ].includes(last.candlePattern ?? '');
    if ((score > 50 && !bullishCandleConfirmation) ||
        (score < -50 && !bearishCandleConfirmation)) {
        reasons.push('Caution: No Strong Candle Pattern yet');
    }

    if (Number.isFinite(last.choppiness) && last.choppiness! > 61.8) {
        applyAdjustment('Choppy market reduces signal strength', 0.5);
        reasons.push(`Danger: Market is Choppy/Ranging (CI: ${last.choppiness!.toFixed(1)})`);
    }

    if (Number.isFinite(last.ema200) && score > 0 && last.close < last.ema200!) {
        applyAdjustment('Price below EMA 200 reduces bullish score', 0.9);
        reasons.push('Warning: Price below EMA 200 (Long Term Bearish)');
    } else if (Number.isFinite(last.ema200) && score < 0 && last.close > last.ema200!) {
        applyAdjustment('Price above EMA 200 reduces bearish score', 0.9);
        reasons.push('Warning: Price above EMA 200 (Long Term Bullish)');
    }

    const boundedScore = Math.max(-100, Math.min(100, score));
    if (boundedScore !== score) {
        trace.adjustments.push({
            label: 'Final score limited to the supported range',
            scoreBefore: score,
            scoreAfter: boundedScore
        });
    }
    trace.finalScore = boundedScore;

    return {
        score: boundedScore,
        reasons: Array.from(new Set(reasons)),
        scoreBreakdown,
        trace
    };
};
