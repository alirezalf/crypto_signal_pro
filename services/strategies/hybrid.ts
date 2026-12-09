import { Candle, StrategyConfig, StrategyWeights } from '../../types';
import { analyzeBollinger } from './bollinger';
import { analyzeMACD } from './macd';
import { analyzePriceAction } from './priceAction';
import { analyzeRSI } from './rsi';
import { analyzeSMC } from './smc';
import { analyzeSuperTrend } from './superTrend';
import { StrategySignal, StrategyTraceComponent } from './types';

const DEFAULT_WEIGHTS: StrategyWeights = {
    trend: 1,
    rsi: 1,
    macd: 1,
    priceAction: 1,
    smc: 1,
    volatility: 1
};

export const analyzeHybrid = (
    candles: Candle[],
    config: StrategyConfig,
    weights?: StrategyWeights
): StrategySignal => {
    if (!candles || candles.length < 50) return { score: 0, reasons: [] };

    const last = candles[candles.length - 1];
    if (!Number.isFinite(last.adx) || !Number.isFinite(last.atr)) {
        return { score: 0, reasons: ['Hybrid indicators are not ready'] };
    }

    const atrValues = candles.slice(-20).map(candle => candle.atr).filter(
        (value): value is number => Number.isFinite(value)
    );
    if (atrValues.length === 0) return { score: 0, reasons: ['Hybrid indicators are not ready'] };

    const activeWeights = weights ?? DEFAULT_WEIGHTS;
    const weight = (key: keyof StrategyWeights): number => {
        const value = activeWeights[key];
        return Number.isFinite(value) && value >= 0 ? value : DEFAULT_WEIGHTS[key];
    };
    const trend = analyzeSuperTrend(candles, config);
    const momentum = analyzeRSI(candles, config);
    const macd = analyzeMACD(candles, config);
    const action = analyzePriceAction(candles, config);
    const volatility = analyzeBollinger(candles, config);
    const smc = analyzeSMC(candles, config);
    const isStrongTrend = last.adx! >= 30;
    const isWeakTrend = last.adx! >= 20;
    let score = 0;
    const reasons: string[] = [];
    const components: StrategyTraceComponent[] = [];

    const addContribution = (
        signal: StrategySignal,
        key: keyof StrategyWeights,
        regimeWeight: number,
        included = true,
        explanation?: string
    ) => {
        const configuredWeight = weight(key);
        const contribution = included ? signal.score * configuredWeight * regimeWeight : 0;
        score += contribution;
        const module = key === 'rsi'
            ? 'momentum'
            : key === 'macd'
                ? 'macro'
                : key === 'priceAction'
                    ? 'action'
                    : key;
        components.push({
            module,
            score: signal.score,
            configuredWeight,
            regimeMultiplier: regimeWeight,
            contribution,
            included,
            explanation: explanation ?? signal.reasons[0]
        });
        if (included && contribution !== 0 && signal.reasons[0]) reasons.push(signal.reasons[0]);
    };

    if (isStrongTrend) {
        addContribution(trend, 'trend', 1.8);
        if (trend.score !== 0 && Math.sign(macd.score) === Math.sign(trend.score)) {
            addContribution(macd, 'macd', 0.8);
        } else {
            addContribution(macd, 'macd', 0.8, false, 'MACD only contributes when aligned with SuperTrend.');
        }

        const ignoresCounterTrendRSI = trend.score > 0 && last.rsi! > 70 && momentum.score < 0;
        const agreesOrDiverges = Math.sign(momentum.score) === Math.sign(trend.score) ||
            momentum.reasons.some(reason => reason.includes('Divergence'));
        if (!ignoresCounterTrendRSI && agreesOrDiverges) {
            addContribution(momentum, 'rsi', 0.6);
        } else if (ignoresCounterTrendRSI) {
            addContribution(momentum, 'rsi', 0.6, false, 'Counter-trend overbought RSI is ignored in a strong uptrend.');
            reasons.push('RSI overbought ignored in strong uptrend');
        } else {
            addContribution(momentum, 'rsi', 0.6, false, 'RSI is not aligned with the trend and has no divergence.');
        }

        if (smc.score !== 0 && Math.sign(smc.score) === Math.sign(trend.score)) {
            addContribution(smc, 'smc', 0.5);
        } else {
            addContribution(smc, 'smc', 0.5, false, 'SMC only contributes when aligned with SuperTrend.');
        }
    } else if (isWeakTrend) {
        addContribution(trend, 'trend', 1);
        addContribution(momentum, 'rsi', 0.8);
        addContribution(macd, 'macd', 0.7);
        addContribution(action, 'priceAction', 0.7);
        addContribution(smc, 'smc', 0.8);
        addContribution(volatility, 'volatility', 0.4);
    } else {
        addContribution(momentum, 'rsi', 1.2);
        addContribution(volatility, 'volatility', 1.3);
        addContribution(action, 'priceAction', 1);
        addContribution(trend, 'trend', 0.15);
        addContribution(smc, 'smc', 0.6);
        addContribution(macd, 'macd', 0.3);
    }

    const averageAtr = atrValues.reduce((sum, value) => sum + value, 0) / atrValues.length;
    const baseScore = score;
    const adjustments = [];
    if (averageAtr > 0 && last.atr! > averageAtr * 1.3 && Math.abs(score) > 50) {
        const scoreBefore = score;
        score *= 1.1;
        adjustments.push({
            label: 'High volatility confirms the active signal',
            scoreBefore,
            scoreAfter: score,
            factor: 1.1
        });
        reasons.push('High volatility confirms the active signal');
    }

    return {
        score: Math.max(-100, Math.min(100, Math.round(score))),
        reasons: Array.from(new Set(reasons)),
        trace: {
            regime: isStrongTrend ? 'strong-trend' : isWeakTrend ? 'weak-trend' : 'range',
            baseScore,
            finalScore: Math.max(-100, Math.min(100, Math.round(score))),
            components,
            adjustments
        }
    };
};
