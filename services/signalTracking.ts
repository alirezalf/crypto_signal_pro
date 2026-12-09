import { SentSignal } from '../types';

export interface SignalTransition {
    status: SentSignal['status'];
    outcome: 'WIN' | 'LOSS' | null;
    triggerPrice: number;
}

export const getSignalTransition = (
    signal: SentSignal,
    currentPrice: number
): SignalTransition | null => {
    if (
        !Number.isFinite(currentPrice) ||
        currentPrice <= 0 ||
        ['CLOSED', 'SL_HIT', 'TP3_HIT'].includes(signal.status)
    ) return null;

    if (signal.type === 'LONG') {
        if (currentPrice <= signal.stopLoss) {
            return { status: 'SL_HIT', outcome: 'LOSS', triggerPrice: signal.stopLoss };
        }
        if (currentPrice >= signal.takeProfit3) {
            return { status: 'TP3_HIT', outcome: 'WIN', triggerPrice: signal.takeProfit3 };
        }
        if (currentPrice >= signal.takeProfit2 && signal.status !== 'TP2_HIT') {
            return { status: 'TP2_HIT', outcome: null, triggerPrice: signal.takeProfit2 };
        }
        if (currentPrice >= signal.takeProfit1 && signal.status === 'ACTIVE') {
            return { status: 'TP1_HIT', outcome: null, triggerPrice: signal.takeProfit1 };
        }
        return null;
    }

    if (currentPrice >= signal.stopLoss) {
        return { status: 'SL_HIT', outcome: 'LOSS', triggerPrice: signal.stopLoss };
    }
    if (currentPrice <= signal.takeProfit3) {
        return { status: 'TP3_HIT', outcome: 'WIN', triggerPrice: signal.takeProfit3 };
    }
    if (currentPrice <= signal.takeProfit2 && signal.status !== 'TP2_HIT') {
        return { status: 'TP2_HIT', outcome: null, triggerPrice: signal.takeProfit2 };
    }
    if (currentPrice <= signal.takeProfit1 && signal.status === 'ACTIVE') {
        return { status: 'TP1_HIT', outcome: null, triggerPrice: signal.takeProfit1 };
    }
    return null;
};
