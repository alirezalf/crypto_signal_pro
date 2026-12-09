import { StrategyType } from '../../types';
import { analyzeBollinger } from './bollinger';
import { analyzeHybrid } from './hybrid';
import { analyzeIchimoku } from './ichimoku';
import { analyzeMACD } from './macd';
import { analyzePriceAction } from './priceAction';
import { analyzeRSI } from './rsi';
import { analyzeSMC } from './smc';
import { analyzeSuperTrend } from './superTrend';
import { StrategyModule } from './types';

export { analyzeBollinger, analyzeHybrid, analyzeIchimoku, analyzeMACD };
export { analyzePriceAction, analyzeRSI, analyzeSMC, analyzeSuperTrend };
export type {
    StrategyModule,
    StrategyRegime,
    StrategySignal,
    StrategyTrace,
    StrategyTraceAdjustment,
    StrategyTraceComponent,
    StrategyTraceModule
} from './types';

export const STRATEGY_MODULES: Readonly<Record<StrategyType, StrategyModule>> = {
    [StrategyType.RSI]: {
        type: StrategyType.RSI,
        name: 'Relative Strength Index',
        minimumCandles: 50,
        analyze: analyzeRSI
    },
    [StrategyType.MACD]: {
        type: StrategyType.MACD,
        name: 'Moving Average Convergence Divergence',
        minimumCandles: 50,
        analyze: analyzeMACD
    },
    [StrategyType.BOLLINGER]: {
        type: StrategyType.BOLLINGER,
        name: 'Bollinger Bands',
        minimumCandles: 50,
        analyze: analyzeBollinger
    },
    [StrategyType.ICHIMOKU]: {
        type: StrategyType.ICHIMOKU,
        name: 'Ichimoku Cloud',
        minimumCandles: 78,
        analyze: analyzeIchimoku
    },
    [StrategyType.HYBRID]: {
        type: StrategyType.HYBRID,
        name: 'Regime-Adaptive Hybrid',
        minimumCandles: 50,
        analyze: analyzeHybrid
    },
    [StrategyType.SUPERTREND]: {
        type: StrategyType.SUPERTREND,
        name: 'SuperTrend',
        minimumCandles: 50,
        analyze: analyzeSuperTrend
    },
    [StrategyType.PRICE_ACTION]: {
        type: StrategyType.PRICE_ACTION,
        name: 'Price Action',
        minimumCandles: 50,
        analyze: analyzePriceAction
    },
    [StrategyType.SMC]: {
        type: StrategyType.SMC,
        name: 'Smart Money Concepts',
        minimumCandles: 50,
        analyze: analyzeSMC
    }
};
