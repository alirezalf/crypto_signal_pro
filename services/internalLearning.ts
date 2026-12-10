import {
    ExperimentalScenario,
    EMPTY_LEARNING_STATE,
    InternalLearningState,
    LearningOutcomeRecord,
    ReviewedSignalRecord
} from '../types/predictions';
import { Candle } from '../types';
import { TimeFrame } from '../types/enums';

const MIN_CALIBRATION_SAMPLES = 5;
const MAX_CALIBRATION_SAMPLES = 50;
const PRIOR_WIN_RATE = 0.5;
const PRIOR_SAMPLE_COUNT = 10;

export interface StrategyConfidenceAdjustment {
    adjustment: number;
    sampleCount: number;
    wins: number;
    losses: number;
}

const getConfidenceAdjustment = (wins: number, sampleCount: number): number => {
    if (sampleCount < MIN_CALIBRATION_SAMPLES) return 1;
    const smoothedWinRate = (
        wins + PRIOR_WIN_RATE * PRIOR_SAMPLE_COUNT
    ) / (sampleCount + PRIOR_SAMPLE_COUNT);
    return Math.max(0.85, Math.min(1.15, 1 + (smoothedWinRate - PRIOR_WIN_RATE) * 0.6));
};

export const getStrategyConfidenceAdjustment = (
    history: LearningOutcomeRecord[],
    strategy: string,
    timeFrame: TimeFrame,
    enabled: boolean
): StrategyConfidenceAdjustment => {
    const records = enabled
        ? history
            .filter(record =>
                record.strategy === strategy &&
                record.timeFrame === timeFrame &&
                (record.result === 'TP3_HIT' || record.result === 'SL_HIT')
            )
            .sort((left, right) => left.closedAt - right.closedAt)
            .slice(-MAX_CALIBRATION_SAMPLES)
        : [];
    const wins = records.filter(record => record.outcome === 'WIN').length;
    return {
        adjustment: getConfidenceAdjustment(wins, records.length),
        sampleCount: records.length,
        wins,
        losses: records.length - wins
    };
};

export const migrateLearningState = (
    state: InternalLearningState | null
): InternalLearningState => {
    if (!state) return EMPTY_LEARNING_STATE;
    const migrated: InternalLearningState = {
        ...EMPTY_LEARNING_STATE,
        ...state,
        enabled: state.calibrationVersion === 1 && typeof state.enabled === 'boolean'
            ? state.enabled
            : true,
        calibrationVersion: 1,
        history: Array.isArray(state.history) ? state.history : [],
        reviewedSignals: Array.isArray(state.reviewedSignals) ? state.reviewedSignals : [],
        experimentalScenarios: Array.isArray(state.experimentalScenarios)
            ? state.experimentalScenarios
            : []
    };
    return migrated.enabled
        ? {
            ...migrated,
            experimentalScenarios: buildExperimentalScenarios(
                migrated.history,
                migrated.reviewedSignals
            )
        }
        : migrated;
};

export const buildExperimentalScenarios = (
    history: LearningOutcomeRecord[],
    reviewedSignals: ReviewedSignalRecord[] = []
): ExperimentalScenario[] => {
    const resolvedReviews: LearningOutcomeRecord[] = reviewedSignals
        .filter(record => record.outcome !== 'PENDING' && record.realizedR !== undefined)
        .map(record => ({
            signalId: `review:${record.id}`,
            coinId: record.coinId,
            symbol: record.symbol,
            strategy: record.strategy,
            timeFrame: record.timeFrame,
            direction: record.direction,
            outcome: record.outcome as 'WIN' | 'LOSS',
            result: record.outcome === 'WIN' ? 'TP3_HIT' : 'SL_HIT',
            realizedR: record.realizedR!,
            closedAt: record.closedAt ?? record.reviewedAt
        }));
    const outcomes = [...history, ...resolvedReviews];
    const groups = new Map<string, LearningOutcomeRecord[]>();
    for (const record of outcomes) {
        const key = `${record.coinId}::${record.strategy}::${record.timeFrame ?? 'unknown'}`;
        const records = groups.get(key) ?? [];
        records.push(record);
        groups.set(key, records);
    }

    return [...groups.entries()].map(([id, records]) => {
        const wins = records.filter(record => record.outcome === 'WIN').length;
        const losses = records.length - wins;
        const winRate = wins / records.length * 100;
        const averageR = records.reduce((sum, record) => sum + record.realizedR, 0) / records.length;
        return {
            id,
            coinId: records[0].coinId,
            symbol: records[0].symbol,
            strategy: records[0].strategy,
            timeFrame: records[0].timeFrame,
            sampleCount: records.length,
            wins,
            losses,
            winRate,
            averageR,
            confidenceAdjustment: getConfidenceAdjustment(wins, records.length),
            updatedAt: Math.max(...records.map(record => record.closedAt))
        };
    }).sort((left, right) => right.updatedAt - left.updatedAt);
};

export const withLearningEnabled = (
    current: InternalLearningState,
    enabled: boolean
): InternalLearningState => ({
    ...current,
    enabled,
    experimentalScenarios: enabled
        ? buildExperimentalScenarios(current.history, current.reviewedSignals)
        : current.experimentalScenarios
});

export const resolveReviewedSignals = (
    records: ReviewedSignalRecord[],
    closedCandles: Candle[]
): ReviewedSignalRecord[] => {
    if (closedCandles.length === 0) return records;
    let changed = false;
    const next = records.map(record => {
        if (record.outcome !== 'PENDING') return record;
        const laterCandles = closedCandles.filter(candle =>
            candle.timestamp > record.candleTimestamp &&
            [candle.high, candle.low].every(value => Number.isFinite(value) && value > 0) &&
            !candle.dataQuality
        );
        for (const candle of laterCandles) {
            const stopHit = record.direction === 'LONG'
                ? candle.low <= record.stopLoss
                : candle.high >= record.stopLoss;
            const targetHit = record.direction === 'LONG'
                ? candle.high >= record.takeProfit3
                : candle.low <= record.takeProfit3;
            if (!stopHit && !targetHit) continue;

            const outcome: 'LOSS' | 'WIN' = stopHit ? 'LOSS' : 'WIN';
            const exitPrice = stopHit ? record.stopLoss : record.takeProfit3;
            const risk = Math.abs(record.entryPrice - record.stopLoss);
            const signedMove = record.direction === 'LONG'
                ? exitPrice - record.entryPrice
                : record.entryPrice - exitPrice;
            changed = true;
            return {
                ...record,
                outcome,
                exitPrice,
                realizedR: risk > 0 ? signedMove / risk : 0,
                closedAt: candle.timestamp
            };
        }
        return record;
    });
    return changed ? next : records;
};
