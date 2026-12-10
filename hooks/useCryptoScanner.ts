import { useEffect, useMemo, useRef, useState } from 'react';
import { Coin, SentSignal, StrategyConfig, StrategyType, StrategyWeights, TimeFrame } from '../types';
import {
    MarketCandidate,
    MarketScanRequest,
    MarketScanWorkerMessage
} from '../services/marketScanner';

export type { MarketCandidate } from '../services/marketScanner';

export interface CryptoScannerState {
    scanningCoin: string | null;
    potentialCandidates: MarketCandidate[];
    scanProgress: number;
    scanTotal: number;
    reliableCount: number;
    isScanning: boolean;
    scanError: string | null;
}

const SCAN_INTERVAL_MS = 5 * 60_000;

const initialState: CryptoScannerState = {
    scanningCoin: 'Waiting for market assets',
    potentialCandidates: [],
    scanProgress: 0,
    scanTotal: 0,
    reliableCount: 0,
    isScanning: false,
    scanError: null
};

export const useCryptoScanner = (
    coins: Coin[],
    config: StrategyConfig,
    strategy: StrategyType,
    timeFrame: TimeFrame,
    strategyWeights: StrategyWeights | undefined,
    autoTrackingEnabled: boolean,
    onAutoSignalTriggered?: (signal: SentSignal) => void,
    canAutoTrack = false,
    scanEnabled = true,
    learningAdjustment = 1,
    learningSampleCount = 0
): CryptoScannerState => {
    const [state, setState] = useState(initialState);
    const coinsRef = useRef(coins);
    const callbackRef = useRef(onAutoSignalTriggered);
    const lastAutoSignalTimestampRef = useRef<Record<string, number>>({});
    const coinUniverseKey = useMemo(
        () => coins.map(coin => `${coin.id}:${coin.symbol}`).sort().join('|'),
        [coins]
    );

    useEffect(() => { coinsRef.current = coins; }, [coins]);
    useEffect(() => { callbackRef.current = onAutoSignalTriggered; }, [onAutoSignalTriggered]);

    useEffect(() => {
        if (!scanEnabled) {
            setState({
                ...initialState,
                scanningCoin: 'Waiting for local authentication'
            });
            return;
        }

        let active = true;
        let isWorkerBusy = false;
        let nextScanTimer: number | undefined;
        let worker: Worker;

        try {
            worker = new Worker(
                new URL('../workers/marketScanner.worker.ts', import.meta.url),
                { type: 'module' }
            );
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not start the market scanner worker';
            setState(previous => ({
                ...previous,
                isScanning: false,
                scanError: message
            }));
            console.error('Market scanner worker failed to start:', error);
            return;
        }

        const scheduleNextScan = () => {
            if (active) nextScanTimer = window.setTimeout(requestScan, SCAN_INTERVAL_MS);
        };

        const requestScan = () => {
            if (!active || isWorkerBusy) return;
            isWorkerBusy = true;
            setState(previous => ({
                ...previous,
                scanningCoin: 'Starting background market scan',
                potentialCandidates: [],
                scanProgress: 0,
                scanTotal: 0,
                reliableCount: 0,
                isScanning: true,
                scanError: null
            }));

            const request: MarketScanRequest = {
                type: 'scan',
                coins: coinsRef.current.map(coin => ({
                    id: coin.id,
                    symbol: coin.symbol,
                    currentPrice: coin.currentPrice,
                    priceSource: coin.priceSource,
                    priceUpdatedAt: coin.priceUpdatedAt
                })),
                config,
                strategy,
                timeFrame,
                strategyWeights,
                learningAdjustment,
                learningSampleCount,
                autoTrackingEnabled: autoTrackingEnabled && canAutoTrack
            };
            try {
                worker.postMessage(request);
            } catch (error) {
                isWorkerBusy = false;
                const message = error instanceof Error ? error.message : 'Could not send scan request to worker';
                setState(previous => ({
                    ...previous,
                    scanningCoin: 'Background scan failed',
                    isScanning: false,
                    scanError: message
                }));
                console.error('Could not send market scan request:', error);
                scheduleNextScan();
            }
        };

        worker.onmessage = (event: MessageEvent<MarketScanWorkerMessage>) => {
            if (!active) return;
            const message = event.data;
            if (message.type === 'error') {
                isWorkerBusy = false;
                setState(previous => ({
                    ...previous,
                    scanningCoin: 'Background scan failed',
                    isScanning: false,
                    scanError: message.message
                }));
                console.error('Market scanner worker failed:', message.message);
                scheduleNextScan();
                return;
            }

            if (message.type === 'progress') {
                setState(previous => ({
                    ...previous,
                    scanningCoin: message.total > 0
                        ? `${message.currentSymbol ?? 'Scanning market'} · ${message.processed}/${message.total}`
                        : 'No scannable market assets are loaded',
                    potentialCandidates: message.candidates,
                    scanProgress: message.processed,
                    scanTotal: message.total,
                    reliableCount: message.reliableCount,
                    isScanning: true,
                    scanError: null
                }));
                return;
            }

            isWorkerBusy = false;
            setState({
                scanningCoin: message.total > 0
                    ? `Scan complete · ${message.reliableCount}/${message.total} reliable histories`
                    : 'No scannable market assets are loaded',
                potentialCandidates: message.candidates,
                scanProgress: message.processed,
                scanTotal: message.total,
                reliableCount: message.reliableCount,
                isScanning: false,
                scanError: message.unavailableCount > 0
                    ? `${message.unavailableCount} market assets were skipped (non-live data, invalid symbols, or no fresh, reliable candle history)`
                    : null
            });

            if (autoTrackingEnabled && canAutoTrack) {
                message.autoSignals.forEach(signal => {
                    const lastTimestamp = lastAutoSignalTimestampRef.current[signal.coinId] ?? 0;
                    if (signal.timestamp <= lastTimestamp) return;
                    lastAutoSignalTimestampRef.current[signal.coinId] = signal.timestamp;
                    callbackRef.current?.(signal);
                });
            }
            scheduleNextScan();
        };

        worker.onerror = event => {
            if (!active) return;
            isWorkerBusy = false;
            setState(previous => ({
                ...previous,
                scanningCoin: 'Background scan failed',
                isScanning: false,
                scanError: event.message || 'Market scanner worker encountered an unknown error'
            }));
            console.error('Market scanner worker runtime error:', event.message);
            scheduleNextScan();
        };

        requestScan();

        return () => {
            active = false;
            if (nextScanTimer !== undefined) window.clearTimeout(nextScanTimer);
            worker.terminate();
        };
    }, [
        autoTrackingEnabled,
        canAutoTrack,
        coinUniverseKey,
        config,
        strategy,
        strategyWeights,
        timeFrame,
        learningAdjustment,
        learningSampleCount,
        scanEnabled
    ]);

    return state;
};
