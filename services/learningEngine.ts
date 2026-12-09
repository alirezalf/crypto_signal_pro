
import { StrategyWeights, SentSignal } from '../types';

// AI Reinforcement Learning Engine
// Adjusts strategy weights based on trade outcomes (Win/Loss)

export const adjustWeights = (
    currentWeights: StrategyWeights, 
    signal: SentSignal, 
    outcome: 'WIN' | 'LOSS'
): StrategyWeights => {
    const newWeights = { ...currentWeights };
    
    // Reward/Penalty factor
    // Losses are penalized more heavily than wins are rewarded (Risk Aversion)
    const adjustment = outcome === 'WIN' ? 0.05 : -0.10; 
    
    // 1. Identify Contributing Factors based on Strategy Name
    const strategyName = signal.strategy.toUpperCase();

    // 2. Apply Adjustments
    if (strategyName.includes('RSI')) {
        newWeights.rsi = clamp(newWeights.rsi + adjustment);
    }
    if (strategyName.includes('MACD')) {
        newWeights.macd = clamp(newWeights.macd + adjustment);
    }
    if (strategyName.includes('TREND') || strategyName.includes('SUPERTREND')) {
        newWeights.trend = clamp(newWeights.trend + adjustment);
    }
    if (strategyName.includes('SMC')) {
        newWeights.smc = clamp(newWeights.smc + adjustment);
    }
    if (strategyName.includes('PRICE') || strategyName.includes('ACTION')) {
        newWeights.priceAction = clamp(newWeights.priceAction + adjustment);
    }

    // Hybrid Strategy affects multiple weights slightly
    if (strategyName === 'HYBRID') {
        const hybridAdj = adjustment / 2;
        newWeights.trend = clamp(newWeights.trend + hybridAdj);
        newWeights.priceAction = clamp(newWeights.priceAction + hybridAdj);
        newWeights.volatility = clamp(newWeights.volatility + hybridAdj);
    }

    console.log(`🧠 AI Engine: Weights updated for ${strategyName} (${outcome})`);
    return newWeights;
};

// Helper to keep weights within reasonable bounds (0.1 to 3.0)
const clamp = (val: number) => Math.max(0.1, Math.min(3.0, val));
