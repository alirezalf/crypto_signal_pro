import { Candle, StrategyConfig, StrategyType, StrategyWeights } from '../../types';

export type StrategyTraceModule =
    | 'trend'
    | 'momentum'
    | 'macro'
    | 'action'
    | 'smc'
    | 'volatility'
    | 'strategy';

export type StrategyRegime = 'strong-trend' | 'weak-trend' | 'range';

export interface StrategyTraceComponent {
    module: StrategyTraceModule;
    score: number;
    configuredWeight: number;
    regimeMultiplier: number;
    contribution: number;
    included: boolean;
    explanation?: string;
}

export interface StrategyTraceAdjustment {
    label: string;
    scoreBefore: number;
    scoreAfter: number;
    factor?: number;
}

export interface StrategyTrace {
    regime?: StrategyRegime;
    baseScore: number;
    finalScore: number;
    components: StrategyTraceComponent[];
    adjustments: StrategyTraceAdjustment[];
}

export interface StrategySignal {
    score: number;
    reasons: string[];
    trace?: StrategyTrace;
}

export interface StrategyModule {
    type: StrategyType;
    name: string;
    minimumCandles: number;
    analyze: (
        candles: Candle[],
        config: StrategyConfig,
        weights?: StrategyWeights
    ) => StrategySignal;
}
