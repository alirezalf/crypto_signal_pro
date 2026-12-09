
import { SignalType, Candle } from '../types';

export interface TradeSetup {
    type: SignalType;
    entryPrice: number;
    stopLoss: number;
    takeProfit1: number;
    takeProfit2: number;
    takeProfit3: number;
}

export const isValidTradeSetup = (setup: TradeSetup): boolean => {
    const values = [
        setup.entryPrice,
        setup.stopLoss,
        setup.takeProfit1,
        setup.takeProfit2,
        setup.takeProfit3
    ];
    if (!values.every(value => Number.isFinite(value) && value > 0)) return false;

    if (setup.type.includes('BUY')) {
        return setup.stopLoss < setup.entryPrice &&
            setup.takeProfit1 > setup.entryPrice &&
            setup.takeProfit2 > setup.takeProfit1 &&
            setup.takeProfit3 > setup.takeProfit2;
    }
    if (setup.type.includes('SELL')) {
        return setup.stopLoss > setup.entryPrice &&
            setup.takeProfit1 < setup.entryPrice &&
            setup.takeProfit2 < setup.takeProfit1 &&
            setup.takeProfit3 < setup.takeProfit2;
    }
    return false;
};

interface TradeTargets {
    stopLoss: number;
    takeProfit1: number;
    takeProfit2: number;
    takeProfit3: number;
}

export const calculateTradeTargets = (
    type: SignalType, 
    currentPrice: number, 
    lastCandle: Candle,
    technicalScore: number = 50,
    riskRewardRatio?: number
): TradeTargets => {
    const atrVal = lastCandle.atr || lastCandle.close * 0.015;
    
    // --- DYNAMIC RISK MANAGEMENT ---
    // Instead of fixed multipliers, we adjust based on confidence.
    // High Score (>80) = We are very sure. We can use a TIGHTER stop (invalidation is closer) 
    // and a LARGER target (momentum is strong).
    
    const absScore = Math.abs(technicalScore);
    
    let atrMultSL = 1.5; // Default Conservative
    let atrMultTP = 2.5; // Default Reward

    if (absScore >= 80) {
        // Snipe Mode: Precision Entry
        atrMultSL = 1.2; // Tighter stop
        atrMultTP = 4.0; // Trend riding
    } else if (absScore >= 60) {
        // Strong Mode
        atrMultSL = 1.5;
        atrMultTP = 3.0;
    } else {
        // Weak/Neutral Mode: Give market room to breathe
        atrMultSL = 2.0; // Wider stop to avoid noise
        atrMultTP = 2.0; // Modest target
    }

    let sl = 0, tp1 = 0, tp2 = 0, tp3 = 0;
    const stopDistance = atrVal * atrMultSL;
    const configuredReward = riskRewardRatio !== undefined &&
        Number.isFinite(riskRewardRatio) &&
        riskRewardRatio > 0
        ? stopDistance * riskRewardRatio
        : atrVal * atrMultTP;

    if (type.includes('BUY')) {
        sl = currentPrice - stopDistance;
        tp1 = currentPrice + (configuredReward * 0.5);
        tp2 = currentPrice + configuredReward;
        tp3 = currentPrice + (configuredReward * 2.0);
    } else if (type.includes('SELL')) {
        sl = currentPrice + stopDistance;
        tp1 = currentPrice - (configuredReward * 0.5);
        tp2 = currentPrice - configuredReward;
        tp3 = currentPrice - (configuredReward * 2.0);
    } else {
        return { stopLoss: 0, takeProfit1: 0, takeProfit2: 0, takeProfit3: 0 };
    }

    return { stopLoss: sl, takeProfit1: tp1, takeProfit2: tp2, takeProfit3: tp3 };
};
