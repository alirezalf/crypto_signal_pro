
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { SentSignal, Coin, StrategyWeights, TelegramConfig, TimeFrame, InternalLearningState, LearningOutcomeRecord, EMPTY_LEARNING_STATE, ReviewedSignalRecord, Candle } from '../types';
import { fetchWithRetry } from '../services/api';
import { saveSignals, loadSignals, saveWeights, loadWeights, loadLearningState, saveLearningState } from '../services/serverStorage';
import { getSignalTransition } from '../services/signalTracking';
import {
    buildExperimentalScenarios,
    migrateLearningState,
    resolveReviewedSignals,
    withLearningEnabled
} from '../services/internalLearning';

export const useSignalTracking = (
    marketCoins: Coin[], 
    telegramConfig: TelegramConfig, 
    isAuthenticated: boolean,
    livePrices: { current: Record<string, { price: number; updatedAt: number }> },
    currentTimeFrame: TimeFrame
) => {
    // State
    const [sentSignals, setSentSignals] = useState<SentSignal[]>([]);
    const [strategyWeights, setStrategyWeights] = useState<StrategyWeights>({ trend: 1, rsi: 1, macd: 1, priceAction: 1, smc: 1, volatility: 1 });
    const [learningState, setLearningState] = useState<InternalLearningState>(EMPTY_LEARNING_STATE);
    const [persistenceError, setPersistenceError] = useState<string | null>(null);
    const [trackingReady, setTrackingReady] = useState(false);
    const isDataLoaded = useRef(false);
    const sentSignalsRef = useRef(sentSignals);
    const processedTransitionsRef = useRef(new Set<string>());

    useEffect(() => {
        sentSignalsRef.current = sentSignals;
    }, [sentSignals]);

    useEffect(() => {
        let active = true;
        isDataLoaded.current = false;
        setTrackingReady(false);
        setPersistenceError(null);
        processedTransitionsRef.current.clear();
        if (!isAuthenticated) {
            setSentSignals([]);
            setStrategyWeights({ trend: 1, rsi: 1, macd: 1, priceAction: 1, smc: 1, volatility: 1 });
            setLearningState(EMPTY_LEARNING_STATE);
            return () => { active = false; };
        }

        const initializeData = async () => {
            try {
                const [loadedSignals, loadedWeights, loadedLearning] = await Promise.all([
                    loadSignals(),
                    loadWeights(),
                    loadLearningState()
                ]);
                let signals = loadedSignals;
                let weights = loadedWeights;
                let learning = migrateLearningState(loadedLearning);

                if (signals.length === 0) {
                    const legacySignals = localStorage.getItem('sentSignals');
                    if (legacySignals) {
                        signals = JSON.parse(legacySignals) as SentSignal[];
                        if (!Array.isArray(signals)) throw new Error('Legacy signals have an invalid format');
                        if (signals.length) await saveSignals(signals);
                        localStorage.removeItem('sentSignals');
                    }
                }
                if (!weights) {
                    const legacyWeights = localStorage.getItem('strategyWeights');
                    if (legacyWeights) {
                        weights = JSON.parse(legacyWeights) as StrategyWeights;
                        if (!weights || typeof weights !== 'object' || Array.isArray(weights)) {
                            throw new Error('Legacy strategy weights have an invalid format');
                        }
                        await saveWeights(weights);
                        localStorage.removeItem('strategyWeights');
                    }
                }
                if (!active) return;
                processedTransitionsRef.current.clear();
                setSentSignals(signals);
                if (weights) setStrategyWeights(weights);
                setLearningState(learning);
                setPersistenceError(null);
                isDataLoaded.current = true;
                setTrackingReady(true);
            } catch (error) {
                if (active) {
                    const message = error instanceof Error ? error.message : 'Could not load local signal data';
                    setPersistenceError(message);
                    console.error('Local signal data load failed:', error);
                }
            }
        };

        void initializeData();
        return () => { active = false; };
    }, [isAuthenticated]);

    useEffect(() => {
        if (isAuthenticated && isDataLoaded.current) {
            void saveSignals(sentSignals).then(() => setPersistenceError(null)).catch((error: unknown) => {
                const message = error instanceof Error ? error.message : 'Could not save signals';
                setPersistenceError(message);
                console.error('Signal persistence failed:', error);
            });
        }
    }, [sentSignals, isAuthenticated]);

    useEffect(() => {
        if (isAuthenticated && isDataLoaded.current) {
            void saveWeights(strategyWeights).then(() => setPersistenceError(null)).catch((error: unknown) => {
                const message = error instanceof Error ? error.message : 'Could not save strategy weights';
                setPersistenceError(message);
                console.error('Strategy weight persistence failed:', error);
            });
        }
    }, [strategyWeights, isAuthenticated]);

    useEffect(() => {
        if (isAuthenticated && isDataLoaded.current) {
            void saveLearningState(learningState).then(() => setPersistenceError(null)).catch((error: unknown) => {
                const message = error instanceof Error ? error.message : 'Could not save local learning history';
                setPersistenceError(message);
                console.error('Internal learning persistence failed:', error);
            });
        }
    }, [learningState, isAuthenticated]);

    // --- TELEGRAM NOTIFICATION HELPER ---
    const sendTelegramUpdate = useCallback(async (signal: SentSignal, status: string, price: number) => {
        if (
            telegramConfig.priceAlertsEnabled !== true ||
            !telegramConfig.botToken ||
            !telegramConfig.chatId
        ) return;

        const priceMove = (signal.type === 'LONG'
            ? (price - signal.entryPrice) / signal.entryPrice
            : (signal.entryPrice - price) / signal.entryPrice) * 100;
        const emoji = status === 'SL_HIT' ? '❌' : '✅';

        const message = `
${emoji} **SIGNAL UPDATE** ${emoji}

🆔 **${signal.symbol}** (${signal.type})
📊 **Status:** ${status.replace('_', ' ')}
💰 **Price Reached:** $${price}
📉 **Price move:** ${priceMove >= 0 ? '+' : ''}${priceMove.toFixed(2)}% (before fees and leverage)

🤖 *Auto-Tracked by CryptoSignal Pro*
`;
        const url = `https://api.telegram.org/bot${telegramConfig.botToken}/sendMessage?chat_id=${telegramConfig.chatId}&text=${encodeURIComponent(message)}&parse_mode=Markdown`;
        
        try {
            const response = await fetchWithRetry(url, 0);
            if (response?.ok !== true) throw new Error('Telegram rejected the signal update');
        } catch (e) { console.error("Telegram send failed", e); }

    }, [telegramConfig]);

    const getCurrentPrice = useCallback((coinId: string): number | null => {
        const streamPrice = livePrices.current[coinId];
        if (streamPrice && Date.now() - streamPrice.updatedAt <= 30_000 && streamPrice.price > 0) {
            return streamPrice.price;
        }

        const coin = marketCoins.find(item => item.id === coinId);
        if (
            coin?.priceSource === 'live' &&
            coin.priceUpdatedAt &&
            Date.now() - coin.priceUpdatedAt <= 120_000 &&
            coin.currentPrice > 0
        ) {
            return coin.currentPrice;
        }
        return null;
    }, [livePrices, marketCoins]);

    // --- LEARNING ENGINE TRIGGER ---
    const recordLearningOutcome = useCallback((
        signal: SentSignal,
        status: 'TP3_HIT' | 'SL_HIT',
        outcome: 'WIN' | 'LOSS',
        exitPrice: number
    ) => {
        const risk = Math.abs(signal.entryPrice - signal.stopLoss);
        const signedMove = signal.type === 'LONG'
            ? exitPrice - signal.entryPrice
            : signal.entryPrice - exitPrice;
        const record: LearningOutcomeRecord = {
            signalId: signal.id,
            coinId: signal.coinId,
            symbol: signal.symbol,
            strategy: signal.strategy,
            timeFrame: signal.timeFrame ?? currentTimeFrame,
            direction: signal.type,
            outcome,
            result: status,
            realizedR: risk > 0 ? signedMove / risk : 0,
            closedAt: Date.now()
        };
        setLearningState(previous => {
            if (previous.history.some(item => item.signalId === record.signalId)) return previous;
            const history = [record, ...previous.history];
            return {
                ...previous,
                history,
                experimentalScenarios: previous.enabled
                    ? buildExperimentalScenarios(history, previous.reviewedSignals)
                    : previous.experimentalScenarios
            };
        });
    }, [currentTimeFrame]);

    const recordReviewedSignal = useCallback((record: ReviewedSignalRecord) => {
        setLearningState(previous => {
            if (previous.reviewedSignals.some(item => item.id === record.id)) return previous;
            return { ...previous, reviewedSignals: [record, ...previous.reviewedSignals] };
        });
    }, []);

    const reconcileReviewedSignals = useCallback((closedCandles: Candle[]) => {
        setLearningState(previous => {
            const reviewedSignals = resolveReviewedSignals(previous.reviewedSignals, closedCandles);
            if (reviewedSignals === previous.reviewedSignals) return previous;
            return {
                ...previous,
                reviewedSignals,
                experimentalScenarios: previous.enabled
                    ? buildExperimentalScenarios(previous.history, reviewedSignals)
                    : previous.experimentalScenarios
            };
        });
    }, []);

    const setLearningEnabled = useCallback((enabled: boolean) => {
        setLearningState(previous => withLearningEnabled(previous, enabled));
    }, []);

    const liveStats = useMemo(() => {
        const closedSignals = sentSignals.filter(s => s.status === 'TP3_HIT' || s.status === 'SL_HIT');
        const wins = closedSignals.filter(s => s.status === 'TP3_HIT').length;
        const losses = closedSignals.filter(s => s.status === 'SL_HIT').length;
        const total = wins + losses;
        const winRate = total > 0 ? (wins / total) * 100 : 0;
        const activeCount = sentSignals.filter(s =>
            ['ACTIVE', 'TP1_HIT', 'TP2_HIT'].includes(s.status)
        ).length;
        
        return {
            totalClosed: total,
            wins,
            losses,
            winRate,
            activeCount
        };
    }, [sentSignals]);

    // --- MAIN TRACKING LOOP ---
    useEffect(() => {
        const trackSignals = () => {
            const previousSignals = sentSignalsRef.current;
            const notifications: {
                signal: SentSignal;
                status: string;
                price: number;
                outcome: 'WIN' | 'LOSS' | null;
            }[] = [];
            let hasChanges = false;
            const updatedSignals = previousSignals.map(signal => {
                if (['CLOSED', 'SL_HIT', 'TP3_HIT'].includes(signal.status)) return signal;

                const currentPrice = getCurrentPrice(signal.coinId);
                if (currentPrice === null) return signal;
                let newStatus = signal.status;
                const maxReached = Math.max(signal.maxPriceReached || 0, currentPrice);
                const minReached = Math.min(signal.minPriceReached || Infinity, currentPrice);
                const transition = getSignalTransition(signal, currentPrice);
                if (transition) {
                    newStatus = transition.status;
                    hasChanges = true;
                    notifications.push({
                        signal,
                        status: newStatus,
                        price: transition.triggerPrice,
                        outcome: transition.outcome
                    });
                    const isTerminal = newStatus === 'TP3_HIT' || newStatus === 'SL_HIT';
                    return {
                        ...signal,
                        status: newStatus,
                        maxPriceReached: maxReached,
                        minPriceReached: minReached,
                        ...(isTerminal ? { exitPrice: transition.triggerPrice, closedAt: Date.now() } : {})
                    };
                }
                if (maxReached !== signal.maxPriceReached || minReached !== signal.minPriceReached) {
                    hasChanges = true;
                    return { ...signal, maxPriceReached: maxReached, minPriceReached: minReached };
                }
                return signal;
            });

            if (!hasChanges) return;
            const changedSignals = new Map(
                updatedSignals
                    .filter((signal, index) => signal !== previousSignals[index])
                    .map(signal => [signal.id, signal])
            );
            sentSignalsRef.current = updatedSignals;
            setSentSignals(previous => previous.map(signal => {
                return changedSignals.get(signal.id) ?? signal;
            }));

            notifications.forEach(({ signal, status, price, outcome }) => {
                const transitionKey = `${signal.id}:${status}`;
                if (processedTransitionsRef.current.has(transitionKey)) return;
                processedTransitionsRef.current.add(transitionKey);
                void sendTelegramUpdate(signal, status, price);
                if ((status === 'TP3_HIT' || status === 'SL_HIT') && outcome) {
                    recordLearningOutcome(signal, status, outcome, price);
                }
            });
        };

        const interval = setInterval(trackSignals, 2000); 
        return () => clearInterval(interval);
    }, [getCurrentPrice, sentSignals.length, recordLearningOutcome, sendTelegramUpdate]);

    const addSignal = useCallback((signal: SentSignal) => {
        setSentSignals(prev => {
            if (prev.some(existing => existing.id === signal.id)) return prev;
            const activeExists = prev.some(s => 
                s.coinId === signal.coinId && 
                ['ACTIVE', 'TP1_HIT', 'TP2_HIT'].includes(s.status)
            );
            if (activeExists) return prev;
            return [signal, ...prev];
        });
    }, []);

    const removeSignal = useCallback((id: string) => {
        setSentSignals(prev => prev.filter(s => s.id !== id));
    }, []);

    return {
        sentSignals,
        liveStats,
        addSignal,
        removeSignal,
        strategyWeights,
        learningState,
        setLearningEnabled,
        recordReviewedSignal,
        reconcileReviewedSignals,
        persistenceError,
        trackingReady
    };
};
