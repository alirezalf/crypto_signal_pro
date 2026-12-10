import { Candle } from './models';
import { SignalType, StrategyType, TimeFrame } from './enums';

export interface ForecastObservation {
    timestamp: number;
    actualClose: number;
    closeErrorPercent: number;
}

export interface ForecastPoint {
    time: string;
    timestamp: number;
    close: number;
    uncertaintyUpper: number;
    uncertaintyLower: number;
}

export interface ForecastSignalSnapshot {
    type: SignalType;
    technicalScore: number;
    strategyScore?: number;
}

export interface StoredForecast {
    id: string;
    coinId: string;
    symbol: string;
    strategy: StrategyType;
    timeFrame: TimeFrame;
    modelVersion: number;
    createdAt: number;
    sourceTimestamp: number;
    signalSnapshot: ForecastSignalSnapshot | null;
    baseCandles: Candle[];
    forecastPoints: ForecastPoint[];
    observations: ForecastObservation[];
}

export type StoredForecastRecord = Omit<StoredForecast, 'forecastPoints' | 'signalSnapshot' | 'modelVersion'> & {
    forecastPoints?: ForecastPoint[];
    signalSnapshot?: ForecastSignalSnapshot | null;
    modelVersion?: number;
    forecastCandles?: Array<{
        time: string;
        timestamp: number;
        close: number;
        confidenceUpper?: number;
        confidenceLower?: number;
        uncertaintyUpper?: number;
        uncertaintyLower?: number;
    }>;
};

export interface LearningOutcomeRecord {
    signalId: string;
    coinId: string;
    symbol: string;
    strategy: string;
    timeFrame: TimeFrame | null;
    direction: 'LONG' | 'SHORT';
    outcome: 'WIN' | 'LOSS';
    result: 'TP3_HIT' | 'SL_HIT';
    realizedR: number;
    closedAt: number;
}

export interface ReviewedSignalRecord {
    id: string;
    coinId: string;
    symbol: string;
    strategy: string;
    timeFrame: TimeFrame;
    direction: 'LONG' | 'SHORT';
    entryPrice: number;
    stopLoss: number;
    takeProfit3: number;
    score: number;
    candleTimestamp: number;
    reviewedAt: number;
    outcome: 'PENDING' | 'WIN' | 'LOSS';
    exitPrice?: number;
    realizedR?: number;
    closedAt?: number;
}

export interface ExperimentalScenario {
    id: string;
    coinId: string;
    symbol: string;
    strategy: string;
    timeFrame: TimeFrame | null;
    sampleCount: number;
    wins: number;
    losses: number;
    winRate: number;
    averageR: number;
    confidenceAdjustment: number;
    updatedAt: number;
}

export interface InternalLearningState {
    enabled: boolean;
    calibrationVersion?: number;
    history: LearningOutcomeRecord[];
    reviewedSignals: ReviewedSignalRecord[];
    experimentalScenarios: ExperimentalScenario[];
}

export const EMPTY_LEARNING_STATE: InternalLearningState = {
    enabled: true,
    calibrationVersion: 1,
    history: [],
    reviewedSignals: [],
    experimentalScenarios: []
};
